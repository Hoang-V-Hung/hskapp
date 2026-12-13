import type { PkMatch, PkMatchingState } from '@/services/game/pkMatchmaking';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { createMMKV } from 'react-native-mmkv';

import { ThemeProvider } from '@/theme';

import { GameContent } from './Game';

const mockPlayerExp = 91;
const mockLeadingExp = 100;
const turnTimeMs = 10_000;
const mockAnswer = jest.fn();
const mockReady = jest.fn();
const mockConfirm = jest.fn();
let mockState: PkMatchingState;
let mockPartial = false;

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual<typeof import('@react-navigation/native')>(
    '@react-navigation/native',
  ),
  useFocusEffect: jest.fn(),
  useIsFocused: () => true,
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
    data: { currentHskLevel: 1, fullName: 'Mai', id: 1, level: 2 },
  }),
}));
jest.mock('@/services/feedback/appAlert', () => ({
  AppAlert: {
    confirm: (...arguments_: unknown[]) => {
      mockConfirm(...arguments_);
    },
  },
}));
jest.mock('@/services/offline/store', () => ({ isOffline: () => false }));
jest.mock('@/services/game/usePkGame', () => ({
  usePkGame: () => ({ answer: mockAnswer, ready: mockReady, state: mockState }),
}));
jest.mock('@/services/leaderboard', () => ({
  getTotalExperience: () => mockPlayerExp,
  useExperienceLeaderboard: () => ({
    data: {
      hasAuthoritativeRanks: !mockPartial,
      isComplete: !mockPartial,
      leaderboard: ['Ân', 'Mai', 'Vân', 'Phương'].map((fullName, index) => ({
        fullName,
        id: index + 2,
        level: 2,
        rank: mockPartial ? undefined : index + 1,
        totalExp: mockLeadingExp - index,
      })),
    },
  }),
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
  mockPartial = false;
  mockState = { phase: 'connecting' };
});

test('shows EXP, pages through real history and keeps the selected page when returning from the leaderboard', () => {
  showGame();
  expect(screen.getByText('91 EXP')).toBeTruthy();
  expect(screen.getByText('Trận 4')).toBeTruthy();
  fireEvent.press(screen.getByLabelText('Trang sau'));
  expect(screen.getByText('Trận 3')).toBeTruthy();
  expect(screen.getByText('Hòa')).toBeTruthy();
  fireEvent.press(screen.getByText('Xem bảng xếp hạng'));
  expect(screen.getByText('Ân')).toBeTruthy();
  expect(screen.getByText('Phương')).toBeTruthy();
  fireEvent.press(screen.getByLabelText('Quay lại'));
  expect(screen.getByText('Trang 2/2')).toBeTruthy();
  fireEvent.press(screen.getByText('Thông tin luật chơi'));
  expect(screen.getByText('Chế độ thi đấu')).toBeTruthy();
});

test('does not assign podium places to a partial EXP list', () => {
  mockPartial = true;
  showGame();
  fireEvent.press(screen.getByText('Xem bảng xếp hạng'));
  expect(screen.getByText(/Danh sách EXP/)).toBeTruthy();
  expect(screen.getAllByText('—')).toHaveLength(4);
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
  'uses server winner %s and personal EXP even for equal scores',
  async (winnerId, label) => {
    const match = room();
    const result = {
      ...match,
      durationInSeconds: 23,
      reason: 'completed' as const,
      rewards: [
        { currentExp: 15, expAwarded: 15, level: 2, totalExp: 215, userId: 1 },
      ],
      roomId: 'finished',
      stage: 'finished' as const,
      winnerId,
    };
    mockState = { match, phase: 'finished', result, room: result };
    showGame();
    fireEvent.press(screen.getByText('Bắt đầu tìm người'));
    expect(screen.getByText(label)).toBeTruthy();
    expect(screen.getByText('+15 EXP')).toBeTruthy();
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
