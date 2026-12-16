import type { User } from '@/services/auth/types';

import { useIsFocused } from '@react-navigation/native';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';

import { useProfilePreference } from '@/hooks/useProfilePreference';
import { useTheme } from '@/theme';

import { LeaderboardRow } from '@/components/molecules/LeaderboardRow';
import SectionCard from '@/components/molecules/SectionCard';

import { formatLT } from '@/services/companions';
import { useSpiritStoneLeaderboard } from '@/services/leaderboard';

type HomeLeaderboardCardProps = {
  readonly onSeeAll: () => void;
  readonly profile: undefined | User;
};

const visibleRanks = 3;

export function HomeLeaderboardCard({
  onSeeAll,
  profile,
}: HomeLeaderboardCardProps) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  const focused = useIsFocused();
  const { data, isError, isLoading, message, refetch } =
    useSpiritStoneLeaderboard(profile?.id, focused);
  const [anonymous] = useProfilePreference(profile?.id, 'anonymousActivity');
  const anonymousUserId = anonymous ? profile?.id : undefined;
  const top = data?.leaderboard.slice(0, visibleRanks) ?? [];
  const rank = data?.myRank;
  const earned = data?.myTotalSpiritStones;
  const outsideTop = profile && !top.some((row) => row.id === profile.id);
  return (
    <SectionCard
      actionLabel="Xem tất cả bảng xếp hạng"
      dense
      icon="trophy"
      onPress={onSeeAll}
      title="Xếp hạng Linh Thạch"
    >
      {isLoading ? (
        <ActivityIndicator
          color={colors.primary}
          style={{ marginVertical: 20 }}
        />
      ) : undefined}
      {!isLoading && top.length === 0 && (
        <TouchableOpacity
          accessibilityRole={isError ? 'button' : 'text'}
          disabled={!isError}
          onPress={() => {
            void refetch();
          }}
          style={{ paddingVertical: 14 }}
        >
          <Text style={[fonts.inkMuted, fonts.alignCenter]}>
            {isError ? message + ' Chạm để thử lại.' : message}
          </Text>
        </TouchableOpacity>
      )}
      {top.map((entry, index) => (
        <LeaderboardRow
          anonymous={entry.id === anonymousUserId}
          first={index === 0}
          isViewer={entry.id === profile?.id}
          item={entry}
          key={entry.id}
          podiumIndex={index}
        />
      ))}
      {outsideTop && earned != undefined ? (
        <View
          style={[
            layout.row,
            layout.itemsCenter,
            layout.justifyBetween,
            backgrounds.primaryLight,
            { borderRadius: 10, marginTop: 6, padding: 10 },
          ]}
        >
          <Text style={[fonts.primaryAction, fonts.weight_700]}>
            {rank == undefined
              ? 'Chưa xếp hạng'
              : 'Hạng của bạn · ' + String(rank)}
          </Text>
          <Text style={[fonts.primaryAction, fonts.weight_700]}>
            {formatLT(earned)}
          </Text>
        </View>
      ) : undefined}
    </SectionCard>
  );
}
export default HomeLeaderboardCard;
