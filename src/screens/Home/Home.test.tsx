import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { createMMKV } from 'react-native-mmkv';

import { ThemeProvider } from '@/theme';

import { weekDays } from '@/services/analytics/studyTime';
import {
  authStorage,
  getCheckInDates,
  saveLastCheckInDate,
} from '@/services/storage';

import { HomeContent } from './Home';

const mockCheckIn = jest.fn();
const switchTab = jest.fn();
const openProfile = jest.fn();
let mockCheckedIn = false;
let mockRewardStreak: number | undefined;
let mockCurrentStreak: number | undefined;
let mockRecentSeconds: number[] | undefined;
let mockStreakLoading = false;
let mockOutsidePodium = false;
const mockTopEarned = 1234;
const mockOtherRank = 123;
const mockOtherId = 3;
const studySeconds = 360;

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual<typeof import('@react-navigation/native')>(
    '@react-navigation/native',
  ),
  useFocusEffect: jest.fn(),
  useIsFocused: () => true,
  useScrollToTop: jest.fn(),
}));
jest.mock('@/services/storage', () => ({
  ...jest.requireActual<typeof import('@/services/storage')>(
    '@/services/storage',
  ),
  subscribeAuthSession: jest.fn(),
}));
jest.mock('@/services/auth/useAuth', () => ({
  useProfile: () => ({ data: { currentHskLevel: 2, fullName: 'Mai', id: 2 } }),
}));
jest.mock('@/services/auth', () =>
  jest.requireMock<typeof import('@/services/auth/useAuth')>(
    '@/services/auth/useAuth',
  ),
);
jest.mock('@/services/analytics/useAnalytics', () => ({
  useCheckIn: () => ({ isPending: false, mutate: mockCheckIn }),
  useDashboardStats: () => ({
    data: {
      chart7DaysSeconds: mockRecentSeconds,
      checkedInToday: mockCheckedIn,
      timeTodaySeconds: mockRecentSeconds?.at(-1),
      vocabularyStats: {
        learnedCount: 37,
        learningCount: 6,
        masteredCount: 31,
        reviewCount: 2,
      },
    },
    dataUpdatedAt: Date.now(),
  }),
}));
jest.mock('@/services/analytics', () =>
  jest.requireMock<typeof import('@/services/analytics/useAnalytics')>(
    '@/services/analytics/useAnalytics',
  ),
);
jest.mock('@/services/education/api', () => ({ educationApi: {} }));
jest.mock('@/services/feedback/appAlert', () => ({ AppAlert: {} }));
jest.mock('@/services/offline/drafts', () => ({
  readLearningDraft: (key: string) =>
    key === 'reading:22' ? { currentIndex: 1 } : {},
}));
jest.mock('@/screens/Companion/useGarden', () => ({
  usePetOverview: () => ({ data: { balance: 15, streak: mockRewardStreak } }),
}));
jest.mock('@/services/leaderboard', () => ({
  useSpiritStoneLeaderboard: () => ({
    data: {
      leaderboard: [
        {
          currentHskLevel: 2,
          fullName: 'Mai',
          id: mockOutsidePodium ? mockOtherId : 2,
          rank: 1,
          totalSpiritStones: mockTopEarned,
        },
      ],
      myRank: mockOutsidePodium ? mockOtherRank : 1,
      myTotalSpiritStones: mockOutsidePodium ? 0 : mockTopEarned,
    },
  }),
  useStreakLeaderboard: () => ({
    data: mockStreakLoading
      ? undefined
      : {
          leaderboard:
            mockCurrentStreak === undefined
              ? [{ currentStreak: 35, id: 1, longestStreak: 49 }]
              : [{ currentStreak: mockCurrentStreak, id: 2, longestStreak: 9 }],
        },
    isLoading: mockStreakLoading,
  }),
}));

function showHome(hasLessons = true) {
  const client = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity } },
  });
  const firstPracticeId = 21;
  client.setQueryData(
    ['recommended-lessons', 2, 2],
    hasLessons
      ? ['LISTENING', 'READING'].map((skill, index) => ({
          failed: false,
          lesson: {
            authored: false,
            count: 5,
            hskLevel: 2,
            practiceSetId: index + firstPracticeId,
            skill,
            title: index === 0 ? 'Bài nghe' : 'Bài đọc',
            topic: 'HSK2-L1',
            unit: 'mục',
          },
          skill,
        }))
      : [],
  );
  render(
    <QueryClientProvider client={client}>
      <ThemeProvider storage={createMMKV()}>
        <HomeContent
          onNavigateToProfile={openProfile}
          onSwitchTab={switchTab}
        />
      </ThemeProvider>
    </QueryClientProvider>,
  );
}
beforeEach(() => {
  jest.clearAllMocks();
  mockCheckedIn = false;
  mockCurrentStreak = 4;
  mockRewardStreak = undefined;
  mockRecentSeconds = undefined;
  mockStreakLoading = false;
  mockOutsidePodium = false;
  authStorage.clearAll();
});

test('shows account data and opens the corresponding profile, statistics and ranking', () => {
  showHome();
  expect(screen.getByText('Chào Mai!')).toBeTruthy();
  expect(screen.getByText('37 từ')).toBeTruthy();
  expect(screen.getByLabelText('Đã học, 37 từ')).toBeTruthy();
  expect(screen.getByLabelText('Cần ôn, 2 từ')).toBeTruthy();
  expect(screen.getByText('Xếp hạng Linh Thạch')).toBeTruthy();
  expect(screen.getByText('Bạn · HSK 2')).toBeTruthy();
  expect(screen.getByText('1.234 LT')).toBeTruthy();
  expect(screen.queryByText(/EXP/)).toBeNull();
  expect(screen.queryByText(/Hạng của bạn/)).toBeNull();
  fireEvent.press(screen.getByLabelText('Mở hồ sơ của Mai'));
  expect(openProfile).toHaveBeenCalledTimes(1);
  fireEvent.press(screen.getByText('Xem chi tiết'));
  expect(switchTab).toHaveBeenCalledWith('stats');
  fireEvent.press(screen.getByLabelText('Xem tất cả bảng xếp hạng'));
  expect(switchTab).toHaveBeenCalledWith(
    'game',
    expect.objectContaining({ targetView: 'leaderboard' }),
  );
});

test('keeps the personal rank and zero Linh Thạch visible outside the podium', () => {
  mockOutsidePodium = true;
  showHome();
  expect(screen.getByText('Hạng của bạn · 123')).toBeTruthy();
  expect(screen.getByText('0 LT')).toBeTruthy();
});

test('continues a draft before suggesting a new lesson and opens each skill separately', () => {
  showHome();
  fireEvent.press(screen.getByLabelText('Bắt đầu học, Bài đọc'));
  expect(switchTab.mock.calls.at(-1)).toMatchObject([
    'learn',
    { recommendedLesson: { practiceSetId: 22 } },
  ]);
  fireEvent.press(screen.getByLabelText(/^Nghe, HSK 2/));
  expect(switchTab.mock.calls.at(-1)).toMatchObject([
    'learn',
    { recommendedLesson: { practiceSetId: 21 } },
  ]);
  fireEvent.press(screen.getByLabelText('Xem tất cả bài luyện kỹ năng'));
  expect(switchTab).toHaveBeenLastCalledWith(
    'learn',
    expect.objectContaining({ targetView: 'skills' }),
  );
});

test('falls back to the skills list when no lessons are available and prevents duplicate check-ins', () => {
  showHome(false);
  fireEvent.press(screen.getByText('Bắt đầu học'));
  expect(switchTab).toHaveBeenCalledWith(
    'learn',
    expect.objectContaining({ targetView: 'skills' }),
  );
  fireEvent.press(screen.getByText('Điểm danh hôm nay'));
  fireEvent.press(screen.getByText('Điểm danh hôm nay'));
  expect(mockCheckIn).toHaveBeenCalledTimes(1);
});

test('does not let an empty pet reward streak overwrite four recorded study days', () => {
  mockRewardStreak = 0;
  showHome();
  expect(screen.getByText('4 ngày liên tiếp')).toBeTruthy();
  expect(screen.queryByText('0 ngày liên tiếp')).toBeNull();
});

test('respects a broken study streak even if a previous pet reward is still cached', () => {
  mockCurrentStreak = 0;
  mockRewardStreak = 4;
  showHome();
  expect(screen.getByText('0 ngày liên tiếp')).toBeTruthy();
  expect(screen.getByText('Kỷ lục: 9 ngày')).toBeTruthy();
});

test('keeps yesterday’s streak outside the leaderboard without adding a check-in day', () => {
  mockCurrentStreak = undefined;
  mockRewardStreak = 0;
  mockRecentSeconds = [
    studySeconds,
    studySeconds,
    0,
    studySeconds,
    studySeconds,
    studySeconds,
    0,
  ];
  mockCheckedIn = true;
  showHome();
  expect(screen.getByText('3 ngày liên tiếp')).toBeTruthy();
  expect(screen.getByText('Đã điểm danh hôm nay')).toBeDisabled();
});

test('uses a longer personal streak if the student is outside the leaderboard', () => {
  const previousDays = 12;
  mockCurrentStreak = undefined;
  mockRewardStreak = previousDays;
  mockRecentSeconds = Array.from(
    { length: weekDays.length },
    () => studySeconds,
  );
  showHome();
  expect(screen.getByText('12 ngày liên tiếp')).toBeTruthy();
});

test('does not flash a zero streak while the activity request is loading', () => {
  mockStreakLoading = true;
  mockRewardStreak = 0;
  showHome();
  expect(screen.queryByText('0 ngày liên tiếp')).toBeNull();
  expect(screen.queryByText('Bắt đầu chuỗi học ngay!')).toBeNull();
});

test('shows a confirmed check-in without counting it as study time', () => {
  mockCheckedIn = true;
  showHome();
  expect(screen.getByText('4 ngày liên tiếp')).toBeTruthy();
  expect(screen.getByText('Đã điểm danh hôm nay')).toBeDisabled();
  expect(screen.queryAllByLabelText(/, đã học$/)).toHaveLength(0);
  expect(screen.getByLabelText(/, đã điểm danh$/)).toBeTruthy();
  expect(screen.getAllByLabelText(/, chưa ghi nhận$/)).toHaveLength(
    weekDays.length - 1,
  );
  fireEvent.press(screen.getByText('Kỷ lục: 9 ngày'));
  expect(switchTab).toHaveBeenCalledWith('stats');
});

test('shows the day of check-in even if the only study session was two days ago', () => {
  jest.useFakeTimers({ now: new Date('2026-12-24T13:45:00Z') });
  try {
    mockCheckedIn = true;
    mockCurrentStreak = 0;
    mockRecentSeconds = [0, 0, 0, 0, studySeconds, 0, 0];
    showHome();
    expect(screen.getByLabelText('T3, chưa ghi nhận')).toBeTruthy();
    expect(screen.getByLabelText('T5, đã điểm danh')).toBeTruthy();
    expect(screen.getAllByLabelText(/, đã điểm danh$/)).toHaveLength(1);
    expect(screen.queryAllByLabelText(/, đã học$/)).toHaveLength(0);
    expect(screen.queryByText('24/12')).toBeNull();
    expect(screen.getByText('0 ngày liên tiếp')).toBeTruthy();
    expect(screen.getByText('Đã điểm danh hôm nay')).toBeDisabled();
    expect(getCheckInDates(2)).toEqual(['2026-12-24']);
    expect(getCheckInDates(3)).toEqual([]);
  } finally {
    jest.useRealTimers();
  }
});

test('retains the legacy check-in and stores at most seven distinct days per account', () => {
  authStorage.set('app.last_check_in_date.2', '2026-12-20');
  saveLastCheckInDate(2, '2026-12-21');
  saveLastCheckInDate(2, '2026-12-21');
  expect(getCheckInDates(2)).toEqual(['2026-12-20', '2026-12-21']);
  const endDay = 27;
  for (let day = 22; day <= endDay; day++) {
    saveLastCheckInDate(2, `2026-12-${day}`);
  }
  expect(getCheckInDates(2)).toHaveLength(weekDays.length);
  expect(getCheckInDates(2)).not.toContain('2026-12-20');
});

test('masks only the current account in the local leaderboard when the privacy switch is enabled', () => {
  showHome();
  expect(screen.getByText('Ẩn danh')).toBeTruthy();
  expect(screen.getByText('Chào Mai!')).toBeTruthy();
  screen.unmount();
  authStorage.set('profile.2.anonymousActivity', false);
  showHome();
  expect(screen.queryByText('Ẩn danh')).toBeNull();
  expect(screen.getAllByText('Mai').length).toBeGreaterThan(0);
});
