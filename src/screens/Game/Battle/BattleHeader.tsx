import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useTheme } from '@/theme';

import { StudyIcon } from '@/components/atoms/StudyIcon';

const turnSeconds = 10;
const radius = 29;
const length = 2 * Math.PI * radius;
type Props = {
  readonly isMyTurn: boolean;
  readonly maxTurnsPerPlayer: number;
  readonly revealed: boolean;
  readonly timeLeft: number;
  readonly turnNumber: number;
};

export function BattleHeader({
  isMyTurn,
  maxTurnsPerPlayer,
  revealed,
  timeLeft,
  turnNumber,
}: Props) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  return (
    <View
      style={[
        layout.row,
        layout.itemsCenter,
        backgrounds.blueTint,
        {
          borderRadius: 16,
          gap: 10,
          paddingLeft: 12,
          paddingRight: 8,
          paddingVertical: 6,
        },
      ]}
    >
      <StudyIcon color={colors.primary} name="stopwatch" size={28} />
      <View style={[layout.flex_1, { gap: 3 }]}>
        <Text
          accessibilityLiveRegion="polite"
          style={[fonts.inkNavy, fonts.weight_800, { fontSize: 17 }]}
        >
          {isMyTurn ? 'Lượt của bạn' : 'Lượt đối thủ'} ({turnNumber}/
          {maxTurnsPerPlayer})
        </Text>
        <Text style={[fonts.inkNavy, { fontSize: 13, lineHeight: 18 }]}>
          {revealed
            ? 'Đang hiển thị đáp án'
            : isMyTurn
              ? 'Đối thủ đang theo dõi lượt của bạn'
              : 'Bạn đang theo dõi lượt của đối thủ'}
        </Text>
      </View>
      <Countdown seconds={Math.min(timeLeft, turnSeconds)} />
    </View>
  );
}

function Countdown({ seconds }: { readonly seconds: number }) {
  const { colors, fonts, layout } = useTheme();
  return (
    <View
      style={[
        layout.itemsCenter,
        layout.justifyCenter,
        { height: 64, width: 64 },
      ]}
    >
      <View style={StyleSheet.absoluteFill}>
        <Svg height={64} viewBox="0 0 64 64" width={64}>
          <Circle
            cx={32}
            cy={32}
            fill={colors.white}
            r={radius}
            stroke={colors.duelSky}
            strokeWidth={4}
          />
          <Circle
            cx={32}
            cy={32}
            fill="none"
            r={radius}
            stroke={colors.primary}
            strokeDasharray={[length, length]}
            strokeDashoffset={length * (1 - seconds / turnSeconds)}
            strokeLinecap="round"
            strokeWidth={4}
            transform="rotate(-90 32 32)"
          />
        </Svg>
      </View>
      <Text
        style={[
          fonts.inkNavy,
          fonts.weight_900,
          { fontSize: 24, includeFontPadding: false, lineHeight: 26 },
        ]}
      >
        {seconds}
      </Text>
      <Text style={[fonts.inkNavy, fonts.weight_600, fonts.size_12]}>giây</Text>
    </View>
  );
}
