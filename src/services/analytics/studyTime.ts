import type { DashboardStatsResponse } from './types';

const secondsPerMinute = 60;
const minutesPerHour = 60;
const secondsPerHour = minutesPerHour * secondsPerMinute;

export function formatStudySeconds(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0 phút';
  if (seconds < secondsPerMinute) return '<1 phút';
  const totalMinutes = Math.floor(seconds / secondsPerMinute);
  if (totalMinutes < minutesPerHour) return `${totalMinutes} phút`;
  const hours = Math.floor(totalMinutes / minutesPerHour);
  const minutes = totalMinutes % minutesPerHour;
  return minutes > 0 ? `${hours}h ${minutes}p` : `${hours} giờ`;
}

export function fromHours(hours = 0) {
  return hours * secondsPerHour;
}

// Vietnam uses UTC+7 year round. Locale formatting on Android can reorder the
// month and day, so build the same ISO calendar key as analytics/dashboard.
const vietnamOffsetHours = 7;
const millisecondsPerHour = 3_600_000;
const isoDayLength = 10;
const isoDay = (time: number) =>
  new Date(time).toISOString().slice(0, isoDayLength);
export const studyDateKey = (date = new Date()) =>
  isoDay(date.getTime() + vietnamOffsetHours * millisecondsPerHour);

const dayMs = 86_400_000;
export function untilStudyReset(serverTime: number) {
  const day = studyDateKey(new Date(serverTime));
  return Date.parse(day + 'T00:00:00+07:00') + dayMs - serverTime;
}

export const weekDays = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const;

export function studyWeekSeconds(
  data?: Pick<DashboardStatsResponse, 'chart7Days' | 'chart7DaysSeconds'>,
) {
  return (
    data?.chart7DaysSeconds ??
    (data?.chart7Days ?? []).map((hours) => fromHours(hours))
  );
}

// Dashboard days run oldest to newest. A quiet today does not break yesterday's run.
export function recentStudyStreak(seconds: readonly number[]) {
  if (seconds.length === 0) return undefined;
  let index = seconds.length - 1;
  if (seconds[index] === 0) index -= 1;
  let days = 0;
  while (index >= 0 && seconds[index] > 0) {
    days += 1;
    index -= 1;
  }
  return days;
}

export function todayStudySeconds(
  data?: Pick<DashboardStatsResponse, 'timeToday' | 'timeTodaySeconds'>,
) {
  return data?.timeTodaySeconds ?? fromHours(data?.timeToday);
}

export function weekDayIndex(date: string) {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return (day + weekDays.length - 1) % weekDays.length;
}

// Attendance is separate from study time and the leaderboard streak.
export function checkInWeek(
  today: string,
  savedDates: readonly string[],
  checkedInToday: boolean,
) {
  const todayIndex = weekDayIndex(today);
  const todayMs = Date.parse(today + 'T00:00:00Z');
  return weekDays.map((label, index) => {
    const daysAgo = todayIndex - index;
    const active =
      daysAgo === 0
        ? checkedInToday
        : daysAgo > 0 && savedDates.includes(isoDay(todayMs - daysAgo * dayMs));
    return { active, label };
  });
}
