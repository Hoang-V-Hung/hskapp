import type { LeaderboardEntry } from '@/services/leaderboard';

import { StyleSheet, Text, View } from 'react-native';
import Svg, {
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Stop,
} from 'react-native-svg';

import { useTheme } from '@/theme';

import { PkRecordText } from '@/components/atoms/PkRecordText';
import { UserAvatar } from '@/components/atoms/UserAvatar';
import { playerName } from '@/components/molecules/LeaderboardRow';

import { formatLT } from '@/services/companions';
import { pkWinRate } from '@/services/leaderboard';

import { Waves } from './GameArt';

export function Podium({
  first,
  second,
  third,
}: {
  readonly first: LeaderboardEntry;
  readonly second: LeaderboardEntry;
  readonly third: LeaderboardEntry;
}) {
  const { backgrounds, layout } = useTheme();
  return (
    <View
      style={[
        backgrounds.blueTint,
        layout.row,
        layout.justifyCenter,
        layout.itemsEnd,
        {
          borderRadius: 18,
          overflow: 'hidden',
          paddingHorizontal: 9,
          paddingVertical: 6,
        },
      ]}
    >
      <Waves />
      <PodiumStep item={second} />
      <PodiumStep item={first} />
      <PodiumStep item={third} />
    </View>
  );
}

function Laurels() {
  const { colors } = useTheme();
  return (
    <View
      pointerEvents="none"
      style={{ height: 96, position: 'absolute', top: 10, width: 138 }}
    >
      <Svg height={96} viewBox="0 0 138 96" width={138}>
        {['translate(0 0)', 'translate(138 0) scale(-1 1)'].map((transform) => (
          <G key={transform} transform={transform}>
            <Path
              d="M42 87Q-4 62 18 10"
              fill="none"
              stroke={colors.rankGold}
              strokeWidth={1.5}
            />
            <Path
              d="M17 15Q15 6 25 1Q27 10 17 15M14 24Q5 20 9 8Q15 14 14 24M12 38Q3 32 4 21Q13 28 12 38M13 51Q2 46 1 35Q11 39 13 51M18 63Q6 60 3 49Q13 51 18 63M27 75Q15 77 9 65Q23 66 27 75M40 86Q26 87 20 79Q30 77 40 86Z"
              fill={colors.rankGold}
            />
            <Path
              d="M14 27Q24 24 25 14Q15 17 14 27M12 42Q21 38 22 27Q12 32 12 42M15 55Q24 47 21 40Q14 43 15 55M21 67Q27 61 23 51Q17 57 21 67M30 77Q34 69 27 63Q24 70 30 77Z"
              fill={colors.amber}
            />
          </G>
        ))}
      </Svg>
    </View>
  );
}

function PodiumStep({ item }: { readonly item: LeaderboardEntry }) {
  const { colors, fonts, layout } = useTheme();
  const pk = 'wins' in item;
  const first = item.rank === 1;
  const second = item.rank === 2;
  const metal = first
    ? colors.rankGold
    : second
      ? colors.rankSilver
      : colors.rankBronze;
  const tint = first
    ? colors.rankGoldLight
    : second
      ? colors.rankSilverLight
      : colors.rankBronzeLight;
  const size = first
    ? { avatar: 70, crownHeight: 25, crownWidth: 44, shade: 0.43 }
    : { avatar: 52, crownHeight: 19, crownWidth: 32, shade: 0.19 };
  const gradient = 'podium' + String(item.id);
  return (
    <View
      style={[
        layout.itemsCenter,
        { flexShrink: 1, marginBottom: 4, width: '33%' },
        first && { marginBottom: 0, width: '37%', zIndex: 1 },
      ]}
    >
      <View style={[layout.itemsCenter, { marginBottom: -16, zIndex: 1 }]}>
        {first ? <Laurels /> : undefined}
        <Svg
          height={size.crownHeight}
          style={{ marginBottom: -3 }}
          viewBox="0 0 44 25"
          width={size.crownWidth}
        >
          <Path d="M2 7L13 14L22 2L31 14L42 7L37 24Q22 20 7 24Z" fill={metal} />
          <Path
            d="M7 12L14 17L22 7L29 17L36 13L34 21Q22 18 10 21Z"
            fill={tint}
          />
          <Ellipse cx="22" cy="3" fill={metal} rx="3" ry="3" />
          <Ellipse cx="3" cy="7" fill={metal} rx="3" ry="3" />
          <Ellipse cx="41" cy="7" fill={metal} rx="3" ry="3" />
        </Svg>
        <View
          style={{
            backgroundColor: tint,
            borderColor: metal,
            borderRadius: 45,
            borderWidth: 4,
            padding: 1,
          }}
        >
          <UserAvatar photoUrl={item.photo?.path} size={size.avatar} />
        </View>
        <View
          style={[
            layout.itemsCenter,
            layout.justifyCenter,
            {
              backgroundColor: tint,
              borderColor: colors.white,
              borderRadius: 20,
              borderWidth: 2,
              elevation: 2,
              height: 29,
              marginTop: -12,
              width: 29,
            },
          ]}
        >
          <Text
            accessibilityLabel={`Hạng ${item.rank}`}
            style={[fonts.inkNavy, fonts.weight_900, fonts.size_16]}
          >
            {item.rank}
          </Text>
        </View>
      </View>
      <View
        style={[
          layout.fullWidth,
          layout.itemsCenter,
          layout.justifyCenter,
          {
            gap: 2,
            minHeight: 84,
            paddingBottom: 8,
            paddingHorizontal: 7,
            paddingTop: 19,
          },
          first && { minHeight: 108, paddingBottom: 15 },
        ]}
      >
        <View style={StyleSheet.absoluteFill}>
          <Svg
            height="100%"
            preserveAspectRatio="none"
            viewBox="0 0 120 100"
            width="100%"
          >
            <Defs>
              <LinearGradient id={gradient} x1="0" x2="1" y1="0" y2="0">
                <Stop offset="0" stopColor={tint} />
                <Stop
                  offset="0.5"
                  stopColor={first ? colors.rankGoldLight : colors.white}
                />
                <Stop offset="1" stopColor={tint} />
              </LinearGradient>
            </Defs>
            <Path
              d="M10 9Q60 -9 110 9L120 95Q60 104 0 95Z"
              fill={'url(#' + gradient + ')'}
            />
            <Path
              d="M10 9Q60 -9 110 9Q60 16 10 9"
              fill={colors.white}
              opacity={0.64}
            />
            <Path
              d="M10 9L25 11L16 97L0 95ZM110 9L95 11L104 97L120 95Z"
              fill={metal}
              opacity={size.shade}
            />
          </Svg>
        </View>
        <Text
          adjustsFontSizeToFit
          minimumFontScale={0.74}
          numberOfLines={1}
          style={[
            fonts.inkNavy,
            fonts.weight_900,
            { fontSize: 14, maxWidth: '100%' },
            first && fonts.size_16,
          ]}
        >
          {playerName(item)}
        </Text>
        {pk ? (
          <PkRecordText record={item} />
        ) : (
          <Text
            adjustsFontSizeToFit
            numberOfLines={1}
            style={[fonts.inkNavy, fonts.size_12]}
          >
            Level {item.level || 1}
          </Text>
        )}
        <Text
          adjustsFontSizeToFit
          numberOfLines={1}
          style={[fonts.inkNavy, fonts.weight_800, { fontSize: 14 }]}
        >
          {pk ? pkWinRate(item) : formatLT(item.totalSpiritStones)}
        </Text>
      </View>
    </View>
  );
}
