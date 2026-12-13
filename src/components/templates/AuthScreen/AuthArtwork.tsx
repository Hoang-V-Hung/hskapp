import { View } from 'react-native';
import Svg, {
  Defs,
  G,
  LinearGradient,
  Path,
  Rect,
  Stop,
  Text,
} from 'react-native-svg';

import { useTheme } from '@/theme';

const sizes = { heightRatio: 0.54, topOffset: 0.1 };

export default function AuthArtwork({ width }: { readonly width: number }) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityElementsHidden
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={{ position: 'absolute', right: 0, top: -width * sizes.topOffset }}
    >
      <Svg
        height={width * sizes.heightRatio}
        viewBox="0 0 240 130"
        width={width}
      >
        <Defs>
          <LinearGradient id="wave" x1="0%" x2="0%" y1="0%" y2="100%">
            <Stop offset="0" stopColor={colors.primary} stopOpacity={0.08} />
            <Stop offset="0.58" stopColor={colors.primary} stopOpacity={0.1} />
            <Stop offset="1" stopColor={colors.primary} stopOpacity={0} />
          </LinearGradient>
          <LinearGradient id="card" x1="0%" x2="100%" y1="0%" y2="100%">
            <Stop offset="0" stopColor={colors.white} />
            <Stop offset="1" stopColor={colors.primaryLight} />
          </LinearGradient>
        </Defs>
        <Path
          d="M0 91C98 92 150 52 240 14V130H120C73 112 28 98 0 91Z"
          fill="url(#wave)"
        />
        <Path
          d="M84 15l-3-7m-2 14-8-4m5 13-8 1"
          stroke={colors.primary}
          strokeLinecap="round"
          strokeOpacity={0.42}
          strokeWidth={1.8}
        />
        <G transform="rotate(-14 128 44)">
          <Rect
            fill={colors.primary}
            fillOpacity={0.13}
            height={56}
            rx={8}
            transform="translate(95 16)"
            width={66}
          />
          <Text
            fill={colors.primary}
            fillOpacity={0.4}
            fontSize={16}
            fontWeight="bold"
            transform="translate(108 41)"
          >
            HSK
          </Text>
          <Path
            d="M107 52h42m-42 10h31"
            stroke={colors.primary}
            strokeOpacity={0.09}
            strokeWidth={1.2}
          />
        </G>
        <G transform="rotate(14 172 59)">
          <Rect
            fill={colors.primary}
            fillOpacity={0.05}
            height={58}
            rx={9}
            transform="translate(140 36)"
            width={66}
          />
          <Rect
            fill="url(#card)"
            height={58}
            rx={9}
            stroke={colors.primary}
            strokeOpacity={0.08}
            transform="translate(139 31)"
            width={66}
          />
          <Path
            d="M157 48q9 1 6 5-2 1-6-5m-2 8q9 0 6 4-2 1-6-4m1 13q4 1 10-14l-5 18q-3 2-5-4m10-20 14-2 2-2 4 2-2 3q-1 8-5 14 5 5 13 7l-6 3q-6-3-10-8-5 6-14 9 8-5 12-11-5-6-6-13l-2 1Zm4 2q2 6 7 11 3-6 3-13Z"
            fill={colors.primaryAction}
            fillOpacity={0.61}
            fillRule="evenodd"
          />
        </G>
      </Svg>
    </View>
  );
}
