import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { useTheme } from '@/theme';

import { StudyIcon } from '@/components/atoms/StudyIcon';

import {
  dashboardFreshMs,
  useCheckIn,
  type useDashboardStats,
} from '@/services/analytics';
import {
  recentStudyStreak,
  studyDateKey,
  studyWeekSeconds,
  todayStudySeconds,
  weekDayIndex,
  weekDays,
} from '@/services/analytics/studyTime';
import { AppAlert } from '@/services/feedback/appAlert';
import { useStreakLeaderboard } from '@/services/leaderboard';
import { getLastCheckInDate } from '@/services/storage';

const unauthorized = 401;
const dayCheckInterval = 30_000;
const daySize = 24;
const connectorGap = 3;
const connectorHeight = 3;
const getCheckInError = async (error: unknown): Promise<string> => {
  const response = (error as { response?: Response } | null)?.response;
  if (response?.status === unauthorized) {
    return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
  }
  if (response) {
    try {
      const data = (await response.clone().json()) as {
        errors?: { durationInSeconds?: unknown; module?: unknown };
        message?: unknown;
      };
      if (data.errors?.durationInSeconds || data.errors?.module) {
        return 'Dữ liệu điểm danh chưa hợp lệ. Vui lòng cập nhật ứng dụng và thử lại.';
      }
      if (typeof data.message === 'string' && data.message) return data.message;
      if (Array.isArray(data.message)) {
        const messages = (data.message as unknown[]).filter(
          (value: unknown) => typeof value === 'string',
        );
        if (messages.length > 0) return messages.join('\n');
      }
    } catch {
      // A non-JSON error response still needs a readable message.
    }
  }
  if (error instanceof Error && error.message.startsWith('Phiên đăng nhập'))
    return error.message;
  return 'Không thể điểm danh. Vui lòng kiểm tra kết nối và thử lại.';
};

type StreakCardProps = {
  readonly dashboard: Pick<
    ReturnType<typeof useDashboardStats>,
    'data' | 'dataUpdatedAt' | 'refetch'
  >;
  readonly onRecord: () => void;
  readonly rewardStreak?: number;
  readonly userId: number | undefined;
};

export function StreakCard({
  dashboard,
  onRecord,
  rewardStreak = undefined,
  userId,
}: StreakCardProps) {
  const { backgrounds, colors, components, fonts, layout } = useTheme();
  const {
    data: leaderboardData,
    dataUpdatedAt: streakUpdatedAt,
    isLoading: loadingStreak,
    refetch: refetchStreak,
  } = useStreakLeaderboard();
  const {
    data: dashboardData,
    dataUpdatedAt: dashboardUpdatedAt,
    refetch: refetchDashboard,
  } = dashboard;
  const busy = useRef(false);
  const [localDate, setLocalDate] = useState(() => studyDateKey());
  const snapshotIsCurrent =
    studyDateKey(new Date(dashboardUpdatedAt)) === localDate;
  const todayKey =
    snapshotIsCurrent && dashboardData?.studyDate
      ? dashboardData.studyDate
      : localDate;
  const checkInMutation = useCheckIn();

  useFocusEffect(
    useCallback(() => {
      let date = studyDateKey();
      const refresh = () => {
        date = studyDateKey();
        setLocalDate(date);
        if (
          streakUpdatedAt &&
          studyDateKey(new Date(streakUpdatedAt)) !== date
        ) {
          void refetchStreak({ cancelRefetch: false });
        }
        if (
          Date.now() - dashboardUpdatedAt >= dashboardFreshMs ||
          studyDateKey(new Date(dashboardUpdatedAt)) !== date
        ) {
          void refetchDashboard({ cancelRefetch: false });
        }
      };
      refresh();
      const timer = setInterval(() => {
        if (AppState.currentState === 'active' && studyDateKey() !== date)
          refresh();
      }, dayCheckInterval);
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') refresh();
      });
      return () => {
        clearInterval(timer);
        subscription.remove();
      };
    }, [dashboardUpdatedAt, refetchDashboard, refetchStreak, streakUpdatedAt]),
  );

  // Reward milestones have a separate counter. A reported study streak of
  // zero is also authoritative, for example after a missed day.
  const currentUserItem = leaderboardData?.leaderboard?.find(
    (item) => item.id === userId,
  );
  const reportedStreak =
    currentUserItem?.currentStreak ??
    leaderboardData?.rankings?.find((item) => item.userId === userId)
      ?.currentStreak;
  const recentSeconds = studyWeekSeconds(dashboardData);
  const waiting = loadingStreak || userId === undefined;
  const recentStreak =
    snapshotIsCurrent && todayKey === localDate
      ? recentStudyStreak(recentSeconds)
      : undefined;
  const fallbackStreak =
    rewardStreak !== undefined && rewardStreak > 0
      ? rewardStreak
      : recentStreak;
  const currentStreak =
    reportedStreak ?? (waiting ? undefined : fallbackStreak);
  const longestStreak = Math.max(
    currentUserItem?.longestStreak ?? 0,
    dashboardData?.longestStreak ?? 0,
    currentStreak ?? 0,
  );

  // Learning maintains the streak; only the server check-in flag confirms the bonus.
  const hasCurrentCheckInStatus =
    snapshotIsCurrent && typeof dashboardData?.checkedInToday === 'boolean';
  const isCheckedInToday = hasCurrentCheckInStatus
    ? dashboardData.checkedInToday
    : !!userId && getLastCheckInDate(userId) === localDate;
  // The calendar shows recorded activity. Only the server can validate a streak day.
  const isTodayStudied =
    snapshotIsCurrent && todayStudySeconds(dashboardData) > 0;
  const currentWeekDayIndex = weekDayIndex(todayKey);
  const computedDays = weekDays.map((label, index) => {
    const daysAgo = currentWeekDayIndex - index;
    const active =
      daysAgo === 0
        ? isTodayStudied
        : daysAgo > 0 &&
          (recentSeconds[weekDays.length - 1 - daysAgo] ?? 0) > 0;
    return { active, label };
  });

  const handleCheckIn = () => {
    if (busy.current || checkInMutation.isPending) return;
    // The server decides eligibility, including a new day while this screen was cached.
    busy.current = true;
    checkInMutation.mutate(undefined, {
      onError: (error: unknown) => {
        void getCheckInError(error).then((message) => {
          AppAlert.error('Lỗi', message);
        });
      },
      onSettled: () => {
        busy.current = false;
      },
      onSuccess: (response) => {
        AppAlert.success(
          response.alreadyCheckedIn
            ? 'Đã điểm danh'
            : 'Điểm danh thành công! 🎉',
          response.alreadyCheckedIn
            ? 'Hôm nay đã được ghi nhận. Hãy quay lại vào ngày mai nhé.'
            : response.spiritStonesAwarded
              ? `Bạn nhận +${response.spiritStonesAwarded} Linh Thạch. Điểm danh không được tính là một ngày học.`
              : 'Đã ghi nhận điểm danh hôm nay.',
        );
      },
    });
  };

  const actionInk = isCheckedInToday ? colors.success : colors.primaryAction;

  return (
    <View style={[components.sectionPanel, { padding: 9 }]}>
      <View
        pointerEvents="none"
        style={[
          layout.absolute,
          layout.right0,
          {
            borderTopRightRadius: 16,
            height: 74,
            overflow: 'hidden',
            top: 0,
            width: '36%',
          },
        ]}
      >
        <Svg
          height="100%"
          preserveAspectRatio="none"
          viewBox="0 0 140 72"
          width="100%"
        >
          <Defs>
            <LinearGradient id="heat" x1="0%" x2="100%" y1="100%" y2="0%">
              <Stop offset="0" stopColor={colors.orange} stopOpacity={0} />
              <Stop offset="1" stopColor={colors.orange} stopOpacity={0.46} />
            </LinearGradient>
            <LinearGradient id="warmGlow" x1="0%" x2="0%" y1="0%" y2="100%">
              <Stop offset="0" stopColor={colors.orange} stopOpacity={0.18} />
              <Stop offset="1" stopColor={colors.orange} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path d="M0 61C70 63 80 11 140 10V72H0Z" fill="url(#warmGlow)" />
          <Path
            d="M0 61C70 63 80 11 140 10V28C82 28 68 71 0 61Z"
            fill="url(#heat)"
          />
        </Svg>
      </View>
      <View style={[layout.row, { gap: 12, paddingHorizontal: 3 }]}>
        <View
          style={[
            layout.itemsCenter,
            layout.justifyCenter,
            backgrounds.orangeLight,
            { borderRadius: 13, height: 42, width: 44 },
          ]}
        >
          <Svg height={30} viewBox="0 0 32 36" width={27}>
            <Defs>
              <LinearGradient id="flame" x1="0%" x2="0%" y1="0%" y2="100%">
                <Stop offset="0" stopColor={colors.streakRed} />
                <Stop offset="0.55" stopColor={colors.orange} />
                <Stop offset="1" stopColor={colors.amber} />
              </LinearGradient>
            </Defs>
            <Path
              d="M16 35C2 35-1 21 8 12Q7 17 10 18C9 12 20 9 15 0Q27 7 24 19Q27 18 27 14C35 28 25 35 16 35Z"
              fill="url(#flame)"
            />
            <Path
              d="M16 35C7 33 9 25 13 22Q12 26 15 27Q19 23 18 17C25 23 24 33 16 35Z"
              fill={colors.amberLight}
            />
          </Svg>
        </View>
        <View style={[layout.flex_1, { paddingTop: 6 }]}>
          <Text accessibilityRole="header" style={components.sectionTitle}>
            Streak của bạn
          </Text>
          <Text
            style={[
              fonts.inkNavy,
              fonts.weight_800,
              {
                fontSize: 21,
                letterSpacing: -0.4,
                lineHeight: 26,
                marginTop: 8,
              },
            ]}
          >
            {currentStreak === undefined
              ? waiting
                ? 'Đang cập nhật…'
                : 'Chưa có dữ liệu'
              : `${currentStreak} ngày liên tiếp`}
          </Text>
          <Text
            style={[
              fonts.weight_700,
              fonts.streakRed,
              { fontSize: 17, lineHeight: 22 },
            ]}
          >
            {currentStreak === undefined
              ? undefined
              : currentStreak > 0
                ? 'Giữ vững chuỗi học nhé!'
                : 'Bắt đầu chuỗi học ngay!'}
          </Text>
        </View>
      </View>

      <View style={[layout.row, { marginBottom: 14, marginTop: 10 }]}>
        {computedDays.map(({ active, label }, index) => (
          <View
            accessibilityLabel={`${label}, ${active ? 'đã học' : 'chưa ghi nhận'}`}
            accessible
            key={label}
            style={[layout.itemsCenter, layout.flex_1, { gap: 6 }]}
          >
            <Text style={[fonts.inkMuted, fonts.weight_700, { fontSize: 13 }]}>
              {label}
            </Text>
            {index > 0 && (
              <View
                pointerEvents="none"
                style={[
                  layout.absolute,
                  {
                    bottom: (daySize - connectorHeight) / 2,
                    paddingHorizontal: daySize / 2 + connectorGap,
                    right: '50%',
                    width: '100%',
                  },
                ]}
              >
                <View
                  style={{
                    backgroundColor:
                      active && computedDays[index - 1].active
                        ? colors.orangeSoft
                        : colors.primaryLight,
                    borderRadius: connectorHeight / 2,
                    height: connectorHeight,
                  }}
                />
              </View>
            )}
            <View
              style={[
                layout.justifyCenter,
                layout.itemsCenter,
                active ? backgrounds.orange : backgrounds.primaryLight,
                {
                  borderColor: colors.white,
                  borderRadius: daySize / 2,
                  borderWidth: 1,
                  height: daySize,
                  width: daySize,
                },
              ]}
            >
              {active ? (
                <StudyIcon color={colors.white} name="check" size={19} />
              ) : undefined}
            </View>
          </View>
        ))}
      </View>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityState={{
          busy: checkInMutation.isPending,
          disabled: checkInMutation.isPending || isCheckedInToday,
        }}
        activeOpacity={0.8}
        disabled={checkInMutation.isPending || isCheckedInToday}
        onPress={handleCheckIn}
        style={[
          layout.row,
          layout.itemsCenter,
          isCheckedInToday ? backgrounds.greenTint : backgrounds.blueTint,
          {
            borderColor: isCheckedInToday
              ? colors.greenBorder
              : colors.blueBorder,
            borderRadius: 11,
            borderWidth: 1,
            gap: 16,
            minHeight: 40,
            paddingHorizontal: 14,
          },
        ]}
      >
        <StudyIcon color={actionInk} name="calendar" size={21} />
        <Text
          style={[
            layout.flex_1,
            fonts.weight_700,
            { color: actionInk, fontSize: 15 },
          ]}
        >
          {isCheckedInToday ? 'Đã điểm danh hôm nay' : 'Điểm danh hôm nay'}
        </Text>
        {checkInMutation.isPending ? (
          <ActivityIndicator color={actionInk} size="small" />
        ) : isCheckedInToday ? (
          <StudyIcon color={actionInk} name="check" size={20} />
        ) : undefined}
      </TouchableOpacity>
      <TouchableOpacity
        accessibilityRole="button"
        hitSlop={4}
        onPress={onRecord}
        style={[
          layout.row,
          layout.itemsCenter,
          backgrounds.primaryLight,
          {
            borderRadius: 10,
            gap: 16,
            marginTop: 7,
            minHeight: 36,
            paddingHorizontal: 14,
          },
        ]}
      >
        <StudyIcon color={colors.amber} name="trophy" size={21} />
        <Text
          style={[
            fonts.inkMuted,
            fonts.weight_600,
            layout.flex_1,
            { fontSize: 14 },
          ]}
        >
          Kỷ lục: {longestStreak} ngày
        </Text>
      </TouchableOpacity>
    </View>
  );
}
export default StreakCard;
