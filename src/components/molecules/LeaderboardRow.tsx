import type { ExperienceLeaderboardItem } from '@/services/leaderboard';

import { Text, View } from 'react-native';

import { useTheme } from '@/theme';

import { UserAvatar } from '@/components/atoms/UserAvatar';

type Props = {
  readonly anonymous?: boolean;
  readonly first: boolean;
  readonly item: ExperienceLeaderboardItem;
  readonly podiumIndex?: number;
};

const portrait = { compact: 34, regular: 36 };

export function LeaderboardRow({
  anonymous = false,
  first,
  item,
  podiumIndex = undefined,
}: Props) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  const compact = podiumIndex !== undefined;
  const divider = {
    borderColor: colors.panelBorder,
    borderTopWidth: first ? 0 : 1,
  };
  const rankColors = [colors.amber, colors.violet, colors.rankBronze];
  const name =
    compact && !item.fullName && item.email ? item.email : playerName(item);
  return (
    <View
      style={[
        layout.row,
        layout.itemsCenter,
        { gap: 12 },
        compact
          ? { paddingHorizontal: 3 }
          : [divider, { minHeight: 50, paddingVertical: 6 }],
      ]}
    >
      <View
        style={[
          layout.itemsCenter,
          layout.justifyCenter,
          compact
            ? {
                backgroundColor:
                  item.rank == undefined
                    ? colors.tabInactive
                    : rankColors[podiumIndex],
                borderRadius: 13,
                height: 25,
                minWidth: 25,
              }
            : [
                backgrounds.primaryLight,
                { borderRadius: 16, height: 28, width: 28 },
              ],
        ]}
      >
        <Text
          adjustsFontSizeToFit
          numberOfLines={1}
          style={[
            compact
              ? item.rank == undefined || podiumIndex === 1
                ? fonts.white
                : fonts.inkNavy
              : fonts.inkMuted,
            fonts.weight_800,
            compact ? { fontSize: 13 } : { fontSize: 15 },
          ]}
        >
          {item.rank ?? '—'}
        </Text>
      </View>
      <View
        style={[
          layout.flex_1,
          layout.row,
          layout.itemsCenter,
          { gap: 12 },
          compact && [divider, { minHeight: 46 }],
        ]}
      >
        <UserAvatar
          photoUrl={anonymous ? undefined : item.photo?.path}
          size={compact ? portrait.compact : portrait.regular}
        />
        <View style={layout.flex_1}>
          <Text
            numberOfLines={1}
            style={[
              compact
                ? [fonts.ink, fonts.weight_700]
                : [fonts.inkNavy, fonts.weight_800],
              { fontSize: 15 },
            ]}
          >
            {anonymous ? 'Ẩn danh' : name}
          </Text>
          <Text
            style={[fonts.inkMuted, compact ? fonts.size_12 : { fontSize: 13 }]}
          >
            {compact
              ? `HSK ${item.currentHskLevel ?? '—'}`
              : `Level ${item.level || 1}`}
          </Text>
        </View>
        <Text
          adjustsFontSizeToFit
          numberOfLines={1}
          style={[
            fonts.inkMuted,
            compact ? fonts.weight_700 : fonts.weight_800,
            { fontSize: 15, maxWidth: '35%' },
          ]}
        >
          {item.totalExp.toLocaleString('vi-VN')} EXP
        </Text>
      </View>
    </View>
  );
}

export function playerName(item: ExperienceLeaderboardItem) {
  return item.fullName || 'Học viên #' + String(item.id);
}
