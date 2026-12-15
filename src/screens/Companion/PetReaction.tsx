/* eslint-disable no-magic-numbers -- Normalized gesture distances, physical response and timing. */
import type { Art } from '@/services/companions';
import type { ReactNode } from 'react';

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  type GestureResponderEvent,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  useAnimatedValue,
  View,
} from 'react-native';
import { WebView } from 'react-native-webview';

import { useTheme } from '@/theme';

import { artwork, uriOf } from './artwork';
import { Label } from './Controls';
import {
  type Contact,
  contactZone,
  localPoint,
  petPose,
  type PetPose,
} from './petContact';
import { petMotionPage } from './petMotionPage';

// The garden pauses scrolling only for the duration of a stroke on the pet.
export const PetTouchContext = createContext<
  ((active: boolean) => void) | undefined
>(undefined);
const clear = { backgroundColor: 'transparent' };

// Read only the first twelve frames for the touch response. An uploaded
// outfit or replacement animation must never inherit a different face.
function animationSource(art: Art) {
  if (art.image || art.animation) return uriOf(art.animation);
  const local = artwork[art.key];
  if (!local) return;
  const uri = Image.resolveAssetSource(local.loop).uri;
  if (Platform.OS === 'android' && uri && /^[\d_a-z]+$/.test(uri))
    return 'android.resource://com.apphsk/drawable/' + uri;
  return uri;
}

let lastClip: { prefix: string; source: string } | undefined;
export function PetReaction({
  art,
  children,
  enabled,
  hint = 'Thử xoa đầu, chạm mũi hoặc cù bụng',
  label = 'Vuốt ve linh thú',
  onHold = undefined,
  reduced,
  side,
}: {
  readonly art: Art;
  readonly children: ReactNode;
  readonly enabled: boolean;
  readonly hint?: string;
  readonly label?: string;
  readonly onHold?: () => void;
  readonly reduced: boolean;
  readonly side: number;
}) {
  const { colors } = useTheme();
  const setPetting = useContext(PetTouchContext);
  const pose = useMemo(() => petPose(art.key), [art.key]);
  const [failed, setFailed] = useState(false);
  const page = useMotionPage(art, pose, enabled && !reduced && !failed);
  const layer = useRef<WebView<object>>(null);
  const ready = useRef(false);
  const usingLayer = useRef(false);
  const visible = useAnimatedValue(0);
  const fade = useMemo(() => Animated.subtract(1, visible), [visible]);
  const [still, setStill] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const gesture = useRef<Contact | undefined>(undefined);
  const handled = useRef(false);
  const rubbed = useRef(false);
  const origin = useRef({ x: 0, y: 0 });
  const horizontal = useAnimatedValue(0);
  const vertical = useAnimatedValue(0);
  const tilt = useAnimatedValue(0);

  useEffect(() => {
    ready.current = false;
    visible.setValue(0);
  }, [page, visible]);

  useEffect(() => {
    horizontal.setValue(0);
    vertical.setValue(0);
    tilt.setValue(0);
    gesture.current = undefined;
    return () => {
      if (gesture.current) setPetting?.(false);
      clearTimeout(timer.current);
      horizontal.stopAnimation();
      vertical.stopAnimation();
      tilt.stopAnimation();
    };
  }, [enabled, reduced, horizontal, vertical, tilt, setPetting]);

  const hide = () => {
    ready.current = false;
    visible.setValue(0);
    usingLayer.current = false;
    setFailed(true);
  };
  const send = (contact: Contact) => {
    if (!enabled || reduced) return;
    if (contact.kind === 'down') usingLayer.current = ready.current;
    if (usingLayer.current) {
      layer.current?.injectJavaScript(
        'window.contact && window.contact(' +
          JSON.stringify(contact) +
          ');true;',
      );
      return;
    }
    // Nonstandard skins and devices without WebGL still respond to the hand.
    const up = contact.kind === 'up' || contact.kind === 'cancel';
    const x = contact.point.x - 0.5;
    const push =
      contact.zone === 'crown' ? 1 : contact.zone === 'nose' ? -0.72 : 0.46;
    const spring = (value: Animated.Value, target: number) => {
      Animated.spring(value, {
        damping: up ? 9 : 16,
        mass: 0.78,
        stiffness: up ? 185 : 285,
        toValue: target,
        useNativeDriver: true,
      }).start();
    };
    spring(horizontal, up ? 0 : side * x * 0.116);
    spring(vertical, up ? 0 : side * 0.047 * push);
    spring(tilt, up ? 0 : x * 20);
  };

  const start = (event?: GestureResponderEvent) => {
    if (!enabled) return;
    const point = localPoint(
      side,
      event?.nativeEvent.locationX,
      event?.nativeEvent.locationY,
    );
    const contact: Contact = {
      kind: 'down',
      point,
      zone: contactZone(point, pose),
    };
    if (!reduced) setPetting?.(true);
    gesture.current = contact;
    handled.current = true;
    rubbed.current = false;
    origin.current = point;
    if (reduced) {
      setStill(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        setStill(false);
      }, 650);
    }
    send(contact);
  };
  const end = (cancelled: boolean) => {
    const current = gesture.current;
    if (!current) return;
    gesture.current = undefined;
    if (!reduced) setPetting?.(false);
    send({ ...current, kind: cancelled ? 'cancel' : 'up' });
  };
  return (
    <Pressable
      accessibilityHint={hint}
      accessibilityLabel={label}
      accessibilityRole="button"
      disabled={!enabled}
      onLongPress={() => {
        if (rubbed.current || !onHold) return;
        end(false);
        onHold();
      }}
      onPress={(event) => {
        if (!handled.current) {
          start(event);
          end(false);
        }
        handled.current = false;
      }}
      onPressIn={start}
      onPressOut={() => {
        end(false);
      }}
      onTouchCancel={() => {
        end(true);
      }}
      onTouchMove={({ nativeEvent }) => {
        const previous = gesture.current;
        if (!previous || (reduced && !onHold)) return;
        const point = localPoint(
          side,
          nativeEvent.locationX,
          nativeEvent.locationY,
        );
        // A few pixels of finger drift should not cancel a stationary hold.
        if (
          Math.hypot(point.x - origin.current.x, point.y - origin.current.y) *
            side >
          8
        ) {
          rubbed.current = true;
        }
        if (
          reduced ||
          Math.hypot(point.x - previous.point.x, point.y - previous.point.y) <
            0.012
        )
          return;
        const contact: Contact = { kind: 'move', point, zone: previous.zone };
        gesture.current = contact;
        send(contact);
      }}
      style={{ height: side, width: side }}
    >
      <Animated.View
        pointerEvents="none"
        style={{
          opacity: fade,
          transform: [
            { translateX: horizontal },
            { translateY: vertical },
            {
              rotate: tilt.interpolate({
                inputRange: [-10, 10],
                outputRange: ['-10deg', '10deg'],
              }),
            },
          ],
        }}
      >
        {children}
      </Animated.View>
      {page ? (
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { opacity: visible }]}
        >
          <WebView<object>
            accessible={false}
            allowFileAccess={false}
            bounces={false}
            containerStyle={clear}
            domStorageEnabled={false}
            onContentProcessDidTerminate={hide}
            onError={hide}
            onMessage={({ nativeEvent: { data } }) => {
              switch (data) {
                case 'moving': {
                  Animated.timing(visible, {
                    duration: 65,
                    toValue: 1,
                    useNativeDriver: true,
                  }).start();
                  break;
                }
                case 'ready': {
                  ready.current = true;
                  break;
                }
                case 'rest': {
                  Animated.timing(visible, {
                    duration: 105,
                    toValue: 0,
                    useNativeDriver: true,
                  }).start();
                  break;
                }
                default: {
                  hide();
                }
              }
            }}
            onRenderProcessGone={hide}
            onShouldStartLoadWithRequest={({ url }) =>
              url === 'about:blank' || url.startsWith('data:text/html')
            }
            originWhitelist={['*']}
            overScrollMode="never"
            ref={layer}
            scrollEnabled={false}
            setSupportMultipleWindows={false}
            source={page}
            style={clear}
          />
        </Animated.View>
      ) : undefined}
      {reduced && still ? (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', right: side * 0.16, top: side * 0.1 }}
        >
          <Label bold color={colors.streakRed} size={23}>
            ♥
          </Label>
        </View>
      ) : undefined}
    </Pressable>
  );
}

async function readClip(source: string, bytes: number, signal: AbortSignal) {
  if (lastClip?.source === source) return lastClip.prefix;
  const end = Math.ceil(bytes * 0.42);
  if (source.startsWith('data:image/webp;base64,')) {
    return source
      .slice(source.indexOf(',') + 1)
      .slice(0, Math.ceil(end / 3) * 4);
  }
  if (!/^(?:https?:|android\.resource:|file:)/.test(source)) return;
  const response = await fetch(source, { credentials: 'omit', signal });
  if (!response.ok) return;
  const blob = await response.blob();
  try {
    if (blob.size !== bytes) return;
    const clip = blob.slice(0, end);
    const prefix = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.addEventListener('load', () => {
        if (typeof reader.result === 'string')
          resolve(reader.result.split(',')[1]);
        else reject(new Error('WebP'));
      });
      reader.addEventListener('error', () => {
        reject(new Error('WebP'));
      });
      reader.readAsDataURL(clip);
    });
    if (!signal.aborted) lastClip = { prefix, source };
    return prefix;
  } finally {
    (blob as Blob & { close?: () => void }).close?.();
  }
}

function useMotionPage(art: Art, pose: PetPose, enabled: boolean) {
  const source = enabled && pose.bytes ? animationSource(art) : undefined;
  const [clip, setClip] = useState<{ prefix: string; source: string }>();
  useEffect(() => {
    if (!source) return;
    const controller = new AbortController();
    void readClip(source, pose.bytes, controller.signal).then(
      (prefix) => {
        if (prefix && !controller.signal.aborted) setClip({ prefix, source });
      },
      () => {
        /* Keep the native animation and gesture response. */
      },
    );
    return () => {
      controller.abort();
    };
  }, [source, pose.bytes]);
  return useMemo(
    () =>
      clip && source === clip.source
        ? petMotionPage(pose, clip.prefix)
        : undefined,
    [clip, source, pose],
  );
}
