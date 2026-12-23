import type { PlayerSummary } from './GameUI';

import { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { useTheme } from '@/theme';

import { SpiritStoneIcon } from '@/components/atoms/SpiritStoneIcon';
import { LeaderboardRow } from '@/components/molecules/LeaderboardRow';

import { useSpiritStoneLeaderboard } from '@/services/leaderboard';

import { GameNotice, GameScreen, GameTitle, PlayerCard } from './GameUI';
import { PkLeaderboardView } from './PkLeaderboardView';
import { Podium } from './Podium';

const previewSize = 7;
const batchSize = 10;
const tabs = [
  { id: 'stones', label: 'Linh Thạch' },
  { id: 'pk', label: 'Thành tích PK' },
] as const;

type Props = {
  readonly active: boolean;
  readonly onBack: () => void;
  readonly player: PlayerSummary;
  readonly userId: number | undefined;
};
type RankingTab = (typeof tabs)[number]['id'];

export function LeaderboardView({ active, onBack, player, userId }: Props) {
  const { backgrounds, fonts, layout } = useTheme();
  const [tab, setTab] = useState<RankingTab>('stones');
  const [extraCount, setExtraCount] = useState(0);
  const [pkPage, setPkPage] = useState(1);
  const showStones = tab === 'stones';
  const stones = useSpiritStoneLeaderboard(userId, active && showStones);
  const header = (
    <>
      <GameTitle onBack={onBack} title="Bảng xếp hạng" />
      <View
        accessibilityRole="tablist"
        style={[
          backgrounds.blueTint,
          layout.row,
          {
            borderRadius: 16,
            gap: 4,
            marginBottom: 12,
            marginHorizontal: 14,
            padding: 4,
          },
        ]}
      >
        {tabs.map(({ id, label }) => {
          const selected = id === tab;
          return (
            <TouchableOpacity
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              key={id}
              onPress={() => {
                setTab(id);
              }}
              style={[
                layout.flex_1,
                layout.itemsCenter,
                layout.justifyCenter,
                {
                  borderRadius: 12,
                  minHeight: 44,
                  paddingHorizontal: 6,
                  paddingVertical: 5,
                },
                selected && backgrounds.primaryAction,
              ]}
            >
              <Text
                style={[
                  fonts.alignCenter,
                  fonts.weight_700,
                  selected ? fonts.white : fonts.inkNavy,
                ]}
              >
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </>
  );

  return (
    <GameScreen
      footer={
        showStones ? (
          <PlayerCard
            player={{
              ...player,
              rank: stones.data?.myRank,
              spiritStones: stones.data?.myTotalSpiritStones,
            }}
          />
        ) : undefined
      }
      header={header}
      scrollKey={tab}
    >
      {showStones ? (
        <SpiritStoneList
          extraCount={extraCount}
          onExtraCount={setExtraCount}
          query={stones}
        />
      ) : (
        <PkLeaderboardView
          active={active}
          onPage={setPkPage}
          page={pkPage}
          userId={userId}
        />
      )}
    </GameScreen>
  );
}

function SpiritStoneList({
  extraCount,
  onExtraCount,
  query,
}: {
  readonly extraCount: number;
  readonly onExtraCount: (value: number) => void;
  readonly query: ReturnType<typeof useSpiritStoneLeaderboard>;
}) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  const { data, isError, isLoading, message, refetch } = query;
  const entries = data?.leaderboard ?? [];
  const first = entries.find((item) => item.rank === 1);
  const second = entries.find((item) => item.rank === 2);
  const third = entries.find((item) => item.rank === 3);
  const podium =
    first && second && third ? (
      <Podium first={first} second={second} third={third} />
    ) : undefined;
  const remaining = podium
    ? entries.filter(
        (item) => item !== first && item !== second && item !== third,
      )
    : entries;
  const rowLimit = previewSize + extraCount - (podium ? 3 : 0);
  const visible = remaining.slice(0, rowLimit);
  const nextCount = Math.min(batchSize, remaining.length - visible.length);
  const buttonStyle = [
    layout.flex_1,
    layout.itemsCenter,
    layout.justifyCenter,
    { borderRadius: 12, minHeight: 44, paddingHorizontal: 6 },
  ];
  return (
    <View style={{ gap: 10, paddingHorizontal: 10 }}>
      <View
        style={[
          layout.row,
          layout.itemsCenter,
          backgrounds.blueTint,
          { borderRadius: 12, gap: 8, padding: 10 },
        ]}
      >
        <SpiritStoneIcon size={28} />
        <Text
          style={[
            layout.flex_1,
            fonts.inkNavy,
            { fontSize: 13, lineHeight: 18 },
          ]}
        >
          Xếp hạng theo tổng Linh Thạch đã nhận, kể cả phần đã tiêu.
        </Text>
      </View>
      {podium}
      {remaining.length > 0 ? (
        <View
          style={{
            borderColor: colors.panelBorder,
            borderRadius: 15,
            borderWidth: 1,
            paddingHorizontal: 12,
            paddingVertical: 3,
          }}
        >
          {visible.map((entry, index) => (
            <LeaderboardRow
              first={index === 0}
              isViewer={entry.rank === data?.myRank}
              item={entry}
              key={entry.id}
            />
          ))}
        </View>
      ) : undefined}
      {entries.length === 0 ? (
        <GameNotice
          message={isLoading ? 'Đang tải bảng xếp hạng…' : message}
          retry={
            isError
              ? () => {
                  void refetch();
                }
              : undefined
          }
        />
      ) : undefined}
      {entries.length > previewSize ? (
        <View style={[layout.row, { gap: 8 }]}>
          {extraCount > 0 ? (
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => {
                onExtraCount(0);
              }}
              style={[buttonStyle, backgrounds.primaryLight]}
            >
              <Text
                style={[fonts.inkMuted, fonts.weight_700, { fontSize: 14 }]}
              >
                Thu gọn
              </Text>
            </TouchableOpacity>
          ) : undefined}
          {nextCount > 0 ? (
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => {
                onExtraCount(extraCount + nextCount);
              }}
              style={[buttonStyle, backgrounds.blueTint]}
            >
              <Text
                style={[
                  fonts.primaryAction,
                  fonts.weight_700,
                  fonts.alignCenter,
                  { fontSize: 14 },
                ]}
              >
                Xem thêm {nextCount} người
              </Text>
            </TouchableOpacity>
          ) : undefined}
        </View>
      ) : undefined}
      {data &&
      nextCount === 0 &&
      data.summary.totalStudents > entries.length ? (
        <Text style={[fonts.inkMuted, fonts.alignCenter, fonts.size_12]}>
          Đang hiển thị {entries.length} học viên dẫn đầu trong số{' '}
          {data.summary.totalStudents.toLocaleString('vi-VN')} học viên.
        </Text>
      ) : undefined}
    </View>
  );
}
