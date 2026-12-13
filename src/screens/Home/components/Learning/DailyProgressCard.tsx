import { Text, TouchableOpacity, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { useTheme } from '@/theme';

import { Logo, UserAvatar } from '@/components/atoms';

type DailyProgressCardProps = {
  readonly onProfile: () => void;
  readonly photoUrl?: string;
  readonly userName: string;
};

export function DailyProgressCard({
  onProfile,
  photoUrl = undefined,
  userName,
}: DailyProgressCardProps) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  return (
    <View style={{ paddingBottom: 16, paddingHorizontal: 16, paddingTop: 7 }}>
      <View
        pointerEvents="none"
        style={[
          layout.absolute,
          layout.bottom0,
          layout.right0,
          { height: 96, width: '70%' },
        ]}
      >
        <Svg
          height="100%"
          preserveAspectRatio="none"
          viewBox="0 0 270 96"
          width="100%"
        >
          <Defs>
            <LinearGradient id="sky" x1="0%" x2="20%" y1="100%" y2="15%">
              <Stop offset="0" stopColor={colors.white} stopOpacity={0} />
              <Stop offset="1" stopColor={colors.primary} stopOpacity={0.19} />
            </LinearGradient>
          </Defs>
          <Path d="M0 96C180 96 191 16 270 18V96Z" fill="url(#sky)" />
          <Path d="M66 96C204 96 203 47 270 46V96Z" fill="url(#sky)" />
        </Svg>
      </View>
      <View
        style={[
          layout.row,
          layout.itemsCenter,
          layout.justifyBetween,
          { gap: 12 },
        ]}
      >
        <Logo size={46} variant="brand" />
        <TouchableOpacity
          accessibilityLabel={`Mở hồ sơ của ${userName}`}
          accessibilityRole="button"
          hitSlop={5}
          onPress={onProfile}
          style={[
            layout.row,
            layout.itemsCenter,
            backgrounds.white,
            {
              borderColor: colors.fieldBorder,
              borderRadius: 24,
              borderWidth: 1,
              flexShrink: 1,
              gap: 7,
              minHeight: 34,
              paddingLeft: 8,
              paddingRight: 12,
              paddingVertical: 4,
            },
          ]}
        >
          <UserAvatar photoUrl={photoUrl} size={24} />
          <Text
            numberOfLines={1}
            style={[
              fonts.ink,
              fonts.weight_700,
              { flexShrink: 1, fontSize: 15 },
            ]}
          >
            {userName}
          </Text>
        </TouchableOpacity>
      </View>
      <View style={{ marginTop: 10, paddingLeft: 3 }}>
        <View style={[layout.row, layout.itemsEnd]}>
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            style={[
              fonts.inkNavy,
              fonts.weight_800,
              {
                flexShrink: 1,
                fontSize: 28,
                includeFontPadding: false,
                letterSpacing: -0.65,
                lineHeight: 34,
              },
            ]}
          >
            Chào {userName}!
          </Text>
          <Svg height={15} viewBox="0 0 54 15" width={54}>
            <Defs>
              <LinearGradient id="brush" x1="0%" x2="100%" y1="0%" y2="0%">
                <Stop offset="0" stopColor={colors.orange} />
                <Stop offset="1" stopColor={colors.orange} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Path d="M2 12Q20 -2 52 7l1 4Q25 5 2 14Z" fill="url(#brush)" />
          </Svg>
        </View>
        <Text
          style={[
            fonts.inkMuted,
            { fontSize: 14, lineHeight: 20, marginTop: 2 },
          ]}
        >
          Nâng cao mỗi ngày, tiến bộ không ngừng!
        </Text>
      </View>
    </View>
  );
}
