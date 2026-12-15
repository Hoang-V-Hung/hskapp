/* eslint-disable no-magic-numbers -- Keyframes are fractions of the receipt timeline. */
import type { Receipt } from './useGarden';
import type { ReactNode } from 'react';

import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/theme';

import { SpiritStoneIcon } from '@/components/atoms/SpiritStoneIcon';

import { Label } from './Controls';

export function rewardMotion(
  event: Receipt,
  phase: Animated.Value,
  side: number,
) {
  const { command, previous, result } = event;
  const feed = command.type === 'feed';
  const reveal =
    command.type === 'hatch' ||
    command.type === 'spin' ||
    (feed && previous && previous.tier !== result.companion?.tier);
  const buy = command.type === 'buy';
  const incubate = command.type === 'incubate';
  const motion = (inputRange: number[], outputRange: number[]) =>
    phase.interpolate({ inputRange, outputRange });
  return {
    duration: reveal ? 2220 : feed ? 1950 : 1520,
    opacity: reveal
      ? motion([0, 0.39, 0.53, 1], [0, 0, 1, 1])
      : buy
        ? motion([0, 0.11, 0.29, 1], [0, 0, 1, 1])
        : 1,
    transform: [
      {
        translateY: motion(
          [0, 0.18, 0.32, 0.41, 0.54, 0.65, 0.77, 0.86, 1],
          (incubate
            ? [-0.46, -0.37, -0.2, 0.005, -0.05, 0, 0, 0, 0]
            : buy
              ? [0.5, 0.31, -0.06, 0, -0.025, 0, 0, 0, 0]
              : feed && !reveal
                ? [0, 0, 0.053, 0.015, -0.07, 0, -0.025, 0, 0]
                : [0, 0, 0, 0, -0.09, 0, -0.032, 0, 0]
          ).map((y) => side * y),
        ),
      },
      {
        scale: reveal
          ? motion(
              [0, 0.39, 0.59, 0.7, 0.8, 1],
              [0.08, 0.08, 1.11, 0.96, 1.02, 1],
            )
          : buy
            ? motion([0, 0.14, 0.34, 0.48, 0.6, 1], [0.1, 0.3, 1.1, 0.96, 1, 1])
            : motion(
                [0, 0.34, 0.47, 0.58, 0.76, 1],
                [1, 0.94, 1.04, 0.98, 1.025, 1],
              ),
      },
      {
        rotate: phase.interpolate({
          inputRange: [0, 0.25, 0.34, 0.43, 0.56, 0.76, 1],
          outputRange: (feed
            ? [0, 5, 8, 0, -4, 2, 0]
            : buy
              ? [-20, -7, 5, -3, 1, 0, 0]
              : [0, 0, 0, 0, 0, 0, 0]
          ).map((degrees) => String(degrees) + 'deg'),
        }),
      },
    ],
  };
}

// All reward imagery and EXP are supplied by the completed transaction.
export function RewardEffect({
  event,
  feeding = undefined,
  old = undefined,
  phase,
  side,
}: {
  readonly event: Receipt;
  readonly feeding?: ReactNode;
  readonly old?: ReactNode;
  readonly phase: Animated.Value;
  readonly side: number;
}) {
  const { colors } = useTheme();
  const { command, result } = event;
  const hatch = command.type === 'hatch';
  const feed = command.type === 'feed';
  const purchase = command.type === 'buy';
  const incubate = command.type === 'incubate';
  const tint =
    command.type === 'equip'
      ? colors.violet
      : purchase
        ? colors.blueAccent
        : colors.rankGold;
  const motion = (inputRange: number[], outputRange: number[]) =>
    phase.interpolate({ inputRange, outputRange });
  const ring = side * 0.81;
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, styles.center]}
      testID={'effect-' + command.type}
    >
      {old ? (
        <Animated.View
          style={{
            opacity: motion([0, 0.36, 0.46, 1], [1, 1, 0, 0]),
            position: 'absolute',
            transform: [
              {
                rotate: phase.interpolate({
                  inputRange: [
                    0, 0.06, 0.12, 0.19, 0.25, 0.3, 0.34, 0.38, 0.42, 1,
                  ],
                  outputRange: (hatch
                    ? [0, -7, 8, -11, 13, -10, 10, -6, 4, 0]
                    : [0, 0, 0, 3, 6, 7, 4, 0, 0, 0]
                  ).map((angle) => String(angle) + 'deg'),
                }),
              },
              {
                scale: motion(
                  [0, 0.17, 0.34, 0.43, 1],
                  [1, 1.03, 0.96, 1.12, 1],
                ),
              },
            ],
          }}
        >
          {old}
          {hatch ? (
            <Animated.View
              style={[
                StyleSheet.absoluteFill,
                { opacity: motion([0, 0.16, 0.25, 0.43, 1], [0, 0, 1, 1, 0]) },
              ]}
            >
              <Svg height={side} viewBox="0 0 100 100" width={side}>
                <Path
                  d="M36 30 L47 41 44 46 55 53 49 58 58 63 53 74 M54 52 L62 47 67 50 76 44 M49 58 L39 61 35 57 27 61"
                  fill="none"
                  stroke={colors.rankGold}
                  strokeLinejoin="round"
                  strokeWidth={2.6}
                />
                <Path
                  d="M36 30 L47 41 44 46 55 53 49 58 58 63 53 74 M54 52 L62 47 67 50 76 44 M49 58 L39 61 35 57 27 61"
                  fill="none"
                  stroke={colors.white}
                  strokeLinejoin="round"
                  strokeWidth={1.2}
                />
              </Svg>
            </Animated.View>
          ) : undefined}
        </Animated.View>
      ) : undefined}
      {feeding ? (
        <Animated.View
          style={{
            opacity: motion([0, 0.09, 0.3, 0.42, 1], [0, 1, 1, 0, 0]),
            position: 'absolute',
            transform: [
              {
                translateX: motion(
                  [0, 0.19, 0.34, 0.45, 1],
                  [side * 0.72, side * 0.27, side * 0.055, 0, 0],
                ),
              },
              {
                translateY: motion(
                  [0, 0.16, 0.32, 0.45, 1],
                  [side * 0.36, side * 0.07, side * 0.12, -side * 0.03, 0],
                ),
              },
              {
                rotate: phase.interpolate({
                  inputRange: [0, 0.2, 0.39, 1],
                  outputRange: ['22deg', '0deg', '-24deg', '-24deg'],
                }),
              },
              {
                scale: motion(
                  [0, 0.16, 0.29, 0.43, 1],
                  [0.6, 1.1, 1, 0.04, 0.04],
                ),
              },
            ],
          }}
          testID="feeding-bowl"
        >
          {feeding}
        </Animated.View>
      ) : undefined}
      {[0, 0.095].map((delay) => (
        <Animated.View
          key={delay}
          style={{
            backgroundColor:
              delay === 0 && !incubate
                ? 'rgba(255,255,255,0.86)'
                : 'transparent',
            borderColor: delay === 0 ? tint : colors.white,
            borderRadius: ring / 2,
            borderWidth: delay === 0 ? 3 : 2,
            height: ring,
            opacity: motion(
              [0, 0.31 + delay, 0.425 + delay, 0.69 + delay, 1],
              [0, 0, feed && !old ? 0.38 : 0.98, 0, 0],
            ),
            position: 'absolute',
            transform: [
              { translateY: incubate ? side * 0.33 : 0 },
              {
                scaleX: motion(
                  [0, 0.29 + delay, 0.69 + delay, 1],
                  [0.06, 0.06, 1.96, 1.96],
                ),
              },
              {
                scaleY: motion(
                  [0, 0.29 + delay, 0.69 + delay, 1],
                  [0.06, 0.06, incubate ? 0.29 : 1.96, incubate ? 0.29 : 1.96],
                ),
              },
            ],
            width: ring,
          }}
        />
      ))}
      {Array.from({ length: 12 }, (_, index) => {
        const angle = (index * Math.PI) / 6;
        const radius = (index % 2 === 0 ? 0.71 : 0.52) * side;
        const x = radius * Math.cos(angle);
        const y = radius * Math.sin(angle);
        const heart = feed && index % 2 === 0;
        const gem = purchase && index % 3 === 0;
        const delay = (index % 3) * 0.041;
        return (
          <Animated.View
            key={angle}
            style={{
              opacity: motion(
                [0, 0.37 + delay, 0.54 + delay, 0.76 + delay, 1],
                [0, 0, 1, 1, 0],
              ),
              position: 'absolute',
              transform: [
                {
                  translateX: motion(
                    [0, 0.35 + delay, 0.72, 1],
                    [0, 0, x * 0.91, x],
                  ),
                },
                {
                  translateY: motion(
                    [0, 0.35 + delay, 0.74, 1],
                    [
                      0,
                      0,
                      y * 0.81,
                      heart || incubate ? y - side * 0.4 : y + side * 0.13,
                    ],
                  ),
                },
                {
                  rotate: phase.interpolate({
                    inputRange: [0, 1],
                    outputRange: [
                      '0deg',
                      heart || gem
                        ? String(Math.round(Math.cos(angle) * 26)) + 'deg'
                        : '145deg',
                    ],
                  }),
                },
                { scale: motion([0, 0.36, 0.59, 1], [0.1, 0.1, 1.23, 0.64]) },
              ],
            }}
          >
            {gem ? (
              <SpiritStoneIcon size={25} />
            ) : (
              <Label
                bold
                color={
                  heart ? colors.streakRed : index % 2 ? tint : colors.rankGold
                }
                size={index % 2 ? 18 : 26}
              >
                {heart ? '♥' : '✦'}
              </Label>
            )}
          </Animated.View>
        );
      })}
      {feed && result.companion ? (
        <Animated.View
          style={{
            backgroundColor: colors.primaryAction,
            borderRadius: 18,
            opacity: motion([0, 0.42, 0.53, 0.9, 1], [0, 0, 1, 1, 0]),
            paddingHorizontal: 14,
            paddingVertical: 5,
            position: 'absolute',
            transform: [
              {
                translateY: motion(
                  [0, 0.4, 0.78, 1],
                  [0, 0, -side * 0.34, -side * 0.41],
                ),
              },
            ],
          }}
        >
          <Label bold color={colors.white} size={17}>
            {result.companion.exp} EXP
          </Label>
        </Animated.View>
      ) : undefined}
    </View>
  );
}
const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center', paddingBottom: 17 },
});
