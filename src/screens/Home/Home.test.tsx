import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { createMMKV } from 'react-native-mmkv';

import { ThemeProvider } from '@/theme';

import { authStorage } from '@/services/storage';

import { HomeContent } from './Home';

const mockCheckIn = jest.fn();
const switchTab = jest.fn();
const openProfile = jest.fn();
let mockCheckedIn = false;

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
  getLastCheckInDate: () => undefined,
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
      checkedInToday: mockCheckedIn,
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
jest.mock('@/services/leaderboard', () => ({
  useExperienceLeaderboard: () => ({
    data: {
      isComplete: true,
      leaderboard: [
        { currentHskLevel: 2, fullName: 'Mai', id: 2, rank: 1, totalExp: 123 },
      ],
    },
  }),
  useStreakLeaderboard: () => ({
    data: { leaderboard: [{ currentStreak: 4, id: 2, longestStreak: 9 }] },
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
  authStorage.clearAll();
});

test('shows account data and opens the corresponding profile, statistics and ranking', () => {
  showHome();
  expect(screen.getByText('Chào Mai!')).toBeTruthy();
  expect(screen.getByText('37 từ')).toBeTruthy();
  expect(screen.getByLabelText('Đã học, 37 từ')).toBeTruthy();
  expect(screen.getByLabelText('Cần ôn, 2 từ')).toBeTruthy();
  expect(screen.getByText('123 EXP')).toBeTruthy();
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

test('keeps the confirmed check-in and weekly streak visible', () => {
  mockCheckedIn = true;
  showHome();
  expect(screen.getByText('4 ngày liên tiếp')).toBeTruthy();
  expect(screen.getByText('Đã điểm danh hôm nay')).toBeDisabled();
  fireEvent.press(screen.getByText('Kỷ lục: 9 ngày'));
  expect(switchTab).toHaveBeenCalledWith('stats');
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
