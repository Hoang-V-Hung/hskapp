import type { PkHistoryItem, usePkHistory } from '@/services/game/pkHistory';

import { Text, TouchableOpacity, View } from 'react-native';

import { useStudyLayout } from '@/hooks/useStudyLayout';
import { useTheme } from '@/theme';

import { GameNotice } from './GameUI';

type Props = {
  readonly history: ReturnType<typeof usePkHistory>;
  readonly onLeaderboard: () => void;
  readonly onPage: (page: number) => void;
  readonly page: number;
  readonly totalPages: number;
};

export function PkHistory({
  history,
  onLeaderboard,
  onPage,
  page,
  totalPages,
}: Props) {
  const { colors, fonts, layout } = useTheme();
  const { compact } = useStudyLayout();
  const items = history.data?.data ?? [];
  return (
    <View style={{ paddingHorizontal: 4 }}>
      <View
        style={[
          layout.row,
          layout.itemsCenter,
          layout.justifyBetween,
          layout.wrap,
          { columnGap: 4, marginBottom: 4 },
        ]}
      >
        <Text
          accessibilityRole="header"
          style={[
            fonts.inkNavy,
            fonts.weight_900,
            { fontSize: 19, letterSpacing: -0.45 },
            compact && fonts.size_16,
          ]}
        >
          Lịch sử thi đấu
        </Text>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={onLeaderboard}
          style={[layout.justifyCenter, { minHeight: 40 }]}
        >
          <Text
            style={[
              fonts.primary,
              fonts.weight_700,
              { fontSize: 14 },
              compact && fonts.size_12,
            ]}
          >
            Xem bảng xếp hạng
          </Text>
        </TouchableOpacity>
      </View>
      <View
        style={{
          borderColor: colors.panelBorder,
          borderRadius: 13,
          borderWidth: 1,
          overflow: 'hidden',
        }}
      >
        <HistoryRow />
        {items.length > 0 ? (
          items.map((item) => <HistoryRow item={item} key={item.id} />)
        ) : (
          <GameNotice
            message={
              history.isPending
                ? 'Đang tải lịch sử thi đấu…'
                : history.isError
                  ? 'Không thể tải lịch sử thi đấu.'
                  : 'Bạn chưa có trận đấu nào.'
            }
            retry={
              history.isError
                ? () => {
                    void history.refetch();
                  }
                : undefined
            }
          />
        )}
        {items.length > 0 || page > 1 ? (
          <View
            style={[
              layout.row,
              layout.itemsCenter,
              layout.justifyBetween,
              { paddingHorizontal: 5 },
            ]}
          >
            <PageButton
              disabled={page <= 1}
              label="Trước"
              onPress={() => {
                onPage(page - 1);
              }}
            />
            <Text
              accessibilityLiveRegion="polite"
              style={[fonts.inkNavy, fonts.weight_500, { fontSize: 14 }]}
            >
              Trang {page}/{totalPages}
            </Text>
            <PageButton
              disabled={
                page >= totalPages || history.isPending || history.isError
              }
              label="Sau"
              onPress={() => {
                onPage(page + 1);
              }}
            />
          </View>
        ) : undefined}
      </View>
    </View>
  );
}

function HistoryRow({ item = undefined }: { readonly item?: PkHistoryItem }) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  const { compact } = useStudyLayout();
  const type = [
    fonts.inkNavy,
    fonts.weight_800,
    { fontSize: 14 },
    compact && { fontSize: 12 },
  ];
  const outcome = item?.isWin
    ? {
        backgroundColor: colors.greenTint,
        color: colors.success,
        label: 'Thắng',
      }
    : item?.isDraw
      ? {
          backgroundColor: colors.primaryLight,
          color: colors.inkNavy,
          label: 'Hòa',
        }
      : {
          backgroundColor: colors.redTint,
          color: colors.red500,
          label: 'Thua',
        };
  return (
    <View
      style={[
        layout.row,
        layout.itemsCenter,
        {
          borderBottomWidth: 1,
          borderColor: colors.panelBorder,
          minHeight: 30,
          paddingHorizontal: 12,
          paddingVertical: 5,
        },
        !item && backgrounds.blueTint,
      ]}
    >
      <View
        style={[
          layout.row,
          layout.itemsCenter,
          layout.wrap,
          { gap: 6, width: '42%' },
        ]}
      >
        <Text style={type}>
          {item ? 'Trận ' + String(item.matchIndex) : 'Trận'}
        </Text>
        {item ? (
          <View
            style={{
              backgroundColor: outcome.backgroundColor,
              borderRadius: 13,
              paddingHorizontal: 9,
              paddingVertical: 2,
            }}
          >
            <Text
              style={[
                fonts.weight_700,
                fonts.size_12,
                { color: outcome.color },
              ]}
            >
              {outcome.label}
            </Text>
          </View>
        ) : undefined}
      </View>
      <Text style={[type, fonts.alignCenter, { width: '34%' }]}>
        {item ? `${item.correctCount}/${item.totalQuestions}` : 'Số câu đúng'}
      </Text>
      <Text
        style={[type, fonts.alignRight, layout.flex_1, item && fonts.primary]}
      >
        {item ? item.score : 'Số điểm'}
        {item?.spiritStonesEarned ? (
          <Text style={[fonts.weight_700, fonts.size_12, fonts.inkMuted]}>
            {'\n+' + String(item.spiritStonesEarned) + ' LT'}
          </Text>
        ) : undefined}
      </Text>
    </View>
  );
}

function PageButton({
  disabled,
  label,
  onPress,
}: {
  readonly disabled: boolean;
  readonly label: string;
  readonly onPress: () => void;
}) {
  const { fonts, layout } = useTheme();
  return (
    <TouchableOpacity
      accessibilityLabel={'Trang ' + label.toLowerCase()}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        layout.itemsCenter,
        layout.justifyCenter,
        { minHeight: 44, minWidth: 60 },
      ]}
    >
      <Text
        style={[
          fonts.weight_700,
          disabled ? fonts.tabInactive : fonts.primary,
          { fontSize: 15 },
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}
