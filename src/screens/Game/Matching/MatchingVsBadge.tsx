import { useEffect } from 'react';
import { Animated, Text, useAnimatedValue } from 'react-native';

import { useTheme } from '@/theme';

export function MatchingVsBadge({
  active = true,
}: {
  readonly active?: boolean;
}) {
  const { colors, fonts } = useTheme();
  const pulseAnim = useAnimatedValue(1);

  useEffect(() => {
    if (!active) {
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
  }, [pulseAnim, active]);

  return (
    <Animated.View
      style={{
        alignItems: 'center',
        backgroundColor: colors.duelSky,
        borderRadius: 24,
        height: 48,
        justifyContent: 'center',
        marginHorizontal: 8,
        transform: [{ scale: pulseAnim }],
        width: 48,
      }}
    >
      <Text style={[fonts.primary, fonts.weight_900, fonts.size_20]}>VS</Text>
    </Animated.View>
  );
}

export default MatchingVsBadge;
