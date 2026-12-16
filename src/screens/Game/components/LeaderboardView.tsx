import type { PlayerSummary } from './GameUI';
import type { useSpiritStoneLeaderboard } from '@/services/leaderboard';

import { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/theme';

import { SpiritStoneIcon } from '@/components/atoms/SpiritStoneIcon';
import { LeaderboardRow } from '@/components/molecules/LeaderboardRow';

import { GameArt } from './GameArt';
import { BackAction, GameNotice, GameScreen, PlayerCard } from './GameUI';
import { Podium } from './Podium';

const previewSize = 7;
const batchSize = 10;

type Props = {
  readonly onBack: () => void;
  readonly player: PlayerSummary;
  readonly query: ReturnType<typeof useSpiritStoneLeaderboard>;
};

export function LeaderboardView({ onBack, player, query }: Props) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  const [extraCount, setExtraCount] = useState(0);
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
    <GameScreen footer={<PlayerCard player={player} />}>
      <View
        style={[
          layout.row,
          { paddingLeft: 3, paddingRight: 16, paddingVertical: 12 },
        ]}
      >
        <BackAction onPress={onBack} />
        <View style={[layout.flex_1, layout.justifyCenter, { paddingLeft: 3 }]}>
          <Text
            accessibilityRole="header"
            adjustsFontSizeToFit
            numberOfLines={2}
            style={[
              fonts.inkNavy,
              fonts.weight_900,
              { fontSize: 26, letterSpacing: -0.65, lineHeight: 30 },
            ]}
          >
            {'Bảng xếp hạng\nLinh Thạch'}
          </Text>
          <Svg height={16} viewBox="0 0 126 16" width={126}>
            <Path
              d="M3 13Q42 0 111 9Q60 5 20 15L29 10Z"
              fill={colors.studySky}
            />
          </Svg>
        </View>
        <View style={{ alignSelf: 'center', maxWidth: 110, width: '27%' }}>
          <GameArt name="medal" />
        </View>
      </View>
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
                  setExtraCount(0);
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
                  setExtraCount(extraCount + nextCount);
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
    </GameScreen>
  );
}
