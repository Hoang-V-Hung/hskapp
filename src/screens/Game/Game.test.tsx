import type { PkMatch, PkMatchingState } from '@/services/game/pkMatchmaking';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { createMMKV } from 'react-native-mmkv';

import { ThemeProvider } from '@/theme';

import { GameContent } from './Game';

const mockWalletBalance = 91;
const mockTopEarned = 100;
const mockRanking = jest.fn();
const mockGet = jest.fn<{ json: typeof mockRanking }, unknown[]>();
const outsideRank = 123;
const outsideEarnings = 25;
const turnTimeMs = 10_000;
const mockAnswer = jest.fn();
const mockReady = jest.fn();
const mockConfirm = jest.fn();
let mockState: PkMatchingState;
let mockMyBalance = mockWalletBalance;
let mockHskLevel = 1;
const sampleNames = ['Ân', 'Mai', 'Vân', 'Phương'];
let mockNames = sampleNames;
let mockViewerInList = false;

jest.mock('@/services/instance', () => ({
  instance: { get: (...arguments_: unknown[]) => mockGet(...arguments_) },
}));

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual<typeof import('@react-navigation/native')>(
    '@react-navigation/native',
  ),
  useFocusEffect: jest.fn(),
  useIsFocused: () => true,
}));
jest.mock('@/navigation/useReducedMotion', () => ({
  useReducedMotion: () => true,
}));
jest.mock('@/navigation/tabLeaveGuard', () => ({
  useTabLeaveGuard: jest.fn(),
}));
jest.mock('@/hooks/useStudyTimer', () => ({
  useStudyTimer: () => ({ markActivity: jest.fn(), takeSeconds: () => 2 }),
}));
jest.mock('@/services/auth/useAuth', () => ({
  AUTH_QUERY_KEYS: { profile: ['profile'] },
  useProfile: () => ({
    data: { currentHskLevel: mockHskLevel, fullName: 'Mai', id: 1, level: 2 },
  }),
}));
jest.mock('@/services/feedback/appAlert', () => ({
  AppAlert: {
    confirm: (...arguments_: unknown[]) => {
      mockConfirm(...arguments_);
    },
  },
}));
jest.mock('@/services/game/usePkGame', () => ({
  usePkGame: () => ({ answer: mockAnswer, ready: mockReady, state: mockState }),
}));
jest.mock('@/screens/Companion/useGarden', () => ({
  usePetOverview: () => ({ data: { balance: mockMyBalance } }),
}));
jest.mock('@/services/storage', () => ({
  ...jest.requireActual<typeof import('@/services/storage')>(
    '@/services/storage',
  ),
  isAuthenticated: () => true,
}));
jest.mock('@/services/game/pkHistory', () => ({
  PK_HISTORY_QUERY_KEYS: { user: () => ['history'] },
  usePkHistory: (_: number, page: number) => ({
    data: {
      data: [
        {
          correctCount: 1,
          id: String(page),
          isDraw: page === 2,
          isWin: page === 1,
          matchIndex: page === 1 ? 4 : 3,
          score: 125,
          totalQuestions: 5,
        },
      ],
      totalPages: 2,
    },
  }),
}));

function room(): PkMatch {
  return {
    deadline: Date.now() + turnTimeMs,
    index: 0,
    players: [
      { hskLevel: 1, id: 1, name: 'Mai', photoUrl: '' },
      { hskLevel: 1, id: 2, name: 'Hà', photoUrl: '' },
    ],
    questions: [4, 3, 2, 1].map((id) => ({
      hanzi: '水',
      id,
      options: [
        { id: 'tea', text: 'Trà' },
        { id: 'water', text: 'Nước' },
      ],
      pinyin: 'shuǐ',
      prompt: 'Chọn nghĩa',
    })),
    readyUserIds: [1, 2],
    roomId: 'pk-one',
    scores: [1, 2].map((userId) => ({
      combo: 0,
      correctCount: 1,
      score: 140,
      totalQuestions: 2,
      userId,
    })),
    serverNow: Date.now(),
    stage: 'playing',
    turnUserId: 1,
    users: [1, 2],
  };
}
function showGame() {
  const client = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity } },
  });
  const tree = () => (
    <QueryClientProvider client={client}>
      <ThemeProvider storage={createMMKV()}>
        <GameContent />
      </ThemeProvider>
    </QueryClientProvider>
  );
  const view = render(tree());
  return (state: PkMatchingState) => {
    mockState = state;
    view.rerender(tree());
  };
}
beforeEach(() => {
  jest.clearAllMocks();
  mockMyBalance = mockWalletBalance;
  mockHskLevel = 1;
  mockNames = sampleNames;
  mockViewerInList = false;
  mockGet.mockReturnValue({ json: mockRanking });
  mockRanking.mockImplementation(() =>
    Promise.resolve({
      leaderboard: mockNames.map((fullName, index) => ({
        fullName,
        id: mockViewerInList && index === mockNames.length - 1 ? 1 : index + 2,
        level: 2,
        rank: index + 1,
        totalSpiritStones: mockTopEarned - index,
      })),
      metric: 'spiritStones',
      myRank: mockViewerInList ? mockNames.length : outsideRank,
      myTotalSpiritStones: mockViewerInList
        ? mockTopEarned - mockNames.length + 1
        : outsideEarnings,
      summary: { totalStudents: 500 },
    }),
  );
  mockState = { phase: 'connecting' };
});

test('shows the wallet balance, pages through real history and keeps the selected page when returning from the leaderboard', async () => {
  showGame();
  expect(screen.getByText('91 LT')).toBeTruthy();
  expect(screen.getByText('Trận 4')).toBeTruthy();
  fireEvent.press(screen.getByLabelText('Trang sau'));
  expect(screen.getByText('Trận 3')).toBeTruthy();
  expect(screen.getByText('Hòa')).toBeTruthy();
  fireEvent.press(screen.getByText('Xem bảng xếp hạng'));
  expect(await screen.findByText('Ân')).toBeTruthy();
  expect(mockGet).toHaveBeenCalledWith(
    'leaderboard/streak',
    expect.objectContaining({
      searchParams: { limit: 100, metric: 'spiritStones', timeframe: 'all' },
    }),
  );
  expect(screen.getByText('Hạng 123 · Level 2')).toBeTruthy();
  expect(screen.getByText('25 LT')).toBeTruthy();
  expect(screen.queryByText('91 LT')).toBeNull();
  expect(screen.getByText('100 LT')).toBeTruthy();
  expect(screen.getByText('97 LT')).toBeTruthy();
  expect(screen.queryByText(/EXP/)).toBeNull();
  expect(screen.getByText('Phương')).toBeTruthy();
  expect(screen.queryByText(/Xem thêm/)).toBeNull();
  expect(screen.queryByText('Thu gọn')).toBeNull();
  fireEvent.press(screen.getByLabelText('Quay lại'));
  expect(screen.getByText('Trang 2/2')).toBeTruthy();
  fireEvent.press(screen.getByText('Thông tin luật chơi'));
  expect(screen.getByText('Chế độ thi đấu')).toBeTruthy();
});

test('switches between the two rankings from match history and keeps the selected PK page', async () => {
  const firstPage = {
    leaderboard: [
      {
        draws: 1,
        fullName: 'Hoa',
        id: 2,
        losses: 1,
        rank: 1,
        winRate: 60,
        wins: 3,
      },
      {
        draws: 1,
        fullName: 'Mai',
        id: 1,
        losses: 0,
        rank: 2,
        winRate: 50,
        wins: 1,
      },
    ],
    page: 1,
    total: 3,
    totalPages: 2,
  };
  const nextPage = {
    ...firstPage,
    leaderboard: [{ ...firstPage.leaderboard[1], fullName: 'Linh', id: 3 }],
    page: 2,
  };
  const readPkRanking = jest
    .fn()
    .mockResolvedValueOnce(firstPage)
    .mockResolvedValue(nextPage);
  mockGet.mockImplementation((path) => ({
    json: path === 'leaderboard/game' ? readPkRanking : mockRanking,
  }));

  showGame();
  expect(screen.queryByRole('button', { name: 'Bảng xếp hạng PK' })).toBeNull();
  fireEvent.press(screen.getByText('Xem bảng xếp hạng'));
  expect(await screen.findByText('100 LT')).toBeTruthy();
  expect(
    screen.getByRole('tab', { name: 'Linh Thạch', selected: true }),
  ).toBeTruthy();
  expect(readPkRanking).not.toHaveBeenCalled();

  fireEvent.press(screen.getByRole('tab', { name: 'Thành tích PK' }));
  expect(await screen.findByText('Hoa')).toBeTruthy();
  expect(
    screen.getByRole('tab', { name: 'Thành tích PK', selected: true }),
  ).toBeTruthy();
  expect(screen.getAllByText('Thắng')).toHaveLength(2);
  expect(screen.getAllByText('Thua')).toHaveLength(2);
  expect(screen.getAllByText('Hòa')).toHaveLength(2);
  expect(screen.getByText('60%')).toBeTruthy();
  expect(screen.getByText('50%')).toBeTruthy();
  expect(screen.getByLabelText('Hạng 2')).toBeTruthy();
  expect(screen.getByText('Bạn')).toBeTruthy();
  expect(mockGet).toHaveBeenCalledWith(
    'leaderboard/game',
    expect.objectContaining({
      searchParams: { limit: 20, metric: 'wins', page: 1, timeframe: 'all' },
    }),
  );
  fireEvent.press(screen.getByLabelText('Trang sau bảng xếp hạng PK'));
  expect(await screen.findByText('Linh')).toBeTruthy();
  expect(screen.getByLabelText('Hạng 2')).toBeTruthy();
  expect(screen.getByText('Trang 2/2')).toBeTruthy();
  expect(screen.queryByText('Bạn')).toBeNull();

  fireEvent.press(screen.getByRole('tab', { name: 'Linh Thạch' }));
  expect(await screen.findByText('100 LT')).toBeTruthy();
  expect(screen.queryByText('Linh')).toBeNull();
  fireEvent.press(screen.getByRole('tab', { name: 'Thành tích PK' }));
  expect(screen.getByText('Trang 2/2')).toBeTruthy();

  fireEvent.press(screen.getByLabelText('Quay lại'));
  fireEvent.press(screen.getByText('Xem bảng xếp hạng'));
  expect(await screen.findByText('100 LT')).toBeTruthy();
});

// Numeric fixtures cover every HSK reward bracket.
/* eslint-disable no-magic-numbers */
test.each([
  [1, '+10 LT', '+8 LT', '+6 LT'],
  [3, '+10 LT', '+8 LT', '+6 LT'],
  [4, '+12 LT', '+10 LT', '+7 LT'],
  [6, '+12 LT', '+10 LT', '+7 LT'],
  [7, '+14 LT', '+11 LT', '+8 LT'],
  [9, '+14 LT', '+11 LT', '+8 LT'],
] as const)(
  'shows the PK rules and rounded rewards for HSK %i',
  (level, win, draw, loss) => {
    mockHskLevel = level;
    showGame();
    fireEvent.press(screen.getByText('Thông tin luật chơi'));
    expect(screen.getByText('10 giây mỗi lượt')).toBeTruthy();
    expect(screen.getByText('Tối đa 10 câu mỗi trận')).toBeTruthy();
    expect(screen.getByText(/Tối đa 3 trận có thưởng/)).toBeTruthy();
    expect(screen.getByText(win)).toBeTruthy();
    expect(screen.getByText(draw)).toBeTruthy();
    expect(screen.getByText(loss)).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Quay lại'));
    expect(screen.getByText('Bắt đầu tìm người')).toBeTruthy();
  },
);

/* eslint-enable no-magic-numbers */
test('counts wait time and shows online players until a match is found', () => {
  jest.useFakeTimers();
  try {
    const waitMs = 4000;
    mockState = { hskLevel: 2, onlineCount: 7, phase: 'searching' };
    const update = showGame();
    fireEvent.press(screen.getByText('Bắt đầu tìm người'));
    expect(screen.getByText(/cùng HSK 2. Có 7 người/)).toBeTruthy();
    expect(screen.getByText('Chưa tìm thấy')).toBeTruthy();
    act(() => {
      jest.advanceTimersByTime(waitMs);
    });
    expect(screen.getByText('Đã chờ 0:04')).toBeTruthy();
    const match = room();
    update({
      match,
      phase: 'matched',
      room: { ...match, readyUserIds: [2], stage: 'waiting' },
    });
    expect(screen.getByText('Hà')).toBeTruthy();
    expect(screen.getByText('1/2 người đã sẵn sàng')).toBeTruthy();
    expect(screen.queryByText(/Đã chờ/)).toBeNull();
    expect(screen.getByText('Sẵn sàng vào trận')).toBeEnabled();
    update({
      match,
      phase: 'matched',
      room: { ...match, readyUserIds: [1], stage: 'waiting' },
    });
    expect(screen.getByText('Đang chờ đối thủ')).toBeDisabled();
    fireEvent.press(screen.getByText('Rời màn ghép trận'));
    expect(screen.getByText('Bắt đầu tìm người')).toBeTruthy();
  } finally {
    screen.unmount();
    jest.useRealTimers();
  }
});

test('shows a connection error and lets the player return to the lobby', () => {
  mockState = { message: 'Kết nối PK đã bị ngắt.', phase: 'error' };
  showGame();
  fireEvent.press(screen.getByText('Bắt đầu tìm người'));
  expect(screen.getByText('Kết nối PK đã bị ngắt.')).toBeTruthy();
  expect(screen.queryByText('Sẵn sàng vào trận')).toBeNull();
  fireEvent.press(screen.getByText('Về sảnh'));
  expect(screen.getByText('Bắt đầu tìm người')).toBeTruthy();
});

test('expands the leaderboard in batches and keeps personal rank and Linh Thạch available outside the list', async () => {
  mockNames = Array.from({ length: 19 }, (_, index) => `Học viên ${index + 1}`);
  mockViewerInList = true;
  showGame();
  fireEvent.press(screen.getByText('Xem bảng xếp hạng'));
  expect(await screen.findByText('Hạng 19 · Level 2')).toBeTruthy();
  expect(screen.getByText('82 LT')).toBeTruthy();
  expect(screen.getByText('Học viên 7')).toBeTruthy();
  expect(screen.queryByText('Học viên 8')).toBeNull();
  fireEvent.press(screen.getByText('Xem thêm 10 người'));
  expect(screen.getByText('Học viên 17')).toBeTruthy();
  expect(screen.queryByText('Học viên 18')).toBeNull();
  fireEvent.press(screen.getByText('Xem thêm 2 người'));
  expect(screen.getByText('Học viên 19')).toBeTruthy();
  expect(screen.getByText('Hạng 19 · Level 2')).toBeTruthy();
  expect(screen.queryByText(/Xem thêm/)).toBeNull();
  fireEvent.press(screen.getByText('Thu gọn'));
  expect(screen.queryByText('Học viên 8')).toBeNull();
  expect(screen.getByText('Xem thêm 10 người')).toBeTruthy();
});

test('keeps lifetime stones on the leaderboard after the wallet is emptied', async () => {
  mockMyBalance = 0;
  mockViewerInList = true;
  showGame();
  fireEvent.press(screen.getByText('Xem bảng xếp hạng'));
  expect(await screen.findByText('Hạng 4 · Level 2')).toBeTruthy();
  expect(screen.getAllByText('97 LT')).toHaveLength(2);
  expect(screen.queryByText('0 LT')).toBeNull();
  expect(screen.queryByText('91 LT')).toBeNull();
  expect(screen.queryByText(/EXP/)).toBeNull();
});

test('does not label EXP or streak positions as LT if the API only returns the old profile fields', async () => {
  const legacyRow = {
    currentExp: 95,
    currentStreak: 7,
    fullName: 'Khánh',
    id: 2,
    level: 3,
    rank: 1,
    totalExp: 3095,
  };
  mockRanking.mockResolvedValueOnce({
    leaderboard: [
      legacyRow,
      { currentStreak: 1, fullName: 'Mai', id: 1, level: 2 },
    ],
    summary: { totalStudents: 2 },
  });
  showGame();
  fireEvent.press(screen.getByText('Xem bảng xếp hạng'));
  expect(await screen.findByText('Không thể tải bảng xếp hạng.')).toBeTruthy();
  expect(screen.getByText('— LT')).toBeTruthy();
  expect(screen.queryByText(/Hạng \d|EXP|3.095 LT|95 LT/)).toBeNull();
  fireEvent.press(screen.getByText('Thử lại'));
  expect(await screen.findByText('Hạng 123 · Level 2')).toBeTruthy();
});

test('never treats the top streak subset as the full LT ranking', async () => {
  mockRanking.mockResolvedValueOnce({
    leaderboard: [{ currentStreak: 3, fullName: 'Mai', id: 1, level: 2 }],
    summary: { totalStudents: 1000 },
  });
  showGame();
  fireEvent.press(screen.getByText('Xem bảng xếp hạng'));
  expect(await screen.findByText('Không thể tải bảng xếp hạng.')).toBeTruthy();
  expect(screen.queryByText(/Hạng \d/)).toBeNull();
});

test('keeps the server rank on ties and renders zero lifetime earnings', async () => {
  mockRanking.mockResolvedValueOnce({
    leaderboard: [
      {
        fullName: 'Minh',
        id: 2,
        level: 1,
        rank: 1,
        totalSpiritStones: 135,
      },
      { fullName: 'Mai', id: 1, level: 2, rank: 2, totalSpiritStones: 0 },
      {
        fullName: 'An',
        id: 3,
        level: 1,
        rank: 3,
        totalSpiritStones: 0,
      },
    ],
    metric: 'spiritStones',
    myRank: 2,
    myTotalSpiritStones: 0,
    summary: { totalStudents: 3 },
  });
  showGame();
  fireEvent.press(screen.getByText('Xem bảng xếp hạng'));
  expect(await screen.findByText('Hạng 2 · Level 2')).toBeTruthy();
  expect(screen.getByText('135 LT')).toBeTruthy();
  expect(screen.getAllByText('0 LT')).toHaveLength(3);
  expect(screen.queryByText('91 LT')).toBeNull();
});

test('only submits once per turn, reveals the server answer and asks before forfeiting', () => {
  const match = room();
  mockState = { match, phase: 'playing', room: match };
  const update = showGame();
  fireEvent.press(screen.getByText('Bắt đầu tìm người'));
  expect(screen.getByText('Câu 1/4')).toBeTruthy();
  expect(screen.getByText('Lượt của bạn (1/2)')).toBeTruthy();
  fireEvent.press(screen.getByText('Trà'));
  fireEvent.press(screen.getByText('Nước'));
  expect(mockAnswer).toHaveBeenCalledTimes(1);
  expect(mockAnswer).toHaveBeenCalledWith(4, 'tea');
  const answer = {
    ...match,
    correct: false,
    correctOptionId: 'water',
    optionId: 'tea',
    questionId: 4,
    stage: 'reveal' as const,
    userId: 1,
  };
  update({ lastAnswer: answer, match, phase: 'playing', room: answer });
  expect(screen.getByLabelText(/Nước Đáp án đúng/)).toBeTruthy();
  expect(screen.getByLabelText(/Trà Đáp án sai/)).toBeTruthy();
  update({
    lastAnswer: answer,
    match,
    phase: 'playing',
    room: { ...match, index: 1, turnUserId: 2 },
  });
  fireEvent.press(screen.getByText('Nước'));
  expect(mockAnswer).toHaveBeenCalledTimes(1);
  update({
    lastAnswer: answer,
    match,
    phase: 'playing',
    room: { ...match, index: 2 },
  });
  fireEvent.press(screen.getByText('Nước'));
  expect(mockAnswer).toHaveBeenLastCalledWith(2, 'water');
  fireEvent.press(screen.getByLabelText('Quay lại'));
  expect(mockConfirm).toHaveBeenCalledTimes(1);
  expect(screen.getByText('Câu 3/4')).toBeTruthy();
});

test.each([
  [1, 'BẠN THẮNG'],
  [2, 'BẠN THUA'],
  // eslint-disable-next-line unicorn/no-null -- PK uses a null winnerId for a draw.
  [null, 'HÒA NHAU'],
] as const)(
  'uses server winner %s and the confirmed stone grant even for equal scores',
  async (winnerId, label) => {
    const match = room();
    const result = {
      ...match,
      durationInSeconds: 23,
      reason: 'completed' as const,
      rewards: [
        {
          currentExp: 0,
          expAwarded: 0,
          level: 2,
          spiritStonesAwarded: 9,
          totalExp: 215,
          userId: 1,
        },
      ],
      roomId: 'finished',
      stage: 'finished' as const,
      winnerId,
    };
    mockState = { match, phase: 'finished', result, room: result };
    showGame();
    fireEvent.press(screen.getByText('Bắt đầu tìm người'));
    expect(screen.getByText(label)).toBeTruthy();
    expect(screen.getByText('+9 LT')).toBeTruthy();
    expect(screen.queryByText(/\+\d+ EXP/)).toBeNull();
    await waitFor(() => {
      expect(screen.getByText('Về sảnh trò chơi')).toBeEnabled();
    });
    fireEvent.press(screen.getByText('Về sảnh trò chơi'));
    expect(screen.getByText('Bắt đầu tìm người')).toBeTruthy();
  },
);

test('requires ready confirmation and prevents submitting after the deadline', async () => {
  const match = room();
  mockState = {
    match,
    phase: 'matched',
    room: { ...match, readyUserIds: [], stage: 'waiting' },
  };
  const update = showGame();
  fireEvent.press(screen.getByText('Bắt đầu tìm người'));
  fireEvent.press(screen.getByText('Sẵn sàng vào trận'));
  await waitFor(() => {
    expect(mockReady).toHaveBeenCalledTimes(1);
  });
  update({
    match,
    phase: 'playing',
    room: { ...match, deadline: Date.now() - 1 },
  });
  fireEvent.press(screen.getByText('Trà'));
  expect(mockAnswer).not.toHaveBeenCalled();
});

test('rematches from the results and allows cancelling a new search', async () => {
  const match = room();
  const result = {
    ...match,
    durationInSeconds: 23,
    reason: 'completed' as const,
    stage: 'finished' as const,
    winnerId: 2,
  };
  mockState = { match, phase: 'finished', result, room: result };
  showGame();
  fireEvent.press(screen.getByText('Bắt đầu tìm người'));
  await waitFor(() => {
    expect(screen.getByText('Đấu ván nữa')).toBeEnabled();
  });
  mockState = { hskLevel: 1, phase: 'searching' };
  fireEvent.press(screen.getByText('Đấu ván nữa'));
  expect(screen.getByText('Đang tìm đối thủ')).toBeTruthy();
  fireEvent.press(screen.getByText('Dừng tìm kiếm'));
  expect(screen.getByText('Lịch sử thi đấu')).toBeTruthy();
});

test('uses the server clock offset and stops accepting answers at the exact turn deadline', () => {
  jest.useFakeTimers();
  try {
    const match = room();
    const clockOffsetMs = 750;
    mockState = { clockOffsetMs, match, phase: 'playing', room: match };
    showGame();
    fireEvent.press(screen.getByText('Bắt đầu tìm người'));
    act(() => {
      jest.advanceTimersByTime(turnTimeMs - clockOffsetMs - 1);
    });
    expect(screen.getByText('Trà')).toBeEnabled();
    act(() => {
      jest.advanceTimersByTime(1);
    });
    fireEvent.press(screen.getByText('Trà'));
    expect(mockAnswer).not.toHaveBeenCalled();
  } finally {
    screen.unmount();
    jest.useRealTimers();
  }
});
