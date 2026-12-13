import type { DashboardStatsResponse } from '@/services/analytics/types';
import type { PropsWithChildren } from 'react';

import { render, screen } from '@testing-library/react-native';
import { createMMKV } from 'react-native-mmkv';

import { ThemeProvider } from '@/theme';

import { SafeScreen } from '@/components/templates';

import { StatisticsContent } from './Statistics';

const mockDashboard = jest.fn<
  { data?: Partial<DashboardStatsResponse>; isError?: boolean },
  []
>();
const mockPending = jest.fn<number, []>();
const mockAlert = jest.fn();
jest.mock('@/components/templates', () => ({
  SafeScreen: ({ children }: PropsWithChildren) => children,
}));
jest.mock('@/services/feedback/appAlert', () => ({
  AppAlert: {
    error: (...arguments_: unknown[]) => {
      mockAlert(...arguments_);
    },
  },
}));
jest.mock('@/services/analytics/useAnalytics', () => ({
  useDashboardStats: () => mockDashboard(),
}));
jest.mock('@/services/analytics/recording', () => ({
  getPendingStudyCount: () => mockPending(),
  subscribeStudyEvents: () => jest.fn(),
}));

const week = [
  { date: '2026-12-07', seconds: 0 },
  { date: '2026-12-08', seconds: 65 },
  { date: '2026-12-09', seconds: 60 },
  { date: '2026-12-10', seconds: 198 },
  { date: '2026-12-11', seconds: 109 },
  { date: '2026-12-12', seconds: 138 },
  { date: '2026-12-13', seconds: 41 },
];
function showStats() {
  render(
    <ThemeProvider storage={createMMKV()}>
      <StatisticsContent />
    </ThemeProvider>,
  );
}

beforeEach(() => {
  mockDashboard.mockReturnValue({ data: {} });
  mockPending.mockReturnValue(0);
  mockAlert.mockClear();
});

test('keeps the statistics header below the status bar without padding the tab bar edge', () => {
  showStats();
  expect(screen.UNSAFE_getByType(SafeScreen).props.edges).toEqual([
    'top',
    'left',
    'right',
  ]);
  expect(screen.getByRole('header', { name: 'Thống kê học tập' })).toBeTruthy();
  expect(
    screen.getAllByRole('header').map((header) => header.children[0]),
  ).toEqual([
    'Thống kê\nhọc tập',
    'Thời gian học',
    '7 ngày gần nhất',
    'Thời gian theo hoạt động',
    'Thống kê học tập từ vựng',
  ]);
});

test('uses exact seconds and weekly values, including short sessions and pending events', () => {
  mockPending.mockReturnValue(2);
  mockDashboard.mockReturnValue({
    data: {
      chart7Dates: week.map((day) => day.date),
      chart7DaysSeconds: week.map((day) => day.seconds),
      longestStreak: 12,
      time7DaysSeconds: 611,
      timeToday: 1,
      timeTodaySeconds: 41,
      timeTotal: 0,
      timeTotalSeconds: 11_760,
      totalDaysStudied: 128,
      weekAverageSeconds: 102,
      weekDaysStudied: 6,
      weekLongestStreak: 6,
    },
  });
  showStats();
  expect(screen.getByText('3h 16p')).toBeTruthy();
  expect(screen.getByLabelText('Hôm nay, <1 phút')).toBeTruthy();
  expect(screen.getByLabelText('7 ngày qua, 10 phút')).toBeTruthy();
  expect(screen.getByText(/Còn 2 lượt học đang chờ đồng bộ/)).toBeTruthy();
  expect(screen.getAllByLabelText(/^(T[2-7]|CN),/)).toHaveLength(week.length);
  expect(screen.getByLabelText('T2, 0 phút')).toBeTruthy();
  expect(screen.getByLabelText('CN, <1 phút')).toBeTruthy();
  expect(screen.getByLabelText('Trung bình/ngày học, 1 phút')).toBeTruthy();
  expect(screen.getByLabelText('Ngày học nhiều nhất, 3 phút')).toBeTruthy();
  expect(screen.getByLabelText('Số ngày có học, 6 ngày')).toBeTruthy();
  expect(screen.getByLabelText('Chuỗi ngày dài nhất, 6 ngày')).toBeTruthy();
});

test('uses the original hour totals when seconds are unavailable', () => {
  const peakHours = 1.5;
  const todayHours = 0.25;
  mockDashboard.mockReturnValue({
    data: {
      averagePerDay: 0.5,
      chart7Days: [0, 0, 0, 0, 0, peakHours, todayHours],
      time7Days: 2,
      timeToday: todayHours,
      timeTotal: 9.5,
    },
  });
  showStats();
  expect(screen.getByText('9h 30p')).toBeTruthy();
  expect(screen.getByLabelText('Hôm nay, 15 phút')).toBeTruthy();
  expect(screen.getByLabelText('7 ngày qua, 2 giờ')).toBeTruthy();
  expect(screen.getByLabelText('Ngày học nhiều nhất, 1h 30p')).toBeTruthy();
  expect(screen.getByLabelText('Trung bình/ngày học, 30 phút')).toBeTruthy();
});

test('shows time shares and independent counts for studied, mastered, learning and review words', () => {
  mockDashboard.mockReturnValue({
    data: {
      activityTimes: { exam: 2280, pk: 120, practice: 3000, review: 600 },
      vocabularyStats: {
        learnedCount: 49,
        learningCount: 21,
        masteredCount: 28,
        reviewCount: 12,
      },
    },
  });
  showStats();
  expect(screen.getByLabelText('Ôn từ vựng, 10 phút · 10%')).toBeTruthy();
  expect(screen.getByLabelText('Luyện kỹ năng, 50 phút · 50%')).toBeTruthy();
  expect(screen.getByLabelText('Thi thử HSK, 38 phút · 38%')).toBeTruthy();
  expect(screen.getByLabelText('Đấu PK, 2 phút · 2%')).toBeTruthy();
  expect(screen.getByLabelText('Đã học, 49 từ')).toBeTruthy();
  expect(screen.getByLabelText('Đã thuộc, 28 từ')).toBeTruthy();
  expect(screen.getByLabelText('Đang học, 21 từ')).toBeTruthy();
  expect(screen.getByLabelText('Cần ôn, 12 từ')).toBeTruthy();
});

test('shows zeroes for an empty week and avoids making up missing vocabulary data', () => {
  mockDashboard.mockReturnValue({
    data: { activityTimes: { exam: 0, pk: 0, practice: 0, review: 0 } },
  });
  showStats();
  expect(screen.getAllByText('0 phút · 0%')).toHaveLength(4);
  expect(screen.getByLabelText('Cần ôn, Chưa có')).toBeTruthy();
  expect(screen.getByLabelText('Ngày học nhiều nhất, 0 phút')).toBeTruthy();
  expect(screen.queryByText(/chờ đồng bộ/)).toBeNull();
});

test('distinguishes unavailable data from a zero total', () => {
  mockDashboard.mockReturnValue({ isError: true });
  showStats();
  expect(mockAlert).toHaveBeenCalledTimes(1);
  expect(screen.getByLabelText('Hôm nay, Không tải được')).toBeTruthy();
  expect(screen.queryByText('0 phút')).toBeNull();
  screen.unmount();
  mockDashboard.mockReturnValue({});
  showStats();
  expect(screen.getByLabelText('Hôm nay, Đang tải…')).toBeTruthy();
  expect(screen.getByLabelText('Đã học, Đang tải…')).toBeTruthy();
});
