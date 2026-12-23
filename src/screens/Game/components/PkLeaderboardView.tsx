import type { PkLeaderboardItem } from '@/services/leaderboard';

import { HTTPError } from 'ky';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme';

import { Button } from '@/components/atoms';
import { UserAvatar } from '@/components/atoms/UserAvatar';

import { usePkLeaderboard } from '@/services/leaderboard';
import { useConnectionStatus } from '@/services/offline/useOffline';

import { GameNotice } from './GameUI';

const avatarSize = 36;
const forbiddenStatus = 403;
const percentageScale = 100;
const numberFormat = new Intl.NumberFormat('vi-VN');
const percentFormat = new Intl.NumberFormat('vi-VN', {
  maximumFractionDigits: 1,
  style: 'percent',
});

const styles = StyleSheet.create({
  body: {
    gap: 12,
    paddingHorizontal: 14,
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
    padding: 12,
  },
  identity: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  name: {
    flex: 1,
    fontSize: 16,
  },
  note: {
    borderRadius: 12,
    fontSize: 13,
    lineHeight: 19,
    padding: 12,
  },
  pageControls: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'space-between',
  },
  rank: {
    minWidth: 30,
  },
  stat: {
    alignItems: 'center',
    flexBasis: '23%',
    flexGrow: 1,
    gap: 2,
  },
  stats: {
    borderTopWidth: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    paddingTop: 10,
  },
  value: {
    fontVariant: ['tabular-nums'],
  },
});

export function PkLeaderboardView({
  active,
  onPage,
  page,
  userId,
}: {
  readonly active: boolean;
  readonly onPage: (page: number) => void;
  readonly page: number;
  readonly userId: number | undefined;
}) {
  const { backgrounds, fonts } = useTheme();
  const connection = useConnectionStatus();
  const online = connection === 'online';
  const { data, error, isPending, refetch } = usePkLeaderboard(
    userId,
    page,
    active && online,
  );
  const entries = data?.leaderboard ?? [];
  const totalPages = Math.max(1, data?.totalPages ?? page);
  const forbidden =
    error instanceof HTTPError && error.response.status === forbiddenStatus;
  let emptyMessage = 'Chưa có trận PK đã hoàn tất để xếp hạng.';
  if (connection === 'offline')
    emptyMessage = 'Kết nối mạng để xem bảng xếp hạng PK.';
  else if (connection === 'unreachable')
    emptyMessage =
      'Máy chủ chưa phản hồi. Bảng xếp hạng sẽ tải khi kết nối lại.';
  else if (isPending) emptyMessage = 'Đang tải bảng xếp hạng PK…';
  else if (forbidden)
    emptyMessage = 'Tài khoản của bạn chưa có quyền xem bảng xếp hạng PK.';
  else if (error) emptyMessage = 'Không thể tải bảng xếp hạng PK.';
  else if (page > totalPages) emptyMessage = 'Trang này không còn dữ liệu.';

  return (
    <View style={styles.body}>
      <Text style={[backgrounds.blueTint, fonts.inkNavy, styles.note]}>
        Ưu tiên thắng nhiều, thua ít, rồi hòa nhiều. Cùng thành tích thì đồng
        hạng. Tỷ lệ thắng tính trên tất cả trận đã hoàn tất.
      </Text>
      {entries.length > 0 ? (
        entries.map((entry) => (
          <PkRankRow
            entry={entry}
            isViewer={entry.id === userId}
            key={entry.id}
          />
        ))
      ) : (
        <GameNotice
          message={emptyMessage}
          retry={
            online && error && !forbidden
              ? () => {
                  void refetch();
                }
              : undefined
          }
        />
      )}
      {page > 1 || totalPages > 1 ? (
        <View style={styles.pageControls}>
          <Button
            accessibilityLabel="Trang trước bảng xếp hạng PK"
            accessibilityRole="button"
            disabled={page <= 1}
            onPress={() => {
              onPage(page - 1);
            }}
            title="Trước"
            variant="outline"
          />
          <Text accessibilityLiveRegion="polite" style={fonts.inkNavy}>
            Trang {page}/{totalPages}
          </Text>
          <Button
            accessibilityLabel="Trang sau bảng xếp hạng PK"
            accessibilityRole="button"
            disabled={!online || isPending || !!error || page >= totalPages}
            onPress={() => {
              onPage(page + 1);
            }}
            title="Sau"
            variant="outline"
          />
        </View>
      ) : undefined}
    </View>
  );
}

function PkRankRow({
  entry,
  isViewer,
}: {
  readonly entry: PkLeaderboardItem;
  readonly isViewer: boolean;
}) {
  const { backgrounds, colors, fonts } = useTheme();
  const stats = [
    { label: 'Thắng', style: fonts.success, value: entry.wins },
    { label: 'Thua', style: fonts.red500, value: entry.losses },
    { label: 'Hòa', style: fonts.inkMuted, value: entry.draws },
    {
      label: '% thắng',
      style: fonts.blueAccent,
      value: percentFormat.format(entry.winRate / percentageScale),
    },
  ];
  return (
    <View
      style={[
        styles.card,
        { borderColor: isViewer ? colors.blueAccent : colors.panelBorder },
        isViewer && backgrounds.blueTint,
      ]}
    >
      <View style={styles.identity}>
        <Text
          accessibilityLabel={`Hạng ${entry.rank}`}
          style={[fonts.inkNavy, fonts.weight_800, styles.rank]}
        >
          #{entry.rank}
        </Text>
        <UserAvatar photoUrl={entry.photo?.path} size={avatarSize} />
        <Text
          numberOfLines={1}
          style={[fonts.inkNavy, fonts.weight_800, styles.name]}
        >
          {entry.fullName}
        </Text>
        {isViewer ? (
          <Text style={[fonts.primaryAction, fonts.weight_700]}>Bạn</Text>
        ) : undefined}
      </View>
      <View style={[styles.stats, { borderTopColor: colors.panelBorder }]}>
        {stats.map(({ label, style, value }) => (
          <View key={label} style={styles.stat}>
            <Text
              style={[fonts.size_16, fonts.weight_800, style, styles.value]}
            >
              {typeof value === 'number' ? numberFormat.format(value) : value}
            </Text>
            <Text style={[fonts.inkMuted, fonts.size_12]}>{label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
