import type { User } from '@/services/auth/types';

import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';

import { useProfilePreference } from '@/hooks/useProfilePreference';
import { useTheme } from '@/theme';

import { LeaderboardRow } from '@/components/molecules/LeaderboardRow';
import SectionCard from '@/components/molecules/SectionCard';

import {
  getTotalExperience,
  useExperienceLeaderboard,
} from '@/services/leaderboard';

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
  const { data, isError, isLoading, refetch } = useExperienceLeaderboard();
  const [anonymous] = useProfilePreference(profile?.id, 'anonymousActivity');
  const anonymousUserId = anonymous ? profile?.id : undefined;
  const entries = data?.leaderboard ?? [];
  const top = entries.slice(0, visibleRanks);
  const current = entries.find((row) => row.id === profile?.id);
  const rank = current?.rank ?? data?.myRank;
  const partial = data && !data.hasAuthoritativeRanks && !data.isComplete;
  const showOwnRank =
    profile &&
    top.length > 0 &&
    !top.some((row) => row.id === profile.id) &&
    rank != undefined;
  return (
    <SectionCard
      actionLabel="Xem tất cả bảng xếp hạng"
      dense
      icon="trophy"
      onPress={onSeeAll}
      title={partial ? 'EXP trong danh sách đã tải' : 'Bảng xếp hạng'}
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
            {isError
              ? 'Không thể tải bảng xếp hạng. Chạm để thử lại.'
              : 'Chưa có dữ liệu bảng xếp hạng'}
          </Text>
        </TouchableOpacity>
      )}
      {top.map((entry, index) => (
        <LeaderboardRow
          anonymous={entry.id === anonymousUserId}
          first={index === 0}
          item={entry}
          key={entry.id}
          podiumIndex={index}
        />
      ))}
      {showOwnRank ? (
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
            Hạng của bạn · {rank}
          </Text>
          <Text style={[fonts.primaryAction, fonts.weight_700]}>
            {Math.max(
              current?.totalExp ?? data?.myTotalExp ?? 0,
              getTotalExperience(profile),
            ).toLocaleString('vi-VN')}{' '}
            EXP
          </Text>
        </View>
      ) : undefined}
    </SectionCard>
  );
}
export default HomeLeaderboardCard;
