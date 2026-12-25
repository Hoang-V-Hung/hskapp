import type { LeaderboardEntry } from '@/services/leaderboard';

import { Text, View } from 'react-native';

import { useTheme } from '@/theme';

import { PkRecordText } from '@/components/atoms/PkRecordText';
import { UserAvatar } from '@/components/atoms/UserAvatar';

import { formatLT } from '@/services/companions';
import { pkWinRate } from '@/services/leaderboard';

type Props = {
  readonly anonymous?: boolean;
  readonly first: boolean;
  readonly isViewer: boolean;
  readonly item: LeaderboardEntry;
  readonly podiumIndex?: number;
};

const portrait = { compact: 34, regular: 36 };

export function LeaderboardRow({
  anonymous = false,
  first,
  isViewer,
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
  const name = playerName(item);
  const pk = 'wins' in item;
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
                backgroundColor: rankColors[podiumIndex],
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
          accessibilityLabel={`Hạng ${item.rank}`}
          adjustsFontSizeToFit
          numberOfLines={1}
          style={[
            compact
              ? podiumIndex === 1
                ? fonts.white
                : fonts.inkNavy
              : fonts.inkMuted,
            fonts.weight_800,
            compact ? { fontSize: 13 } : { fontSize: 15 },
          ]}
        >
          {item.rank}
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
          {pk ? (
            <PkRecordText isViewer={isViewer} record={item} />
          ) : (
            <Text
              numberOfLines={1}
              style={[
                isViewer ? fonts.primaryAction : fonts.inkMuted,
                compact ? fonts.size_12 : { fontSize: 13 },
              ]}
            >
              {isViewer ? 'Bạn · ' : ''}
              {compact
                ? `HSK ${item.currentHskLevel ?? '—'}`
                : `Level ${item.level || 1}`}
            </Text>
          )}
        </View>
        <Text
          adjustsFontSizeToFit
          numberOfLines={1}
          style={[
            isViewer ? fonts.primaryAction : fonts.inkMuted,
            compact ? fonts.weight_700 : fonts.weight_800,
            { fontSize: 15, maxWidth: '35%' },
          ]}
        >
          {pk ? pkWinRate(item) : formatLT(item.totalSpiritStones)}
        </Text>
      </View>
    </View>
  );
}

export function playerName(item: LeaderboardEntry) {
  return item.fullName || 'Học viên #' + String(item.id);
}
