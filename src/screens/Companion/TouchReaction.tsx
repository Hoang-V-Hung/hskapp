/* eslint-disable no-magic-numbers -- Animation timing, touch thresholds and relative coordinates. */
import type { ComponentProps } from 'react';
import type { GestureResponderEvent } from 'react-native';

import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  useAnimatedValue,
  View,
} from 'react-native';

import { useTheme } from '@/theme';

import { Label } from './Controls';
import { PetReaction } from './PetReaction';

type Subject = 'egg' | 'pet' | 'prize';

type TouchProps = {
  readonly onHatch?: () => void;
  readonly subject: Subject;
} & ComponentProps<typeof PetReaction>;

export function TouchReaction({ subject, ...props }: TouchProps) {
  if (subject === 'pet') return <PetReaction {...props} />;
  return <ItemReaction {...props} subject={subject} />;
}

function ItemReaction({
  children = undefined,
  enabled,
  onHatch = undefined,
  reduced,
  side,
  subject,
}: TouchProps) {
  const { colors } = useTheme();
  const egg = subject === 'egg';
  const tint = colors.rankGold;
  const progress = useAnimatedValue(1);
  const [point, setPoint] = useState({
    stroke: false,
    x: side * 0.5,
    y: side * 0.5,
  });
  const [still, setStill] = useState(false);
  const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    progress.setValue(1);
    return () => {
      clearTimeout(timeout.current);
      progress.stopAnimation();
    };
  }, [enabled, progress, reduced]);

  const play = (
    event: Partial<Pick<GestureResponderEvent, 'nativeEvent'>> | undefined,
    stroke: boolean,
  ) => {
    if (!enabled) return;
    const x = event?.nativeEvent?.locationX ?? side * 0.5;
    const y = event?.nativeEvent?.locationY ?? side * 0.5;
    setPoint({
      stroke,
      x: Math.max(14, Math.min(side - 14, x)),
      y: Math.max(28, Math.min(side - 20, y)),
    });
    if (reduced) {
      setStill(true);
      clearTimeout(timeout.current);
      timeout.current = setTimeout(() => {
        setStill(false);
      }, 650);
      return;
    }
    progress.setValue(0);
    Animated.timing(progress, {
      duration: stroke ? 1040 : egg ? 840 : 940,
      easing: Easing.linear,
      toValue: 1,
      useNativeDriver: true,
    }).start();
  };
  const motion = (inputRange: number[], outputRange: number[]) =>
    progress.interpolate({ inputRange, outputRange });
  const sign = point.x < side / 2 ? -1 : 1;
  const lean = egg
    ? [0, -9, 8, -6, 4, -2, 0, 0]
    : point.stroke
      ? [0, 3, 6, 4, 1, -1, 0, 0]
      : [0, -3, 2, 3, 0, -1, 0, 0];
  return (
    <Pressable
      accessibilityHint={onHatch ? 'Mở trứng ngay để nhận linh thú' : undefined}
      accessibilityLabel={egg ? 'Chạm vào trứng' : 'Phần thưởng'}
      accessibilityRole="button"
      disabled={!enabled}
      onLongPress={(event) => {
        play(event, true);
      }}
      onPress={(event) => {
        if (onHatch) onHatch();
        else play(event, false);
      }}
      style={{
        alignItems: 'center',
        height: side,
        justifyContent: 'center',
        width: side,
      }}
    >
      <Animated.View
        pointerEvents="none"
        style={{
          transform: [
            {
              translateY: motion(
                [0, 0.1, 0.26, 0.42, 0.56, 0.68, 0.8, 1],
                egg
                  ? [0, 2, -6, 0, -3, 0, 0, 0]
                  : point.stroke
                    ? [0, 1, 3, 0, -4, -2, 0, 0]
                    : [0, 4, -21, 0, -7, 0, 0, 0],
              ),
            },
            {
              rotate: progress.interpolate({
                inputRange: [0, 0.08, 0.18, 0.29, 0.39, 0.5, 0.66, 1],
                outputRange: lean.map((angle) => String(sign * angle) + 'deg'),
              }),
            },
            {
              scale: motion(
                [0, 0.1, 0.26, 0.5, 0.7, 1],
                [1, 0.96, point.stroke ? 1.06 : 1.035, 0.99, 1, 1],
              ),
            },
          ],
        }}
      >
        {children}
      </Animated.View>
      {enabled && !reduced ? (
        <View
          pointerEvents="none"
          style={[styles.touch, { left: point.x, top: point.y }]}
        >
          <Animated.View
            style={[
              styles.ring,
              {
                borderColor: tint,
                opacity: motion([0, 0.06, 0.41, 1], [0, 0.96, 0, 0]),
                transform: [
                  { scale: motion([0, 0.45, 1], [0.22, 1.65, 1.65]) },
                ],
              },
            ]}
          />
          {[-1, 1, -0.48, 0.48, 0].map((k, index) => {
            const delay = 0.025 * index;
            return (
              <Animated.View
                key={k}
                style={{
                  opacity: motion(
                    [0, delay + 0.06, 0.22 + delay, 0.58 + delay, 1],
                    [0, 0.5, 1, 1, 0],
                  ),
                  position: 'absolute',
                  transform: [
                    {
                      translateX: motion(
                        [0, delay + 0.04, 0.55, 1],
                        [0, 0, k * side * 0.23, k * side * 0.4],
                      ),
                    },
                    {
                      translateY: motion(
                        [0, delay + 0.04, 0.58, 1],
                        [
                          0,
                          0,
                          -side * (0.19 + 0.038 * index),
                          -side * (0.34 + 0.044 * index),
                        ],
                      ),
                    },
                    {
                      scale: motion(
                        [0, 0.2 + delay, 0.38 + delay, 1],
                        [0.1, 1.25, 1, 0.52],
                      ),
                    },
                    {
                      rotate: progress.interpolate({
                        inputRange: [0, 1],
                        outputRange: ['0deg', String(k * 115) + 'deg'],
                      }),
                    },
                  ],
                }}
              >
                <Label
                  bold
                  color={tint}
                  size={index === 4 ? 27 : index < 2 ? 20 : 15}
                >
                  ✦
                </Label>
              </Animated.View>
            );
          })}
        </View>
      ) : undefined}
      {enabled && reduced && still ? (
        <View
          pointerEvents="none"
          style={[styles.touch, { left: point.x, top: point.y }]}
        >
          <Label bold color={tint} size={28}>
            ✦
          </Label>
        </View>
      ) : undefined}
    </Pressable>
  );
}
const styles = StyleSheet.create({
  ring: {
    borderRadius: 32,
    borderWidth: 1.5,
    height: 64,
    position: 'absolute',
    width: 64,
  },
  touch: {
    alignItems: 'center',
    height: 0,
    justifyContent: 'center',
    position: 'absolute',
    width: 0,
  },
});
