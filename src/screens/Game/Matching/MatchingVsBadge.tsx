import { useEffect } from 'react';
import { Animated, Text, useAnimatedValue } from 'react-native';

import { useReducedMotion } from '@/navigation/useReducedMotion';
import { useTheme } from '@/theme';

export function MatchingVsBadge({
  active = true,
}: {
  readonly active?: boolean;
}) {
  const { colors, fonts } = useTheme();
  const reducedMotion = useReducedMotion();
  const pulseAnim = useAnimatedValue(1);

  useEffect(() => {
    if (!active || reducedMotion) {
      pulseAnim.setValue(1);
      return;
    }
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          duration: 800,
          toValue: 1.08,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          duration: 800,
          toValue: 1,
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    return () => {
      animation.stop();
    };
  }, [pulseAnim, active, reducedMotion]);

  return (
    <Animated.View
      style={{
        alignItems: 'center',
        backgroundColor: colors.primaryAction,
        borderRadius: 26,
        height: 52,
        justifyContent: 'center',
        marginHorizontal: 6,
        transform: [{ scale: pulseAnim }],
        width: 52,
      }}
    >
      <Text
        maxFontSizeMultiplier={1.15}
        style={[fonts.white, fonts.weight_900, fonts.size_24]}
      >
        VS
      </Text>
    </Animated.View>
  );
}

export default MatchingVsBadge;
