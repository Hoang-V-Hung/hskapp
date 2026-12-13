import type { DashboardStatsResponse } from '@/services/analytics/types';

import { Text, View } from 'react-native';

import { useTheme } from '@/theme';

import { MetricPair, StatHeading, StatPanel } from './StatisticsUI';
import { formatStudySeconds, fromHours } from './studyTime';

const weekdays = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const weekLength = weekdays.length;
const bar = { empty: 6, max: 42, min: 11 };
type Props = {
  readonly data: DashboardStatsResponse | undefined;
  readonly dataStatus: string | undefined;
};

export function WeeklyChartCard({ data, dataStatus }: Props) {
  const { colors, fonts, layout } = useTheme();
  const week =
    data?.chart7DaysSeconds ??
    (data?.chart7Days ?? []).map((hours) => fromHours(hours));
  const daily =
    week.length === weekLength
      ? week
      : Array.from({ length: weekLength }, () => 0);
  const peak = Math.max(...daily, 0);
  const average = data?.weekAverageSeconds ?? fromHours(data?.averagePerDay);
  const days = data?.weekDaysStudied ?? data?.totalDaysStudied ?? 0;
  const streak = data?.weekLongestStreak ?? data?.longestStreak ?? 0;
  const todayIndex = data?.studyDate
    ? new Date(`${data.studyDate}T00:00:00Z`).getUTCDay()
    : new Date().getDay();
  const columns = daily.map((seconds, index) => {
    const date = data?.chart7Dates?.[index];
    const weekday = date
      ? new Date(`${date}T00:00:00Z`).getUTCDay()
      : undefined;
    const label = weekdays[weekday ?? (todayIndex + index + 1) % weekLength];
    const height =
      seconds > 0 ? Math.max(bar.min, (bar.max * seconds) / peak) : bar.empty;
    return { height, isToday: index === weekLength - 1, label, seconds };
  });
  return (
    <StatPanel>
      <StatHeading icon="week" title="7 ngày gần nhất" />
      <View style={{ gap: 8 }}>
        <View style={[layout.row, layout.itemsEnd, { minHeight: 65 }]}>
          {columns.map(({ height, isToday, label, seconds }) => (
            <View
              accessibilityLabel={`${label}, ${dataStatus ?? formatStudySeconds(seconds)}`}
              accessible
              key={label}
              style={[layout.flex_1, layout.itemsCenter, { gap: 6 }]}
            >
              <View
                style={{
                  backgroundColor:
                    seconds > 0 ? colors.primary : colors.practiceTrack,
                  borderRadius: 4,
                  height,
                  width: 18,
                }}
              />
              <Text
                adjustsFontSizeToFit
                numberOfLines={1}
                style={[
                  { fontSize: 13, lineHeight: 17 },
                  isToday
                    ? [fonts.blueAccent, fonts.weight_800]
                    : [fonts.inkMuted, fonts.weight_500],
                ]}
              >
                {label}
              </Text>
            </View>
          ))}
        </View>
        <Text
          style={[
            fonts.inkMuted,
            { fontSize: 12, lineHeight: 16, paddingHorizontal: 3 },
          ]}
        >
          Cột xanh là ngày có thời gian học ghi nhận.
        </Text>
        <MetricPair
          items={[
            {
              label: 'Trung bình/ngày học',
              value: dataStatus ?? formatStudySeconds(average),
            },
            { label: 'Số ngày có học', value: dataStatus ?? `${days} ngày` },
          ]}
        />
        <MetricPair
          items={[
            {
              label: 'Ngày học nhiều nhất',
              value: dataStatus ?? formatStudySeconds(peak),
            },
            {
              label: 'Chuỗi ngày dài nhất',
              value: dataStatus ?? `${streak} ngày`,
            },
          ]}
        />
      </View>
    </StatPanel>
  );
}
