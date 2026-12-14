import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { createMMKV } from 'react-native-mmkv';

import { ThemeProvider } from '@/theme';

import { educationApi } from '@/services/education/api';

import { LearningArt } from './components/LearningArt';
import { EducationContent } from './Education';
import { SkillArtwork } from './Skills/components/SkillArtwork';

const mockExamList = jest.fn<undefined, [unknown]>();
const mockListening = jest.fn<undefined, [unknown]>();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual<typeof import('@react-navigation/native')>(
    '@react-navigation/native',
  ),
  useScrollToTop: jest.fn(),
}));
jest.mock('@/navigation/useScreenBackHandler', () => ({
  useScreenBackHandler: jest.fn(),
}));
jest.mock('@/services/offline/sync', () => ({ savedResults: () => ({}) }));
jest.mock('@/services/education/api', () => ({
  educationApi: {
    getPracticeSetSummaries: jest.fn((skill: string, hskLevel: number) =>
      Promise.resolve(
        hskLevel === 3
          ? []
          : [1, 2].map((id) => ({
              groupedExerciseCount: 0,
              hskLevel,
              id,
              questionCount: 8,
              skill,
              sourceKind: 'textbook',
              title: `HSK ${hskLevel} · Bài ${id}`,
            })),
      ),
    ),
    getTopicsForSkill: () =>
      Promise.resolve([
        {
          hskLevel: 1,
          questionCount: 8,
          sourceKind: 'textbook',
          titleVi: 'Hội thoại',
          topicKey: 'conversation',
        },
      ]),
  },
}));
jest.mock('@/services/vocabulary/api', () => ({
  vocabularyApi: {
    getTopicsForWriting: () =>
      Promise.resolve([{ id: 'writing', title: 'Nét cơ bản', wordCount: 5 }]),
  },
}));
jest.mock('@/services/feedback/appAlert', () => ({
  AppAlert: { error: jest.fn() },
}));
jest.mock('./Exams/Hsk/HskExamListView', () => ({
  HskExamListView: (props: unknown) => {
    mockExamList(props);
  },
}));
jest.mock('./Exams/Hsk/HskExamTestView', () => ({}));
jest.mock('./Exams/Hsk/HskExamResultView', () => ({}));
jest.mock('./Skills/Listening/ListeningPracticeView', () => ({
  ListeningPracticeView: (props: unknown) => {
    mockListening(props);
  },
}));
jest.mock('./Skills/Listening/ListeningPracticeResultView', () => ({}));
jest.mock('./Skills/Reading/ReadingPracticeView', () => ({}));
jest.mock('./Skills/Reading/ReadingPracticeResultView', () => ({}));
jest.mock('./Skills/Speaking/SpeakingPracticeView', () => ({}));
jest.mock('./Skills/Speaking/SpeakingPracticeResultView', () => ({}));
jest.mock('./Skills/Writing/WritingPracticeView', () => ({}));
jest.mock('./Skills/Writing/WritingPracticeFlashcardView', () => ({}));
jest.mock('./Skills/Writing/WritingPracticeResultView', () => ({}));

function showMenu() {
  render(
    <ThemeProvider storage={createMMKV()}>
      <EducationContent route={{}} />
    </ThemeProvider>,
  );
}

test('opens the four skill setups and returns to the last selection', async () => {
  showMenu();
  expect(screen.getByText('Chọn kỹ năng')).toBeTruthy();
  expect(
    screen
      .UNSAFE_getAllByType(SkillArtwork)
      .map((node) => (node.props as { skillId: string }).skillId),
  ).toEqual(['NGHE', 'NOI', 'DOC', 'VIET']);
  expect(
    screen.getByRole('tab', { name: 'Luyện tập kỹ năng', selected: true }),
  ).toBeTruthy();
  for (const [skill, topic, banner] of [
    ['Nghe', 'HSK 1 · Bài 1', 'listening'],
    ['Nói', 'Hội thoại', 'speaking'],
    ['Đọc', 'HSK 1 · Bài 1', 'reading'],
    ['Viết', '5 từ luyện viết', 'writing'],
  ]) {
    fireEvent.press(screen.getByRole('button', { name: 'Kỹ năng ' + skill }));
    expect(await screen.findByText(topic)).toBeTruthy();
    expect(screen.UNSAFE_getByType(LearningArt).props).toMatchObject({
      art: banner,
    });
    expect(
      screen.getByText('Bắt đầu luyện ' + skill.toLowerCase()),
    ).toBeEnabled();
    fireEvent.press(screen.getByRole('button', { name: 'Quay lại' }));
    expect(
      screen.getByRole('button', { name: 'Kỹ năng ' + skill, selected: true }),
    ).toBeTruthy();
  }
});

test('disables an empty level and opens the chosen listening set', async () => {
  showMenu();
  fireEvent.press(screen.getByText('Kỹ năng Nghe'));
  await screen.findByText('HSK 1 · Bài 1');
  expect(screen.getByText('Nghe audio và luyện tập theo bài.')).toBeTruthy();
  fireEvent.press(screen.getByText('HSK 3'));
  expect(screen.getByText('Bắt đầu luyện nghe')).toBeDisabled();
  fireEvent.press(screen.getByText('HSK 2'));
  fireEvent.press(await screen.findByText('HSK 2 · Bài 1'));
  fireEvent.press(screen.getByText('HSK 2 · Bài 2'));
  fireEvent.press(screen.getByText('Bắt đầu luyện nghe'));
  expect(mockListening).toHaveBeenCalledWith(
    expect.objectContaining({ hskLevel: 2, practiceSetId: 2 }),
  );
});

test('offers six levels and routes to the selected exam list', () => {
  showMenu();
  fireEvent.press(screen.getByRole('tab', { name: 'Đề thi HSK' }));
  expect(screen.getAllByRole('button', { name: /HSK \d,/ })).toHaveLength(6);
  fireEvent.press(screen.getByText('HSK 6'));
  expect(mockExamList).toHaveBeenCalledWith(
    expect.objectContaining({ hskLevel: 6 }),
  );
});

test('keeps the new level when the previous list arrives late', async () => {
  let finishFirst: (() => void) | undefined;
  const loadSets = jest.mocked(educationApi.getPracticeSetSummaries);
  loadSets.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finishFirst = () => {
          resolve([]);
        };
      }),
  );
  showMenu();
  fireEvent.press(screen.getByText('Kỹ năng Đọc'));
  const initialRequest = loadSets.mock.calls.at(-1)?.[2];
  expect(initialRequest?.aborted).toBe(false);
  fireEvent.press(screen.getByText('HSK 2'));
  expect(initialRequest?.aborted).toBe(true);
  await screen.findByText('HSK 2 · Bài 1');
  await act(async () => {
    finishFirst?.();
    await Promise.resolve();
  });
  expect(screen.getByText('HSK 2 · Bài 1')).toBeTruthy();
  expect(screen.getByText('Bắt đầu luyện đọc')).toBeEnabled();
});
