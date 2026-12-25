import type { PlayerSummary } from './GameUI';
import type { LeaderboardEntry } from '@/services/leaderboard';

import { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { useTheme } from '@/theme';

import { PkRecordLegend } from '@/components/atoms/PkRecordText';
import { SpiritStoneIcon } from '@/components/atoms/SpiritStoneIcon';
import { StudyIcon } from '@/components/atoms/StudyIcon';
import { LeaderboardRow } from '@/components/molecules/LeaderboardRow';

import {
  usePkLeaderboard,
  useSpiritStoneLeaderboard,
} from '@/services/leaderboard';
import { usePkStanding } from '@/services/leaderboard/usePkStanding';

import { GameNotice, GameScreen, GameTitle, PlayerCard } from './GameUI';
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
  const { backgrounds, colors, fonts, layout } = useTheme();
  const [tab, setTab] = useState<RankingTab>('stones');
  const [expanded, setExpanded] = useState({ pk: 0, stones: 0 });
  const extraCount = expanded[tab];
  const showStones = tab === 'stones';
  const stones = useSpiritStoneLeaderboard(userId, active && showStones);
  const pk = usePkLeaderboard(userId, active && !showStones);
  const standing = usePkStanding(
    userId,
    pk.data?.pages,
    active && !showStones && pk.online,
  );
  const stoneEntries = stones.data?.leaderboard ?? [];
  let entries: LeaderboardEntry[] = stoneEntries;
  if (!showStones) {
    // The public PK response omits photos. Match public player IDs, never positions.
    const photos = new Map(stoneEntries.map(({ id, photo }) => [id, photo]));
    if (userId && player.photoUrl)
      photos.set(userId, { path: player.photoUrl });
    const players = new Map<number, LeaderboardEntry>();
    for (const page of pk.data?.pages ?? []) {
      for (const entry of page.leaderboard) {
        players.set(entry.id, {
          ...entry,
          photo: entry.photo ?? photos.get(entry.id),
        });
      }
    }
    entries = [...players.values()];
  }
  const viewer = showStones
    ? {
        ...player,
        rank: stones.data?.myRank,
        spiritStones: stones.data?.myTotalSpiritStones,
      }
    : standing.record && userId
      ? {
          ...player,
          name: standing.entry?.fullName ?? player.name,
          pkRecord: standing.record,
          rank: standing.entry?.rank,
        }
      : undefined;
  const query = showStones ? stones : pk;
  const message =
    showStones && stones.isLoading ? 'Đang tải bảng xếp hạng…' : query.message;
  const canRetry = query.isError && (showStones || pk.canRetry);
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
  const total =
    !showStones && pk.hasNextPage
      ? (pk.data?.pages.at(-1)?.total ?? entries.length)
      : entries.length;
  const nextCount = Math.min(batchSize, total - previewSize - extraCount);
  const loadingMore = !showStones && pk.isFetchingNextPage;
  const needsPage =
    !showStones && previewSize + extraCount + nextCount > entries.length;
  const moreDisabled = needsPage && (pk.isFetching || !pk.online);
  const showMore = async () => {
    if (needsPage) {
      const result = await pk.fetchNextPage({ cancelRefetch: false });
      if (result.isError) return;
    }
    setExpanded((previous) =>
      previous[tab] === extraCount
        ? { ...previous, [tab]: extraCount + nextCount }
        : previous,
    );
  };
  const buttonStyle = [
    layout.flex_1,
    layout.itemsCenter,
    layout.justifyCenter,
    { borderRadius: 12, minHeight: 44, paddingHorizontal: 6 },
  ];
  const playerCard = viewer ? <PlayerCard player={viewer} /> : undefined;
  const showLegend =
    !showStones && (entries.length > 0 || !!standing.record?.totalMatches);
  return (
    <GameScreen
      footer={
        showLegend ? (
          <View style={{ gap: 8 }}>
            <PkRecordLegend />
            {playerCard}
          </View>
        ) : (
          playerCard
        )
      }
      header={header}
      scrollKey={tab}
    >
      <View style={{ gap: 10, paddingHorizontal: 10 }}>
        <View
          style={[
            layout.row,
            layout.itemsCenter,
            backgrounds.blueTint,
            { borderRadius: 12, gap: 8, padding: 10 },
          ]}
        >
          {showStones ? (
            <SpiritStoneIcon size={28} />
          ) : (
            <StudyIcon color={colors.rankGold} name="trophy" size={28} />
          )}
          <Text
            style={[
              layout.flex_1,
              fonts.inkNavy,
              { fontSize: 13, lineHeight: 18 },
            ]}
          >
            {showStones
              ? 'Xếp hạng theo tổng Linh Thạch đã nhận, kể cả phần đã tiêu.'
              : 'Ưu tiên thắng nhiều, thua ít, hòa nhiều. Cùng thành tích thì đồng hạng.'}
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
                isViewer={entry.id === userId}
                item={entry}
                key={entry.id}
              />
            ))}
          </View>
        ) : undefined}
        {entries.length === 0 ? (
          <GameNotice
            message={message}
            retry={
              canRetry
                ? () => {
                    void query.refetch();
                  }
                : undefined
            }
          />
        ) : undefined}
        {total > previewSize ? (
          <View style={[layout.row, { gap: 8 }]}>
            {extraCount > 0 ? (
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => {
                  setExpanded((previous) => ({ ...previous, [tab]: 0 }));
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
                disabled={moreDisabled}
                onPress={() => {
                  void showMore();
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
                  {loadingMore ? 'Đang tải…' : `Xem thêm ${nextCount} người`}
                </Text>
              </TouchableOpacity>
            ) : undefined}
          </View>
        ) : undefined}
        {!showStones && pk.isFetchNextPageError && needsPage ? (
          <Text style={[fonts.inkMuted, fonts.alignCenter, fonts.size_12]}>
            {pk.message}
          </Text>
        ) : undefined}
        {showStones &&
        stones.data &&
        nextCount <= 0 &&
        stones.data.summary.totalStudents > entries.length ? (
          <Text style={[fonts.inkMuted, fonts.alignCenter, fonts.size_12]}>
            Đang hiển thị {entries.length} học viên dẫn đầu trong số{' '}
            {stones.data.summary.totalStudents.toLocaleString('vi-VN')} học
            viên.
          </Text>
        ) : undefined}
      </View>
    </GameScreen>
  );
}
