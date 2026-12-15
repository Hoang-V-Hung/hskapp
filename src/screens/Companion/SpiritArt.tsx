/* eslint-disable no-magic-numbers -- Artwork coordinates and animation keyframes. */
import type { Receipt } from './useGarden';
import type { ReactNode } from 'react';

import { useIsFocused } from '@react-navigation/native';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  type ImageSourcePropType,
  Platform,
  StyleSheet,
  useAnimatedValue,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, {
  Defs,
  Ellipse,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { WebView } from 'react-native-webview';

import { useReducedMotion } from '@/navigation/useReducedMotion';
import { useTheme } from '@/theme';
import dawn from '@/theme/assets/images/companions/dawn.webp';
import incubator from '@/theme/assets/images/companions/incubator.png';
import lagoon from '@/theme/assets/images/companions/lagoon.webp';

import { StudyIcon } from '@/components/atoms/StudyIcon';

import { type Art, type Egg, eggArt, petArt } from '@/services/companions';

import { artwork, shopScenes, uriOf } from './artwork';
import { Label, ui } from './Controls';
import { RewardEffect, rewardMotion } from './RewardMotion';
import { TouchReaction } from './TouchReaction';

export function IncubatorStage({ egg }: { readonly egg: Egg | undefined }) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const focused = useIsFocused();
  const reduced = useReducedMotion();
  const art = egg && eggArt(egg);
  const height = Math.min(width - 26, 524) * 0.78;
  // Align the transparent margin of the existing egg WebPs with the cushion.
  const side = Math.round(height * 0.54);
  return (
    <View
      style={{ alignItems: 'center', height, justifyContent: 'center' }}
      testID="egg-incubator"
    >
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Image
          accessible={false}
          fadeDuration={0}
          resizeMode="cover"
          source={lagoon}
          style={{ height: '100%', width: '100%' }}
        />
        <Svg
          height="100%"
          preserveAspectRatio="none"
          style={StyleSheet.absoluteFill}
          viewBox="0 0 360 280"
          width="100%"
        >
          <Defs>
            <LinearGradient id="veil" x1="0%" x2="0%" y1="0%" y2="100%">
              <Stop offset="0%" stopColor={colors.white} stopOpacity=".16" />
              <Stop offset="74%" stopColor={colors.duelSky} stopOpacity=".16" />
              <Stop
                offset="100%"
                stopColor={colors.primaryLight}
                stopOpacity=".96"
              />
            </LinearGradient>
            <RadialGradient id="shadow">
              <Stop offset="0%" stopColor={colors.inkNavy} stopOpacity=".48" />
              <Stop offset="100%" stopColor={colors.inkNavy} stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="heat">
              <Stop offset="0%" stopColor={colors.amberLight} />
              <Stop
                offset="65%"
                stopColor={colors.rankGoldLight}
                stopOpacity=".54"
              />
              <Stop
                offset="100%"
                stopColor={colors.rankGoldLight}
                stopOpacity="0"
              />
            </RadialGradient>
          </Defs>
          <Rect fill="url(#veil)" height="280" width="360" />
          <Ellipse cx="180" cy="257" fill="url(#shadow)" rx="117" ry="14" />
          {egg ? (
            <Ellipse cx="180" cy="222" fill="url(#heat)" rx="139" ry="65" />
          ) : undefined}
        </Svg>
        <Image
          accessible={false}
          fadeDuration={0}
          resizeMode="contain"
          source={incubator}
          style={{
            height: '96%',
            position: 'absolute',
            top: '3%',
            width: '100%',
          }}
        />
        {egg ? (
          <Svg
            height="100%"
            style={StyleSheet.absoluteFill}
            viewBox="0 0 360 280"
            width="100%"
          >
            <Ellipse
              cx="180"
              cy="195"
              fill={colors.rankGold}
              opacity={0.16}
              rx="45"
              ry="6"
            />
            <Path
              d="M115 111q1 6 6 7-5 1-6 7-1-6-6-7 5-1 6-7M139 81q1 4 4 5-3 1-4 5-1-4-4-5 3-1 4-5M117 157q1 4 4 5-3 1-4 5-1-4-4-5 3-1 4-5M238 123q1 7 7 8-6 1-7 8-1-7-7-8 6-1 7-8M232 96l2 4 3 1-3 2-2 4-1-4-4-2 4-1zM74 206q1 7 7 8-6 1-7 8-1-7-7-8 6-1 7-8M281 229q1 4 4 5-3 1-4 5-1-4-4-5 3-1 4-5"
              fill={colors.amberLight}
              stroke={colors.rankGoldLight}
              strokeWidth="1.4"
            />
          </Svg>
        ) : undefined}
      </View>
      {art ? (
        <TouchReaction
          art={art}
          enabled={focused}
          key={egg.id}
          reduced={reduced}
          side={side}
          subject="egg"
        >
          <SpiritArtwork
            animate={reduced ? false : focused}
            art={art}
            size={side}
          />
        </TouchReaction>
      ) : undefined}
    </View>
  );
}

export function Picture({
  art,
  fallback = undefined,
  onReady = undefined,
  size,
}: {
  readonly art: Art;
  readonly fallback?: ImageSourcePropType;
  readonly onReady?: () => void;
  readonly size: number;
}) {
  const [failed, setFailed] = useState<string[]>([]);
  const image = uriOf(art.image);
  const animation = uriOf(art.animation);
  const uri =
    image && !failed.includes(image)
      ? image
      : animation && !failed.includes(animation)
        ? animation
        : undefined;
  // An admin-supplied picture must never be replaced with another design on a load error.
  const bundled =
    fallback ?? (!image && !animation ? artwork[art.key]?.still : undefined);
  const source = uri ? { uri } : bundled;
  return source ? (
    <Image
      accessible={false}
      fadeDuration={0}
      onError={
        uri
          ? () => {
              setFailed((previous) => [...previous, uri]);
            }
          : undefined
      }
      onLoad={onReady}
      resizeMode="contain"
      source={source}
      style={{ height: size, width: size }}
    />
  ) : (
    <View
      accessibilityLabel="Chưa có hình ảnh"
      onLayout={onReady}
      style={{
        alignItems: 'center',
        height: size,
        justifyContent: 'center',
        width: size,
      }}
    >
      <StudyIcon name="camera" size={Math.min(36, size * 0.45)} />
    </View>
  );
}

export function Stage({
  art,
  caption = undefined,
  children = undefined,
  compact = false,
  event = undefined,
  feeding = undefined,
  incubationHours = undefined,
  onHatch = undefined,
  tag = undefined,
  warm = false,
}: {
  readonly art: Art;
  readonly caption?: string;
  readonly children?: ReactNode;
  readonly compact?: boolean;
  readonly event?: Receipt;
  readonly feeding?: ReactNode;
  readonly incubationHours?: number;
  readonly onHatch?: () => void;
  readonly tag?: ReactNode;
  readonly warm?: boolean;
}) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const height = Math.min(width - 26, 524) * (compact ? 0.59 : 0.64);
  const side = Math.round(height * 0.9);
  const focused = useIsFocused();
  const reduce = useReducedMotion();
  const phase = useAnimatedValue(event ? 0 : 1);
  const [finished, setFinished] = useState(false);
  const motion =
    event && focused && !reduce && !finished
      ? rewardMotion(event, phase, side)
      : undefined;
  const duration = motion?.duration;
  useEffect(() => {
    if (!duration) return;
    phase.setValue(0);
    const animation = Animated.timing(phase, {
      duration,
      easing: Easing.linear,
      toValue: 1,
      useNativeDriver: true,
    });
    animation.start(({ finished: done }) => {
      if (done) setFinished(true);
    });
    return () => {
      animation.stop();
    };
  }, [duration, phase]);
  const pet = event?.result.companion;
  const oldArt =
    event?.command.type === 'hatch' && pet
      ? eggArt(event.previousEgg ?? pet)
      : event?.command.type === 'feed' &&
          event.previous &&
          event.previous.tier !== pet?.tier
        ? petArt(event.previous)
        : undefined;
  const subject =
    children || event?.result.kind === 'skin'
      ? 'prize'
      : art.key.endsWith('-idle')
        ? 'pet'
        : 'egg';
  const shopEgg = incubationHours !== undefined;
  const text = shopEgg ? `${incubationHours} giờ` : caption;
  return (
    <View
      style={[
        styles.stage,
        {
          backgroundColor: warm ? colors.amberLight : colors.blueTint,
          height,
          paddingBottom: height * (shopEgg ? 0.08 : 0.12),
        },
      ]}
    >
      <Landscape
        key={shopEgg ? art.key : String(warm)}
        scene={shopEgg ? shopScenes[art.key] : undefined}
        warm={warm}
      />
      <TouchReaction
        art={art}
        enabled={motion ? false : focused}
        key={'touch-' + art.key + (art.animation ?? art.image ?? '')}
        onHatch={onHatch}
        reduced={reduce}
        side={side}
        subject={subject}
      >
        <Animated.View
          style={
            motion
              ? { opacity: motion.opacity, transform: motion.transform }
              : undefined
          }
        >
          {children ?? (
            <SpiritArtwork
              animate={reduce ? false : focused}
              art={art}
              size={side}
            />
          )}
        </Animated.View>
      </TouchReaction>
      {event && motion ? (
        <RewardEffect
          event={event}
          feeding={feeding}
          old={oldArt ? <SpiritArtwork art={oldArt} size={side} /> : undefined}
          phase={phase}
          side={side}
        />
      ) : undefined}
      {tag ? (
        <View
          style={[
            styles.tag,
            ui.raised,
            {
              backgroundColor: colors.white,
              borderColor: warm ? colors.orangeSoft : colors.blueBorder,
              borderWidth: 1,
            },
          ]}
        >
          {tag}
        </View>
      ) : undefined}
      {!!text && (
        <View
          pointerEvents="none"
          style={[
            styles.caption,
            ui.raised,
            {
              backgroundColor: colors.white,
              borderColor: warm ? colors.orangeSoft : colors.blueBorder,
            },
          ]}
        >
          {shopEgg ? (
            <StudyIcon color={colors.primaryAction} name="clock" size={17} />
          ) : undefined}
          <Label
            bold
            center
            color={colors.primaryAction}
            size={shopEgg ? 15 : 13}
          >
            {text}
          </Label>
        </View>
      )}
    </View>
  );
}

function Landscape({
  scene = undefined,
  warm,
}: {
  readonly scene?: ImageSourcePropType;
  readonly warm: boolean;
}) {
  const { colors } = useTheme();
  const gold = colors.rankGold;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Image
        accessible={false}
        fadeDuration={0}
        resizeMode="cover"
        source={warm ? dawn : lagoon}
        style={{ height: '100%', width: '100%' }}
      />
      {scene ? (
        <Image
          accessible={false}
          fadeDuration={0}
          resizeMode="cover"
          source={scene}
          style={[StyleSheet.absoluteFill, { height: '100%', width: '100%' }]}
        />
      ) : undefined}
      <Svg
        height="100%"
        preserveAspectRatio="none"
        style={StyleSheet.absoluteFill}
        viewBox="0 0 360 230"
        width="100%"
      >
        <Defs>
          <LinearGradient id="mist" x1="0%" x2="0%" y1="0%" y2="100%">
            <Stop offset="0%" stopColor={colors.white} stopOpacity="0.48" />
            <Stop offset="22%" stopColor={colors.white} stopOpacity="0.06" />
            <Stop offset="81%" stopColor={colors.white} stopOpacity="0.04" />
            <Stop offset="100%" stopColor={colors.white} stopOpacity="0.94" />
          </LinearGradient>
        </Defs>
        <Rect fill="url(#mist)" height="230" width="360" />
        <Path
          d="M115 182a65 6 0 1 0 130 0a65 6 0 1 0 -130 0"
          fill={gold}
          opacity={0.13}
        />
        <Path
          d="M73 27Q74 38 85 39Q74 40 73 51Q72 40 61 39Q72 38 73 27M64 68Q65 75 72 76Q65 77 64 84Q63 77 56 76Q63 75 64 68M277 27Q278 37 288 38Q278 39 277 49Q276 39 266 38Q276 37 277 27M289 63Q290 69 296 70Q290 71 289 77Q288 71 282 70Q288 69 289 63"
          fill={gold}
          stroke={colors.white}
          strokeWidth=".7"
        />
      </Svg>
    </View>
  );
}

// One motion preference for all thumbnails in a garden. Large previews and
// the floating companion also stop playing when their screen loses focus.
export const GardenPlayback = createContext(false);
export function SpiritArtwork({
  animate = undefined,
  art,
  onReady = undefined,
  size,
}: {
  readonly animate?: boolean;
  readonly art: Art;
  readonly onReady?: () => void;
  readonly size: number;
}) {
  const gardenActive = useContext(GardenPlayback);
  const key = art.key + (art.animation ?? art.image ?? '');
  return (animate ?? gardenActive) ? (
    <Loop art={art} key={key} onReady={onReady} size={size} />
  ) : (
    <Picture art={art} key={key} onReady={onReady} size={size} />
  );
}

export function useArtPlayback() {
  const focused = useIsFocused();
  const reduced = useReducedMotion();
  return focused && !reduced;
}

function Loop({
  art,
  onReady = undefined,
  size,
}: {
  readonly art: Art;
  readonly onReady?: () => void;
  readonly size: number;
}) {
  const [failed, setFailed] = useState(false);
  const url = uriOf(art.animation ?? art.image);
  const local = art.animation || art.image ? undefined : artwork[art.key];
  const source = url ? { uri: url } : local?.loop;
  // Release APKs bundle Fresco's animated-webp decoder. Metro can also
  // update an older development APK that only decodes frame zero.
  const native = Platform.OS === 'android' && !__DEV__;
  const page = useMemo(() => {
    if (native) return;
    const uri =
      url ?? (local ? Image.resolveAssetSource(local.loop).uri : undefined);
    if (!uri || !/^(https?:|data:image\/|file:\/\/)/i.test(uri)) return;
    const safe = uri
      .replaceAll('&', '&amp;')
      .replaceAll('"', '&quot;')
      .replaceAll('<', '&lt;');
    // Only a trusted bundle file may be read locally. No account headers or navigation.
    return {
      baseUrl:
        !url && uri.startsWith('file:')
          ? uri.slice(0, uri.lastIndexOf('/') + 1)
          : undefined,
      html:
        '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data: https: http: file:; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'"><style>*{margin:0;background:transparent;overflow:hidden}img{display:block;width:100vw;height:100vh;object-fit:contain}</style><img onload="window.ReactNativeWebView.postMessage(\'ok\')" onerror="window.ReactNativeWebView.postMessage(\'error\')" src="' +
        safe +
        '">',
    };
  }, [local, native, url]);
  const onFailure = () => {
    setFailed(true);
  };
  if (failed || !source)
    return <Picture art={art} onReady={onReady} size={size} />;
  // Only mount one decoder. In particular, don't place a PNG underneath
  // the transparent animation while it is loading or moving.
  return (
    <View pointerEvents="none" style={{ height: size, width: size }}>
      {page ? (
        <WebView
          accessible={false}
          allowFileAccess={false}
          allowingReadAccessToURL={page.baseUrl}
          bounces={false}
          containerStyle={styles.clear}
          domStorageEnabled={false}
          onContentProcessDidTerminate={onFailure}
          onError={onFailure}
          onMessage={({ nativeEvent }) => {
            if (nativeEvent.data === 'ok') onReady?.();
            else onFailure();
          }}
          onRenderProcessGone={onFailure}
          onShouldStartLoadWithRequest={({ url: target }) =>
            target === 'about:blank' ||
            target.startsWith('data:text/html') ||
            target === page.baseUrl
          }
          originWhitelist={['*']}
          scrollEnabled={false}
          setSupportMultipleWindows={false}
          source={page}
          style={styles.clear}
        />
      ) : (
        <Image
          accessible={false}
          fadeDuration={0}
          onError={onFailure}
          onLoad={onReady}
          resizeMode="contain"
          source={source}
          style={ui.fill}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  caption: {
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 1,
    bottom: 5,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 4,
    position: 'absolute',
  },
  clear: { backgroundColor: 'transparent' },
  stage: {
    alignItems: 'center',
    borderRadius: 18,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  tag: {
    borderRadius: 16,
    left: 12,
    paddingHorizontal: 11,
    paddingVertical: 6,
    position: 'absolute',
    top: 12,
  },
});
