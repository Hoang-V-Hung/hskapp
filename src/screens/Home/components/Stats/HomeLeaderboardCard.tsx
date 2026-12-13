import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';

import { useProfilePreference } from '@/hooks/useProfilePreference';
import { useTheme } from '@/theme';

import { UserAvatar } from '@/components/atoms';

import { useProfile } from '@/services/auth';
import {
  getTotalExperience,
  useExperienceLeaderboard,
} from '@/services/leaderboard';

import { HomeSection } from '../HomeSection';

type HomeLeaderboardCardProps = {
  readonly onSeeAll: () => void;
};

const visibleRanks = 3;

export function HomeLeaderboardCard({ onSeeAll }: HomeLeaderboardCardProps) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  const { data: profile } = useProfile();
  const { data, isError, isLoading, refetch } = useExperienceLeaderboard();
  const [anonymous] = useProfilePreference(profile?.id, 'anonymousActivity');
  const entries = data?.leaderboard ?? [];
  const top = entries.slice(0, visibleRanks);
  const current = entries.find((row) => row.id === profile?.id);
  const rank = current?.rank ?? data?.myRank;
  const partial = data && !data.hasAuthoritativeRanks && !data.isComplete;
  const rankColors = [colors.amber, colors.violet, colors.rankBronze];
  const showOwnRank =
    profile &&
    top.length > 0 &&
    !top.some((row) => row.id === profile.id) &&
    rank != undefined;
  return (
    <HomeSection
      actionLabel="Xem tất cả bảng xếp hạng"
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
        <View
          key={entry.id}
          style={[
            layout.row,
            layout.itemsCenter,
            { gap: 12, paddingHorizontal: 3 },
          ]}
        >
          <View
            style={[
              layout.itemsCenter,
              layout.justifyCenter,
              {
                backgroundColor:
                  entry.rank == undefined
                    ? colors.tabInactive
                    : rankColors[index],
                borderRadius: 13,
                height: 25,
                minWidth: 25,
              },
            ]}
          >
            <Text
              style={[
                entry.rank == undefined || index === 1
                  ? fonts.white
                  : fonts.inkNavy,
                fonts.weight_800,
                { fontSize: 13 },
              ]}
            >
              {entry.rank ?? '—'}
            </Text>
          </View>
          <View
            style={[
              layout.row,
              layout.itemsCenter,
              layout.flex_1,
              {
                borderColor: colors.panelBorder,
                borderTopWidth: index === 0 ? 0 : 1,
                gap: 12,
                minHeight: 46,
              },
            ]}
          >
            <UserAvatar
              photoUrl={
                anonymous && entry.id === profile?.id
                  ? undefined
                  : entry.photo?.path
              }
              size={34}
            />
            <View style={layout.flex_1}>
              <Text
                numberOfLines={1}
                style={[fonts.ink, fonts.weight_700, { fontSize: 15 }]}
              >
                {anonymous && entry.id === profile?.id
                  ? 'Ẩn danh'
                  : ([entry.fullName, entry.email].find(Boolean) ??
                    `Học viên #${entry.id}`)}
              </Text>
              <Text style={[fonts.inkMuted, { fontSize: 12 }]}>
                HSK {entry.currentHskLevel ?? '—'}
              </Text>
            </View>
            <Text style={[fonts.inkMuted, fonts.weight_700, { fontSize: 15 }]}>
              {entry.totalExp.toLocaleString('vi-VN')} EXP
            </Text>
          </View>
        </View>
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
    </HomeSection>
  );
}
export default HomeLeaderboardCard;
