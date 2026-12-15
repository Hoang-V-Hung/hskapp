/* eslint-disable no-magic-numbers -- Reveal keyframes and coordinates of the light rays and stars. */
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  useAnimatedValue,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  Path,
  RadialGradient,
  Stop,
} from 'react-native-svg';

import { useTheme } from '@/theme';

import { StudyIcon } from '@/components/atoms/StudyIcon';
import { DialogFrame } from '@/components/molecules/DialogFrame';

import { type Egg, eggArt, tierName } from '@/services/companions';

import { Action, Label } from './Controls';
import { SpiritArtwork } from './SpiritArt';

export function StarterEggDialog({
  egg,
  onClose,
  onOpen,
  reduced,
}: {
  readonly egg: Egg;
  readonly onClose: () => void;
  readonly onOpen: () => void;
  readonly reduced: boolean;
}) {
  const { colors } = useTheme();
  const { height, width } = useWindowDimensions();
  const side = Math.min(380, width * 0.91, height * 0.45);
  const [ready, setReady] = useState(false);
  const reveal = useAnimatedValue(reduced ? 1 : 0);
  const shimmer = useAnimatedValue(0);

  useEffect(() => {
    if (reduced) {
      reveal.setValue(1);
      return;
    }
    reveal.setValue(0);
    if (!ready) return;
    // Wait for the actual WebP frame, not just the response containing its URL.
    const entrance = Animated.timing(reveal, {
      duration: 860,
      easing: Easing.linear,
      toValue: 1,
      useNativeDriver: true,
    });
    const stars = Animated.loop(
      Animated.timing(shimmer, {
        duration: 2600,
        easing: Easing.linear,
        isInteraction: false,
        toValue: 1,
        useNativeDriver: true,
      }),
    );
    entrance.start();
    stars.start();
    return () => {
      entrance.stop();
      stars.stop();
    };
  }, [ready, reduced, reveal, shimmer]);

  const motion = (inputRange: number[], outputRange: number[]) =>
    reveal.interpolate({ inputRange, outputRange });

  return (
    <DialogFrame
      animationType={reduced ? 'none' : 'fade'}
      onClose={onClose}
      panelStyle={styles.panel}
      shadeOpacity={0.54}
      testID="starter-egg"
      visible
    >
      <ScrollView bounces={false} contentContainerStyle={styles.content}>
        <View
          pointerEvents="none"
          style={[styles.stage, { height: side, width: side }]}
        >
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              {
                opacity: motion([0, 0.4, 1], [0, 1, 0.88]),
                transform: [
                  { scale: motion([0, 0.46, 0.75, 1], [0.22, 1.04, 0.98, 1]) },
                ],
              },
            ]}
          >
            <Starlight reduced={reduced} shimmer={shimmer} />
          </Animated.View>
          {!ready && (
            <ActivityIndicator color={colors.white} style={styles.indicator} />
          )}
          <Animated.View
            style={{
              opacity: motion([0, 0.16, 1], [0, 1, 1]),
              transform: [
                {
                  translateY: motion(
                    [0, 0.44, 0.67, 1],
                    [side * 0.13, -8, 3, 0],
                  ),
                },
                {
                  scale: motion(
                    [0, 0.18, 0.44, 0.66, 0.84, 1],
                    [0.08, 0.35, 1.1, 0.96, 1.02, 1],
                  ),
                },
              ],
            }}
            testID="starter-egg-art"
          >
            <SpiritArtwork
              animate={!reduced}
              art={eggArt(egg)}
              onReady={() => {
                setReady(true);
              }}
              size={Math.round(side * 0.74)}
            />
          </Animated.View>
        </View>
        <View
          style={[
            styles.details,
            {
              backgroundColor: colors.white,
              borderColor: colors.rankGoldLight,
            },
          ]}
        >
          <Label bold center size={21}>
            Bạn đã nhận trứng đầu tiên!
          </Label>
          <Label center size={16}>
            {egg.design.species.name} · {tierName[egg.design.tier]} ·{' '}
            {egg.design.hours} giờ ấp
          </Label>
          <Action onPress={onOpen} title="Mở kho trứng" />
        </View>
      </ScrollView>
      <Pressable
        accessibilityLabel="Đóng thông báo nhận trứng"
        accessibilityRole="button"
        onPress={onClose}
        style={({ pressed }) => [
          styles.close,
          { backgroundColor: pressed ? colors.blueTint : colors.white },
        ]}
      >
        <StudyIcon color={colors.inkNavy} name="close" size={22} />
      </Pressable>
    </DialogFrame>
  );
}

// Two offset constellations keep the space directly behind the egg bright.
const constellations = [
  [
    [62, 63, 1.2],
    [38, 149, 0.68],
    [81, 225, 0.95],
    [208, 40, 0.58],
    [249, 128, 1.24],
    [234, 222, 0.65],
  ],
  [
    [103, 35, 0.55],
    [62, 119, 0.5],
    [49, 201, 1.1],
    [233, 80, 0.86],
    [264, 168, 0.52],
    [202, 245, 0.82],
  ],
];

function Starlight({
  reduced,
  shimmer,
}: {
  readonly reduced: boolean;
  readonly shimmer: Animated.Value;
}) {
  const { colors } = useTheme();
  return (
    <>
      <Svg height="100%" viewBox="0 0 300 300" width="100%">
        <Defs>
          <RadialGradient id="eggGlow">
            <Stop offset="0" stopColor={colors.white} />
            <Stop
              offset="0.47"
              stopColor={colors.amberLight}
              stopOpacity={0.94}
            />
            <Stop offset="1" stopColor={colors.rankGoldLight} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx="150" cy="150" fill="url(#eggGlow)" r="150" />
        {Array.from({ length: 12 }, (_, index) => index * 30).map((angle) => (
          <Path
            d="M150 150 L132 4 Q150 -2 168 4 Z"
            fill="url(#eggGlow)"
            key={angle}
            opacity={0.44}
            transform={`rotate(${angle} 150 150)`}
          />
        ))}
      </Svg>
      {constellations.map((stars, index) => (
        <Animated.View
          key={stars[0][0]}
          style={[
            StyleSheet.absoluteFill,
            {
              opacity: reduced
                ? 1
                : shimmer.interpolate({
                    inputRange: [0, 0.25, 0.5, 0.75, 1],
                    outputRange: index
                      ? [0.36, 0.86, 1, 0.6, 0.36]
                      : [1, 0.62, 0.32, 0.8, 1],
                  }),
            },
          ]}
        >
          <Svg height="100%" viewBox="0 0 300 300" width="100%">
            {stars.map(([x, y, scale]) => (
              <Path
                d="M0 -13 Q1 -1 10 0 Q1 1 0 13 Q-1 1 -10 0 Q-1 -1 0 -13"
                fill={index ? colors.white : colors.rankGoldLight}
                key={`${x}-${y}`}
                stroke={colors.white}
                strokeWidth={0.9}
                transform={`translate(${x} ${y}) scale(${scale})`}
              />
            ))}
          </Svg>
        </Animated.View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  close: {
    alignItems: 'center',
    borderRadius: 22,
    height: 44,
    justifyContent: 'center',
    position: 'absolute',
    right: 4,
    top: 4,
    width: 44,
  },
  content: { alignItems: 'center', paddingBottom: 4 },
  details: {
    borderRadius: 22,
    borderWidth: 1,
    gap: 10,
    maxWidth: 350,
    padding: 16,
    width: '96%',
  },
  indicator: { position: 'absolute' },
  panel: {
    backgroundColor: 'transparent',
    maxHeight: '90%',
    maxWidth: 400,
    width: '94%',
  },
  stage: { alignItems: 'center', justifyContent: 'center' },
});
