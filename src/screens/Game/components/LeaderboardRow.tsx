import type { ExperienceLeaderboardItem } from '@/services/leaderboard';

import { Text, View } from 'react-native';

import { useTheme } from '@/theme';

import { UserAvatar } from '@/components/atoms/UserAvatar';

export function LeaderboardRow({
  first,
  item,
}: {
  readonly first: boolean;
  readonly item: ExperienceLeaderboardItem;
}) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  return (
    <View
      style={[
        layout.row,
        layout.itemsCenter,
        {
          borderColor: colors.panelBorder,
          borderTopWidth: first ? 0 : 1,
          gap: 12,
          minHeight: 50,
          paddingVertical: 6,
        },
      ]}
    >
      <View
        style={[
          layout.itemsCenter,
          layout.justifyCenter,
          backgrounds.primaryLight,
          { borderRadius: 16, height: 28, width: 28 },
        ]}
      >
        <Text
          adjustsFontSizeToFit
          numberOfLines={1}
          style={[fonts.inkMuted, fonts.weight_800, { fontSize: 15 }]}
        >
          {item.rank ?? '—'}
        </Text>
      </View>
      <UserAvatar photoUrl={item.photo?.path} size={36} />
      <View style={layout.flex_1}>
        <Text
          numberOfLines={1}
          style={[fonts.inkNavy, fonts.weight_800, { fontSize: 15 }]}
        >
          {playerName(item)}
        </Text>
        <Text style={[fonts.inkMuted, { fontSize: 13 }]}>
          Level {item.level || 1}
        </Text>
      </View>
      <Text
        adjustsFontSizeToFit
        numberOfLines={1}
        style={[
          fonts.inkMuted,
          fonts.weight_800,
          { fontSize: 15, maxWidth: '35%' },
        ]}
      >
        {item.totalExp.toLocaleString('vi-VN')} EXP
      </Text>
    </View>
  );
}

export function playerName(item: ExperienceLeaderboardItem) {
  return item.fullName || 'Học viên #' + String(item.id);
}
