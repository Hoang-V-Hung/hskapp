import type { PropsWithChildren } from 'react';

import { useFocusEffect } from '@react-navigation/native';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { AppState } from 'react-native';
import { WebView } from 'react-native-webview';

import { AppAlert } from '@/services/feedback/appAlert';

import { resolveMediaUrl } from '../media';
import { subscribeAuthSession } from '../storage';

type AudioState = {
  duration: number;
  loading: boolean;
  ownerId?: string;
  playing: boolean;
  position: number;
  url?: string;
};
type Command = {
  ownerId?: string;
  seconds?: number;
  type: 'seek' | 'stop' | 'toggle';
  url?: string;
};
const idle: AudioState = {
  duration: 0,
  loading: false,
  playing: false,
  position: 0,
};

// One invisible WebView hosts the existing players; no additional controls are rendered.
export const AUDIO_DOCUMENT = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1" /></head><body>
<audio id="audio" playsinline preload="metadata"></audio><script>
var audio = document.getElementById('audio');
var sourceUrl = null;
var ownerId = null;
var loading = false;
function publish(error) {
  window.ReactNativeWebView.postMessage(JSON.stringify({
    url: sourceUrl, ownerId: ownerId, playing: !audio.paused && !audio.ended,
    position: audio.currentTime || 0, duration: isFinite(audio.duration) ? audio.duration : 0,
    loading: loading, error: error
  }));
}
['loadedmetadata','timeupdate','play','pause','ended','durationchange'].forEach(function(event) {
  audio.addEventListener(event, function() { publish(); });
});
audio.addEventListener('waiting', function() { loading = true; publish(); });
audio.addEventListener('canplay', function() { loading = false; publish(); });
audio.addEventListener('error', function() { loading = false; publish('Không thể tải audio. Vui lòng kiểm tra kết nối hoặc nội dung bài học.'); });
window.audioCommand = function(command) {
  if (command.type === 'stop') {
    audio.pause(); sourceUrl = null; ownerId = null; audio.removeAttribute('src'); audio.load(); loading = false; publish(); return;
  }
  if (command.type === 'seek') {
    if (ownerId === command.ownerId && sourceUrl === command.url && isFinite(audio.duration)) audio.currentTime = Math.max(0, Math.min(command.seconds, audio.duration));
    publish(); return;
  }
  if (sourceUrl !== command.url || ownerId !== command.ownerId) {
    audio.pause(); ownerId = command.ownerId;
    if (sourceUrl !== command.url) {
      sourceUrl = command.url; audio.src = sourceUrl; loading = true;
    } else { audio.currentTime = 0; }
  } else if (!audio.paused) { audio.pause(); publish(); return; }
  if (audio.ended) audio.currentTime = 0;
  var requestOwner = ownerId;
  var requestUrl = sourceUrl;
  var playback = audio.play();
  if (playback) playback.catch(function(error) {
    if (ownerId !== requestOwner || sourceUrl !== requestUrl || error.name === 'AbortError') return;
    loading = false; publish('Không thể phát audio. Vui lòng thử lại.');
  });
  publish();
};
</script></body></html>`;

const playerSource = { baseUrl: 'file:///', html: AUDIO_DOCUMENT };

// Keep timeupdate messages local to the active player, even in a long exam.
function createPlaybackStore() {
  let current = idle;
  const listeners = new Set<() => void>();
  return {
    publish(next: AudioState) {
      current = next;
      for (const listener of listeners) listener();
    },
    snapshot: (id: string) => (current.ownerId === id ? current : idle),
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

const AudioContext = createContext<{
  command: (command: Command) => void;
  playback: ReturnType<typeof createPlaybackStore>;
  stopIfOwner: (ownerId?: string) => void;
} | null>(null);

export function AudioProvider({ children }: PropsWithChildren) {
  const player = useRef<WebView<object>>(null);
  const ready = useRef(false);
  const queued = useRef<Command | undefined>(undefined);
  const activeOwner = useRef<string | undefined>(undefined);
  const playback = useMemo(() => createPlaybackStore(), []);
  const [mounted, setMounted] = useState(false);
  const command = useCallback(
    (value: Command) => {
      if (value.type === 'toggle' && activeOwner.current !== value.ownerId) {
        activeOwner.current = value.ownerId;
        playback.publish({
          ...idle,
          loading: true,
          ownerId: value.ownerId,
          url: value.url,
        });
      }
      if (value.type === 'stop') {
        activeOwner.current = undefined;
        queued.current = undefined;
        playback.publish(idle);
        if (!ready.current) return;
      }
      if (!ready.current) {
        queued.current = value;
        setMounted(true);
        return;
      }
      player.current?.injectJavaScript(
        `window.audioCommand(${JSON.stringify(value)});true;`,
      );
    },
    [playback],
  );

  const stopIfOwner = useCallback(
    (ownerId?: string) => {
      if (
        activeOwner.current &&
        (!ownerId || activeOwner.current === ownerId)
      ) {
        command({ type: 'stop' });
      }
    },
    [command],
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (status) => {
      if (status !== 'active') stopIfOwner();
    });
    const unsubscribe = subscribeAuthSession(() => stopIfOwner());
    return () => {
      subscription.remove();
      unsubscribe();
    };
  }, [stopIfOwner]);

  const context = useMemo(
    () => ({ command, playback, stopIfOwner }),
    [playback, command, stopIfOwner],
  );
  return (
    <AudioContext.Provider value={context}>
      {children}
      {mounted ? (
        <WebView<object>
          allowFileAccess
          allowFileAccessFromFileURLs
          allowsInlineMediaPlayback
          containerStyle={{
            height: 1,
            opacity: 0,
            position: 'absolute',
            width: 1,
          }}
          mediaPlaybackRequiresUserAction={false}
          onError={() => {
            ready.current = false;
            stopIfOwner();
            setMounted(false);
            AppAlert.error(
              'Không thể phát audio',
              'Vui lòng kiểm tra kết nối và thử lại.',
            );
          }}
          onLoadEnd={() => {
            ready.current = true;
            if (queued.current) {
              command(queued.current);
              queued.current = undefined;
            }
          }}
          onMessage={(event) => {
            try {
              const message = JSON.parse(event.nativeEvent.data);
              if ((message.ownerId ?? undefined) !== activeOwner.current)
                return;
              playback.publish({
                duration: Number(message.duration) || 0,
                loading: !!message.loading,
                ownerId: message.ownerId ?? undefined,
                playing: !!message.playing,
                position: Number(message.position) || 0,
                url: message.url ?? undefined,
              });
              if (message.error)
                AppAlert.error('Không thể phát audio', message.error);
            } catch {
              /* Ignore messages that are not player state. */
            }
          }}
          originWhitelist={['*']}
          ref={player}
          source={playerSource}
          style={{ height: 1, opacity: 0, position: 'absolute', width: 1 }}
        />
      ) : undefined}
    </AudioContext.Provider>
  );
}

export const audioTime = (seconds: number) => {
  const value = Math.max(0, Math.floor(seconds));
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`;
};

export const useAudioPlayback = (value?: null | string) => {
  const context = useContext(AudioContext);
  if (!context) throw new Error('AudioProvider is required.');
  const { command, playback, stopIfOwner } = context;
  const ownerId = useId();
  const state = useSyncExternalStore(playback.subscribe, () =>
    playback.snapshot(ownerId),
  );
  useFocusEffect(
    useCallback(
      () => () => {
        if (value) stopIfOwner(ownerId);
      },
      [stopIfOwner, ownerId, value],
    ),
  );
  const active = !!value && state.ownerId === ownerId;
  const position = active ? state.position : 0;
  const duration = active ? state.duration : 0;
  return {
    duration,
    loading: active && state.loading,
    playing: active && state.playing,
    position,
    progress: duration ? Math.min(100, (position / duration) * 100) : 0,
    seek: (offset: number) => {
      if (active)
        command({
          ownerId,
          seconds: position + offset,
          type: 'seek',
          url: state.url,
        });
    },
    stop: () => {
      if (value) stopIfOwner(ownerId);
    },
    toggle: () => {
      // A lesson may have finished downloading after this row was rendered.
      const url =
        state.playing || state.position > 0
          ? state.url
          : resolveMediaUrl(value);
      if (!url) {
        AppAlert.warning('Chưa có audio', 'Bài học này chưa có tệp audio.');
        return;
      }
      command({ ownerId, type: 'toggle', url });
    },
  };
};
