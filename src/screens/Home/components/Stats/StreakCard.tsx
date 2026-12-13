import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { useTheme } from '@/theme';

import { useCheckIn, useDashboardStats } from '@/services/analytics';
import { useProfile } from '@/services/auth';
import { AppAlert } from '@/services/feedback/appAlert';
import { useStreakLeaderboard } from '@/services/leaderboard';
import { getLastCheckInDate } from '@/services/storage';

import { HomeIcon } from '../HomeIcon';

const unauthorized = 401;
const dayCheckInterval = 30_000;
const daySize = 24;
const connectorGap = 3;
const connectorHeight = 3;
const secondsPerHour = 3600;
const studyDateFormatter = new Intl.DateTimeFormat('en-CA', {
  day: '2-digit',
  month: '2-digit',
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
});

const studyDateKey = (date = new Date()) => studyDateFormatter.format(date);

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
  readonly days?: { active: boolean; label: string }[];
  readonly onCheckIn?: () => void;
  readonly onRecord: () => void;
  readonly recordCount?: number | string;
  readonly streakCount?: number | string;
};

export function StreakCard({
  days: propertyDays = undefined,
  onCheckIn: propertyOnCheckIn = undefined,
  onRecord,
  recordCount: propertyRecordCount = undefined,
  streakCount: propertyStreakCount = undefined,
}: StreakCardProps) {
  const { backgrounds, colors, components, fonts, layout } = useTheme();
  const { data: profile } = useProfile();
  const { data: leaderboardData } = useStreakLeaderboard();
  const {
    data: dashboardData,
    dataUpdatedAt: dashboardUpdatedAt,
    refetch: refetchDashboard,
  } = useDashboardStats();
  const busy = useRef(false);
  const [localDate, setLocalDate] = useState(() => studyDateKey());
  const snapshotIsCurrent =
    studyDateKey(new Date(dashboardUpdatedAt)) === localDate;
  const todayKey =
    snapshotIsCurrent && dashboardData?.studyDate
      ? dashboardData.studyDate
      : localDate;
  const checkInMutation = useCheckIn();

  useEffect(() => {
    const timer = setInterval(() => {
      setLocalDate(studyDateKey());
    }, dayCheckInterval);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        setLocalDate(studyDateKey());
        void refetchDashboard();
      }
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [refetchDashboard]);

  useFocusEffect(
    useCallback(() => {
      if (localDate) void refetchDashboard();
    }, [localDate, refetchDashboard]),
  );

  // Tìm thông tin của user hiện tại từ leaderboard và dashboard
  const currentUserItem = leaderboardData?.leaderboard?.find(
    (item) => item.id === profile?.id,
  );

  const currentStreak =
    propertyStreakCount === undefined
      ? (currentUserItem?.currentStreak ?? 0)
      : Number(propertyStreakCount) || 0;

  const longestStreak =
    propertyRecordCount ??
    currentUserItem?.longestStreak ??
    dashboardData?.longestStreak ??
    0;

  // Learning maintains the streak; only the server check-in flag confirms the bonus.
  const hasCurrentCheckInStatus =
    snapshotIsCurrent && typeof dashboardData?.checkedInToday === 'boolean';
  const isCheckedInToday = hasCurrentCheckInStatus
    ? dashboardData.checkedInToday
    : !!profile?.id && getLastCheckInDate(profile.id) === localDate;
  const isTodayStudied =
    isCheckedInToday ||
    currentUserItem?.lastStudyDate === todayKey ||
    (snapshotIsCurrent &&
      (dashboardData?.timeTodaySeconds ??
        (dashboardData?.timeToday ?? 0) * secondsPerHour) > 0);

  // Tính toán 7 ngày trong tuần hiện tại (T2 -> CN)
  const currentDayOfWeek = new Date(`${todayKey}T00:00:00Z`).getUTCDay(); // 0: CN, 1: T2, ..., 6: T7
  const currentWeekDayIndex = currentDayOfWeek === 0 ? 6 : currentDayOfWeek - 1; // 0: T2, ..., 6: CN

  const weekDayLabels = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
  const computedDays =
    propertyDays ??
    weekDayLabels.map((label, index) => {
      let active = false;
      if (index === currentWeekDayIndex) {
        active = isTodayStudied;
      } else if (index < currentWeekDayIndex) {
        const daysAgo = currentWeekDayIndex - index;
        if (daysAgo < currentStreak + (isTodayStudied ? 0 : 1)) {
          active = true;
        }
        if (!active && dashboardData?.chart7Days) {
          const chartIndex = 6 - daysAgo;
          if (
            chartIndex >= 0 &&
            (dashboardData.chart7Days[chartIndex] ?? 0) > 0
          ) {
            active = true;
          }
        }
      }
      return { active, label };
    });

  const handleCheckIn = () => {
    if (propertyOnCheckIn) {
      propertyOnCheckIn();
      return;
    }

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
            : `Đã ghi nhận điểm danh hôm nay. Bạn nhận +${response.expAwarded.toLocaleString('vi-VN')} EXP.`,
        );
      },
    });
  };

  const actionInk = isCheckedInToday ? colors.success : colors.primaryAction;

  return (
    <View style={components.homePanel}>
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
          <Text accessibilityRole="header" style={components.homeTitle}>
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
            {currentStreak} ngày liên tiếp
          </Text>
          <Text
            style={[
              fonts.weight_700,
              fonts.streakRed,
              { fontSize: 17, lineHeight: 22 },
            ]}
          >
            {currentStreak > 0
              ? isTodayStudied
                ? 'Duy trì rất tốt!'
                : 'Giữ vững chuỗi học nhé!'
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
                <HomeIcon color={colors.white} name="check" size={19} />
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
        <HomeIcon color={actionInk} name="calendar" size={21} />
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
          <HomeIcon color={actionInk} name="check" size={20} />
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
        <HomeIcon color={colors.amber} name="trophy" size={21} />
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
