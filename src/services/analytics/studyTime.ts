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

const studyDateFormatter = new Intl.DateTimeFormat('en-CA', {
  day: '2-digit',
  month: '2-digit',
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
});

export const studyDateKey = (date = new Date()) =>
  studyDateFormatter.format(date);

export const weekDays = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const;

export function studyWeekSeconds(
  data?: Pick<DashboardStatsResponse, 'chart7Days' | 'chart7DaysSeconds'>,
) {
  return (
    data?.chart7DaysSeconds ??
    (data?.chart7Days ?? []).map((hours) => fromHours(hours))
  );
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
