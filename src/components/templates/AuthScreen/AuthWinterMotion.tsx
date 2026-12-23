import { NavigationContext } from '@react-navigation/native';
import {
  memo,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  Animated,
  AppState,
  Easing,
  StyleSheet,
  Text,
  useAnimatedValue,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useReducedMotion } from '@/navigation/useReducedMotion';

// Larger crystals stay near the edges so the form remains easy to read.
const flakes = [
  { left: 4, opacity: 0.95, size: 19, speed: 2, start: 0.36, sway: 9 },
  { left: 6, opacity: 0.85, size: 4, speed: 3, start: 0.84, sway: -7 },
  { left: 8, opacity: 0.8, size: 13, speed: 1, start: 0.04, sway: -12 },
  { left: 11, opacity: 0.7, size: 3, speed: 2, start: 0.6, sway: 10 },
  { left: 15, opacity: 0.7, size: 5, speed: 3, start: 0.19, sway: 6 },
  { left: 18, opacity: 0.72, size: 15, speed: 2, start: 0.72, sway: -13 },
  { left: 21, opacity: 0.9, size: 3, speed: 1, start: 0.93, sway: 12 },
  { left: 24, opacity: 0.6, size: 4, speed: 2, start: 0.48, sway: -9 },
  { left: 28, opacity: 0.8, size: 3, speed: 3, start: 0.25, sway: 8 },
  { left: 31, opacity: 0.65, size: 15, speed: 1, start: 0.56, sway: 12 },
  { left: 35, opacity: 0.7, size: 4, speed: 2, start: 0.88, sway: -10 },
  { left: 38, opacity: 0.8, size: 3, speed: 3, start: 0.1, sway: -8 },
  { left: 41, opacity: 0.6, size: 13, speed: 2, start: 0.32, sway: 9 },
  { left: 44, opacity: 0.75, size: 4, speed: 1, start: 0.66, sway: -7 },
  { left: 48, opacity: 0.8, size: 3, speed: 3, start: 0.42, sway: 8 },
  { left: 52, opacity: 0.6, size: 14, speed: 1, start: 0.81, sway: -11 },
  { left: 55, opacity: 0.7, size: 3, speed: 2, start: 0.18, sway: 12 },
  { left: 58, opacity: 0.8, size: 4, speed: 1, start: 0.5, sway: -9 },
  { left: 62, opacity: 0.68, size: 16, speed: 2, start: 0.08, sway: 13 },
  { left: 65, opacity: 0.65, size: 3, speed: 3, start: 0.97, sway: 7 },
  { left: 68, opacity: 0.85, size: 4, speed: 2, start: 0.67, sway: -8 },
  { left: 72, opacity: 0.65, size: 15, speed: 1, start: 0.37, sway: 10 },
  { left: 75, opacity: 0.8, size: 3, speed: 2, start: 0.13, sway: -9 },
  { left: 79, opacity: 0.7, size: 4, speed: 3, start: 0.74, sway: 8 },
  { left: 82, opacity: 0.75, size: 16, speed: 2, start: 0.92, sway: -14 },
  { left: 85, opacity: 0.8, size: 3, speed: 1, start: 0.29, sway: 12 },
  { left: 88, opacity: 0.88, size: 5, speed: 3, start: 0.57, sway: -6 },
  { left: 92, opacity: 0.85, size: 14, speed: 1, start: 0.22, sway: 11 },
  { left: 95, opacity: 0.95, size: 20, speed: 2, start: 0.62, sway: -9 },
  { left: 97, opacity: 0.9, size: 4, speed: 3, start: 0.46, sway: 6 },
] as const;

const millisecondsPerPoint = 46;
const powderSize = 5;
const edgeWidth = 10;
const fullWidth = 100;
const windSteps = 32;
const windWaves = 4;
const windFrames = Array.from(
  { length: windSteps + 1 },
  (_, index) => index / windSteps,
);
const wind = windFrames.map((time) => Math.sin(2 * Math.PI * windWaves * time));

const styles = StyleSheet.create({
  crystal: {
    color: '#68BDE7',
    includeFontPadding: false,
    textAlign: 'center',
    textShadowColor: '#FFFFFF',
    textShadowOffset: { height: 0, width: 0 },
    textShadowRadius: 2,
  },
  edgeCrystal: { color: '#FFFFFF', textShadowColor: '#208BC9' },
  flake: { justifyContent: 'center', position: 'absolute', top: 0 },
  powder: {
    backgroundColor: '#FFFFFF',
    borderColor: '#A4DEF5',
    borderRadius: powderSize,
    borderWidth: StyleSheet.hairlineWidth,
  },
  snow: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
});

export const AuthSnow = memo(function AuthSnow() {
  const [height, setHeight] = useState(0);
  const { bottom, top } = useSafeAreaInsets();
  const fall = useAnimatedValue(0);

  useEffect(() => {
    if (!height) return;
    fall.setValue(0);
    const snow = Animated.loop(
      Animated.timing(fall, {
        duration: Math.round(height * millisecondsPerPoint),
        easing: Easing.linear,
        isInteraction: false,
        toValue: 1,
        useNativeDriver: true,
      }),
    );
    snow.start();
    return () => {
      snow.stop();
    };
  }, [fall, height]);

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={({ nativeEvent }) => {
        setHeight(nativeEvent.layout.height);
      }}
      pointerEvents="none"
      style={[styles.snow, { bottom, top }]}
    >
      {height > 0 &&
        flakes.map(({ left, opacity, size, speed, start, sway }) => {
          // Whole passes per loop keep the staggered fall seamless on the native driver.
          const progress = Animated.modulo(
            Animated.add(Animated.multiply(fall, speed), start),
            1,
          );
          const crystal = size > powderSize;
          const nearEdge = left < edgeWidth || left > fullWidth - edgeWidth;
          const side = crystal ? size + 4 : size;
          const translateY = progress.interpolate({
            inputRange: [0, 1],
            outputRange: [-side, height],
          });
          const translateX = progress.interpolate({
            inputRange: windFrames,
            outputRange: wind.map((offset) => offset * sway),
          });
          const rotate = crystal
            ? progress.interpolate({
                inputRange: [0, 1],
                outputRange: ['0deg', sway > 0 ? '240deg' : '-240deg'],
              })
            : '0deg';
          return (
            <Animated.View
              key={left}
              style={[
                styles.flake,
                !crystal && styles.powder,
                {
                  height: side,
                  left: `${left}%`,
                  marginLeft: -side / 2,
                  opacity,
                  transform: [{ translateX }, { translateY }, { rotate }],
                  width: side,
                },
              ]}
            >
              {crystal ? (
                <Text
                  allowFontScaling={false}
                  style={[
                    styles.crystal,
                    nearEdge && styles.edgeCrystal,
                    { fontSize: size, lineHeight: side },
                  ]}
                >
                  {'\u2744\uFE0E'}
                </Text>
              ) : undefined}
            </Animated.View>
          );
        })}
    </View>
  );
});

export function useAuthSnow() {
  const navigation = useContext(NavigationContext);
  const reducedMotion = useReducedMotion();
  const subscribe = useCallback(
    (sync: () => void) => {
      const blur = navigation?.addListener('blur', sync);
      const focus = navigation?.addListener('focus', sync);
      const appState = AppState.addEventListener('change', sync);
      return () => {
        blur?.();
        focus?.();
        appState.remove();
      };
    },
    [navigation],
  );
  const visible = useSyncExternalStore(
    subscribe,
    () =>
      AppState.currentState === 'active' && (navigation?.isFocused() ?? false),
  );
  return visible && !reducedMotion;
}
