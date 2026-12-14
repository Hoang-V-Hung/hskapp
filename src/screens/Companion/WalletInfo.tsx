import type { Controls } from './useGarden';

import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';

import { useTheme } from '@/theme';
import gems from '@/theme/assets/images/companions/gems.png';
import lagoon from '@/theme/assets/images/companions/lagoon.webp';

import { StudyIcon } from '@/components/atoms/StudyIcon';

import {
  type DashboardStatsResponse,
  useDashboardStats,
} from '@/services/analytics';
import {
  formatStudySeconds,
  studyDateKey,
} from '@/services/analytics/studyTime';
import { formatLT } from '@/services/companions';

import { Detail, Gem, Label, Panel, ui } from './Controls';
import { FoodArt } from './Shop';

const compactWidth = 350;
const wideAmountLength = 9;
const compactTitle = 24;
const largeTitle = 36;

export function WalletInfo({ catalog, garden }: Controls) {
  const { colors } = useTheme();
  const { fontScale, width } = useWindowDimensions();
  const { data } = useDashboardStats();
  const stats =
    data?.studyDate === studyDateKey(new Date(garden.serverNow))
      ? data
      : undefined;
  const food = catalog.foods.find((item) => item.code === catalog.dailyFood);
  const rewards = [
    {
      detail:
        'Điểm danh ở Trang chủ để nhận Linh Thạch. Điểm danh không duy trì chuỗi học.',
      icon: 'calendar',
      title: 'Điểm danh',
    },
    {
      detail: food
        ? 'Học đủ thời lượng đã đặt để nhận ' +
          food.name.toLocaleLowerCase('vi') +
          '.'
        : 'Học đủ thời lượng đã đặt để nhận thức ăn.',
      icon: 'book',
      title: 'Đạt mục tiêu học ngày',
    },
    {
      detail:
        'Cả hai người chơi cần trả lời đủ lượt và hoàn thành trận đấu để được xét thưởng.',
      icon: 'game',
      title: 'Đấu PK',
    },
    {
      detail:
        'Hoàn thành bài thi đủ điều kiện. Mỗi nhóm đề chỉ được thưởng một lần.',
      icon: 'mockExam',
      title: 'Thi thử',
    },
  ] as const;

  return (
    <>
      <View style={[styles.hero, { backgroundColor: colors.blueTint }]}>
        <Image
          accessible={false}
          resizeMode="cover"
          source={lagoon}
          style={[
            StyleSheet.absoluteFill,
            { height: undefined, opacity: 0.3, width: undefined },
          ]}
        />
        <Image
          accessible={false}
          fadeDuration={0}
          resizeMode="contain"
          source={gems}
          style={styles.crystals}
        />
        <View style={styles.copy}>
          <Label
            bold
            color={colors.primaryAction}
            size={
              width / fontScale < compactWidth ||
              formatLT(garden.balance).length > wideAmountLength
                ? compactTitle
                : largeTitle
            }
          >
            {formatLT(garden.balance)}
          </Label>
          <Label color={colors.inkNavy}>
            Dùng để mua trứng, thức ăn, trang phục và quay Gacha.
          </Label>
        </View>
      </View>
      <StudyDays stats={stats} streak={garden.streak} />
      <Label bold size={19}>
        Thưởng hằng ngày
      </Label>
      <View style={{ gap: 9 }}>
        {rewards.map((item) => (
          <Panel compact key={item.icon}>
            <Detail
              compact
              detail={item.detail}
              icon={item.icon}
              title={item.title}
            >
              <View
                style={[
                  ui.line,
                  styles.badge,
                  { backgroundColor: colors.blueTint },
                ]}
              >
                {item.icon === 'book' ? (
                  food && <FoodArt food={food} size={36} />
                ) : item.icon === 'calendar' && stats?.checkedInToday ? (
                  <>
                    <StudyIcon name="check" size={16} />
                    <Label bold center color={colors.primaryAction} size={12}>
                      Đã nhận
                    </Label>
                  </>
                ) : (
                  <>
                    <Gem size={20} />
                    <Label bold color={colors.primaryAction} size={13}>
                      LT
                    </Label>
                  </>
                )}
              </View>
            </Detail>
          </Panel>
        ))}
      </View>
      <View style={ui.line}>
        <StudyIcon color={colors.inkMuted} name="info" size={18} />
        <Label size={13}>Giới hạn ngày tính theo giờ Việt Nam.</Label>
      </View>
    </>
  );
}

function StudyDays({
  stats = undefined,
  streak,
}: {
  readonly stats?: DashboardStatsResponse;
  readonly streak: number;
}) {
  const { colors } = useTheme();
  const seconds = stats?.chart7DaysSeconds;
  const dates = stats?.chart7Dates;
  // The dashboard records activity, whereas only pets/me knows the reward streak.
  return (
    <Panel>
      <View style={ui.spread}>
        <Label bold size={18}>
          Chuỗi học · {streak} ngày
        </Label>
        <StudyIcon color={colors.primary} name="calendar" size={22} />
      </View>
      {!!dates?.length && seconds?.length === dates.length && (
        <View style={{ gap: 7 }}>
          <Label size={13}>Lịch học gần đây</Label>
          <View style={{ flexDirection: 'row' }}>
            {dates.map((date, index) => {
              const [, month, day] = date.split('-');
              const studied = seconds[index] > 0;
              const today = date === stats?.studyDate;
              return (
                <View
                  accessibilityLabel={
                    day +
                    '/' +
                    month +
                    ', ' +
                    formatStudySeconds(seconds[index])
                  }
                  accessible
                  key={date}
                  style={[ui.fill, ui.center, { gap: 5 }]}
                >
                  {index < dates.length - 1 && (
                    <View
                      style={[
                        styles.link,
                        { backgroundColor: colors.studyIce },
                      ]}
                    />
                  )}
                  <View
                    style={[
                      styles.day,
                      {
                        backgroundColor: studied
                          ? colors.primary
                          : colors.blueTint,
                        borderColor:
                          today || studied ? colors.primary : colors.blueBorder,
                      },
                    ]}
                  >
                    <StudyIcon
                      color={studied ? colors.white : colors.blueAccent}
                      name={studied ? 'check' : 'book'}
                      size={17}
                    />
                  </View>
                  <Label
                    bold={today}
                    center
                    color={today ? colors.blueAccent : colors.inkNavy}
                    size={12}
                  >
                    {day}/{month}
                  </Label>
                </View>
              );
            })}
          </View>
        </View>
      )}
      <View
        style={[ui.line, styles.hint, { backgroundColor: colors.blueTint }]}
      >
        <StudyIcon name="week" size={20} />
        <Label color={colors.inkNavy} size={13}>
          {stats?.timeTodaySeconds === undefined
            ? 'Học đều đặn để duy trì chuỗi và nhận thưởng.'
            : 'Hôm nay bạn đã học ' +
              formatStudySeconds(stats.timeTodaySeconds) +
              '.'}
        </Label>
      </View>
    </Panel>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: 16,
    gap: 3,
    maxWidth: '32%',
    minHeight: 34,
    paddingHorizontal: 9,
  },
  copy: { gap: 4, padding: 15, paddingRight: 0, width: '60%' },
  crystals: {
    height: 154,
    position: 'absolute',
    right: 0,
    top: -9,
    width: '44%',
  },
  day: {
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  hero: {
    borderRadius: 18,
    justifyContent: 'center',
    minHeight: 117,
    overflow: 'hidden',
  },
  hint: { borderRadius: 12, padding: 10 },
  link: {
    height: 4,
    left: '50%',
    position: 'absolute',
    top: 14,
    width: '100%',
  },
});
