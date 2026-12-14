import type {
  ExamResult,
  SpeakingPracticeResult,
  SpeakingReview,
} from './types';
import type { ComponentProps, ReactElement } from 'react';

import {
  act,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react-native';
import { Modal } from 'react-native';
import { createMMKV } from 'react-native-mmkv';

import { ThemeProvider } from '@/theme';

import { HskExamResultView } from './Exams/Hsk/HskExamResultView';
import { HskExamTestView } from './Exams/Hsk/HskExamTestView';
import { ReadingPracticeResultView } from './Skills/Reading/ReadingPracticeResultView';
import { ReadingPracticeView } from './Skills/Reading/ReadingPracticeView';
import { SpeakingPracticeResultView } from './Skills/Speaking/SpeakingPracticeResultView';
import { SpeakingPracticeView } from './Skills/Speaking/SpeakingPracticeView';
import { WritingPracticeFlashcardView } from './Skills/Writing/WritingPracticeFlashcardView';
import { WritingPracticeResultView } from './Skills/Writing/WritingPracticeResultView';
import { WritingPracticeView } from './Skills/Writing/WritingPracticeView';

const mockClear = jest.fn();
const mockDraft = jest.fn(() => ({}));
const mockTimeLeft = 120;
const mockSeconds = 15;
const mockTimer = jest.fn(() => mockTimeLeft);
const mockOpen = jest.fn<Promise<unknown>, []>();
const mockSpeech = jest.fn();
const mockWords = [
  { hanzi: '水', id: 1, meaning: 'Nước', pinyin: 'shuǐ' },
  { hanzi: '山', id: 2, meaning: 'Núi', pinyin: 'shān' },
];
jest.mock('@/navigation/useScreenBackHandler', () => ({
  useScreenBackHandler: jest.fn(),
}));
jest.mock('@/navigation/useReducedMotion', () => ({
  useReducedMotion: () => true,
}));
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual<typeof import('@react-navigation/native')>(
    '@react-navigation/native',
  ),
  useFocusEffect: jest.fn(),
  useIsFocused: () => true,
}));
jest.mock('@/services/feedback/appAlert', () => ({
  AppAlert: { confirm: jest.fn(), error: jest.fn(), warning: jest.fn() },
}));
jest.mock('@/services/education/api', () => ({
  educationApi: {
    getPracticeQuestions: () =>
      mockWords.map(({ id, ...payload }) => ({ question: { id, payload } })),
    openPracticeSet: () => mockOpen(),
  },
}));
jest.mock('@/services/vocabulary', () => ({
  vocabularyApi: { getAllForPractice: () => mockWords },
}));
jest.mock('@/services/analytics/recording', () => ({
  recordVocabularyProgress: jest.fn(),
}));
jest.mock('@/services/education/pronunciation', () => ({
  assessPronunciation: () => ({
    feedback: 'Phát âm tốt',
    score: 82,
    words: [],
  }),
}));
jest.mock('@/services/audio/VoiceRecorder', () => {
  const { forwardRef, useImperativeHandle } =
    jest.requireActual<typeof import('react')>('react');
  return {
    VoiceRecorder: forwardRef(
      ({ onEvent }: { onEvent: (value: unknown) => void }, reference) => {
        useImperativeHandle(reference, () => ({
          cancel: jest.fn(),
          exportAudio: () => ({}),
        }));
        mockSpeech.mockImplementation(onEvent);
        return undefined;
      },
    ),
  };
});
jest.mock('./Skills/Writing/writingDocument', () => ({}));
jest.mock('./Skills/Writing/writingCharData', () => ({
  PRELOADED_CHAR_DATA: {},
}));
jest.mock('react-native-webview', () => ({ WebView: 'WebView' }));
jest.mock('@/services/exams/api', () => ({
  examsApi: { openExam: () => mockOpen() },
}));
jest.mock('@/services/offline/useOffline', () => ({ useOffline: jest.fn() }));
jest.mock('@/services/offline/sync', () => ({
  confirmedLearningResult: (result: unknown) => result,
}));
jest.mock('@/hooks/useStudyTimer', () => ({
  useStudyTimer: () => ({
    markActivity: jest.fn(),
    takeSeconds: () => mockSeconds,
  }),
}));
jest.mock('@/services/offline/transport', () => ({
  OfflineUnavailableError: Error,
}));
jest.mock('@/services/offline/drafts', () => ({
  clearLearningDraft: (key: string) => {
    mockClear(key);
  },
  readLearningDraft: () => mockDraft(),
  remainingExamSeconds: () => mockTimer(),
  useLearningDraft: jest.fn(),
}));
jest.mock('@/services/media', () => ({
  imageSource: (uri: string) => ({ uri }),
  resolveMediaUrl: (uri?: string) => uri,
}));
jest.mock('@/services/audio/AudioProvider', () => ({
  audioTime: String,
  useAudioPlayback: () => ({
    duration: 40,
    position: 10,
    progress: 25,
    stop: jest.fn(),
    toggle: jest.fn(),
  }),
}));

function finish(label = 'Hoàn thành') {
  fireEvent.press(screen.getAllByRole('button', { name: label })[0]);
  const dialog = screen
    .UNSAFE_getAllByType(Modal)
    .find((modal) => (modal.props as { visible: boolean }).visible);
  if (!dialog) throw new Error('Missing confirmation');
  fireEvent.press(within(dialog).getByText(label));
}
function show(element: ReactElement) {
  render(<ThemeProvider storage={createMMKV()}>{element}</ThemeProvider>);
}
const practice = { hskLevel: 1, onBack: jest.fn(), topic: 'a' };
const actions = { onBackToSetup: jest.fn(), onRetake: jest.fn() };
const reading = {
  correctAnswer: { optionId: 'A' },
  id: 1,
  payload: {
    instruction: 'Chọn từ.',
    options: ['朋友', '猫'],
    sentence: '他是我的…',
  },
  skill: 'READING',
  type: 'MULTIPLE_CHOICE',
};
const exam = {
  access: { canAttempt: true },
  hskLevel: 1,
  id: 9,
  sections: [
    {
      order: 1,
      sectionQuestions: [
        {
          order: 1,
          question: {
            ...reading,
            payload: { ...reading.payload, audioUrl: 'sample' },
            skill: 'LISTENING',
          },
        },
        {
          order: 2,
          question: {
            ...reading,
            id: 2,
            payload: { ...reading.payload, audioUrl: 'sample' },
            skill: 'LISTENING',
          },
        },
        {
          order: 3,
          question: {
            correctAnswer: { answer: '我爱你' },
            id: 3,
            payload: { words: ['我', '爱', '你'] },
            skill: 'WRITING',
          },
        },
      ],
    },
  ],
};
test('reading counts manual answers separately from graded choices, with review filters', async () => {
  mockOpen.mockResolvedValueOnce({
    hskLevel: 1,
    practiceSetQuestions: [
      { order: 1, question: reading },
      {
        order: 2,
        question: {
          id: 2,
          payload: {
            sentence: 'Điền từ theo hình.',
            templateId: 'read-guided-practice',
          },
        },
      },
    ],
    skill: 'READING',
  });
  const submit = jest.fn<
    undefined,
    [
      Omit<
        ComponentProps<typeof ReadingPracticeResultView>,
        keyof typeof actions
      >,
    ]
  >();
  show(
    <ReadingPracticeView {...practice} onSubmit={submit} practiceSetId={5} />,
  );
  await screen.findByText('0/2 mục đã làm');
  fireEvent.press(screen.getByLabelText('Đánh dấu câu 1'));
  expect(screen.getByLabelText('Bỏ đánh dấu câu 1')).toBeTruthy();
  fireEvent.press(screen.getByLabelText('Đáp án B câu 1'));
  fireEvent.changeText(
    screen.getByLabelText('Câu trả lời cho các mục trong hình'),
    '你好',
  );
  expect(screen.getByText('2/2 mục đã làm')).toBeTruthy();
  const field = screen.getByLabelText('Câu trả lời cho các mục trong hình');
  fireEvent.changeText(field, '  ');
  expect(screen.getByText('1/2 mục đã làm')).toBeTruthy();
  expect(screen.getByLabelText('Bỏ đánh dấu câu 1')).toBeTruthy();
  fireEvent.changeText(field, '你好');
  finish();
  expect(mockClear).toHaveBeenCalledWith('reading:5');
  screen.unmount();
  show(<ReadingPracticeResultView {...submit.mock.calls[0][0]} {...actions} />);
  expect(screen.getByText('Đúng 0/1 câu trắc nghiệm · 0%')).toBeTruthy();
  expect(screen.getByText('A · 朋友')).toBeTruthy();
  expect(screen.getByText(/Bạn trả lời: 你好/)).toBeTruthy();
  fireEvent.press(screen.getByText('Sai hoặc bỏ trống (1)'));
  expect(screen.queryByText(/Bạn trả lời: 你好/)).toBeNull();
});
test('speaking keeps the recording count separate from the graded score and reviews skipped prompts', async () => {
  const submit = jest.fn<
    undefined,
    [SpeakingPracticeResult, SpeakingReview[]]
  >();
  show(<SpeakingPracticeView {...practice} onSubmit={submit} />);
  await screen.findByText('0/2 câu đã ghi âm');
  expect(screen.getByLabelText('Bắt đầu ghi âm')).toBeTruthy();
  finish();
  const [result, review] = submit.mock.calls[0];
  expect(result.score).toBeNull();
  expect(review).toHaveLength(2);
  expect(result).not.toHaveProperty('review');
  screen.unmount();
  show(
    <SpeakingPracticeResultView
      result={{
        ...result,
        gradedCount: 1,
        recordedCount: 2,
        review: [
          { ...review[0], recorded: true, score: 82 },
          { ...review[1], recorded: true },
        ],
        score: 82,
      }}
      {...actions}
    />,
  );
  expect(screen.getByText('2/2 câu đã ghi âm')).toBeTruthy();
  expect(screen.getByText('Điểm trung bình 82/100')).toBeTruthy();
  expect(screen.getByText('Chưa chấm được')).toBeTruthy();
});
test('flashcards move from review to writing with difficult words first', async () => {
  const next = jest.fn();
  show(
    <WritingPracticeFlashcardView {...practice} onFinishFlashcards={next} />,
  );
  fireEvent.press(await screen.findByText('水'));
  fireEvent.press(screen.getByText('Đã nhớ'));
  fireEvent.press(screen.getByText('山'));
  fireEvent.press(screen.getByText('Chưa nhớ'));
  expect(screen.getByText('Ôn lại từ chưa nhớ')).toBeTruthy();
  fireEvent.press(screen.getByText('山'));
  fireEvent.press(screen.getByText('Đã nhớ'));
  fireEvent.press(screen.getByText('Tập viết ngay'));
  expect(next).toHaveBeenCalledWith(['2', '1']);
});
test('writing restores completed words and filters only the unfinished words', async () => {
  mockDraft.mockReturnValue({ statuses: { 1: 'done' } });
  const submit = jest.fn<
    undefined,
    [
      Omit<
        ComponentProps<typeof WritingPracticeResultView>,
        keyof typeof actions
      >,
    ]
  >();
  show(<WritingPracticeView {...practice} onSubmit={submit} />);
  await screen.findByText('1/2 từ đã viết');
  fireEvent.press(screen.getByText('Từ tiếp'));
  expect(screen.getByText('Núi')).toBeTruthy();
  finish();
  screen.unmount();
  show(<WritingPracticeResultView {...submit.mock.calls[0][0]} {...actions} />);
  expect(screen.getByText('Hoàn thành 50% bài luyện')).toBeTruthy();
  fireEvent.press(screen.getByText('Chưa viết (1)'));
  expect(screen.getByText('2. 山')).toBeTruthy();
  expect(screen.queryByText('1. 水')).toBeNull();
  mockDraft.mockReturnValue({});
});
test('HSK shares audio, supports writing, submits and shows read-only review without the timer', async () => {
  mockOpen.mockResolvedValue(exam);
  const submit = jest.fn<undefined, [ExamResult]>();
  const props = { durationMin: 40, examId: '9', onBack: jest.fn() };
  show(<HskExamTestView {...props} onSubmit={submit} />);
  await screen.findByText('0/3 câu đã làm');
  expect(screen.getByText('02:00')).toBeTruthy();
  expect(screen.getAllByText('Audio dùng chung · Câu 1–2')).toHaveLength(1);
  fireEvent.press(screen.getByLabelText('Đáp án A câu 1'));
  fireEvent.press(screen.getByText('我'));
  fireEvent.press(screen.getByText('爱'));
  fireEvent.press(screen.getByText('你'));
  expect(screen.getByText('2/3 câu đã làm')).toBeTruthy();
  expect(screen.queryByText('Đáp án mẫu')).toBeNull();
  finish('Nộp bài');
  const result = submit.mock.calls[0][0];
  expect(result).toMatchObject({
    answers: { 1: 'A', 3: '我 爱 你' },
    correctCount: 2,
    gradedCount: 3,
    score: 67,
  });
  const onReview = jest.fn();
  screen.unmount();
  show(
    <HskExamResultView
      hskLevel={1}
      onBack={props.onBack}
      onRetake={jest.fn()}
      onReview={onReview}
      result={{ ...result, localAttemptId: 'draft' }}
    />,
  );
  expect(screen.getByText(/chờ máy chủ xác nhận/)).toBeTruthy();
  fireEvent.press(screen.getByText('Sai hoặc bỏ trống (1)'));
  expect(screen.getByLabelText('Câu 2, Chưa trả lời')).toBeTruthy();
  expect(screen.queryByLabelText('Câu 1, Đúng')).toBeNull();
  fireEvent.press(screen.getByText('Xem lại chi tiết bài làm'));
  expect(onReview).toHaveBeenCalledTimes(1);
  screen.unmount();
  show(
    <HskExamTestView
      {...props}
      isReviewMode
      reviewAnswers={result.answers}
      reviewQuestions={result.questions}
    />,
  );
  expect(await screen.findByText('Khớp đáp án mẫu')).toBeTruthy();
  expect(screen.getByLabelText('Đáp án A câu 1')).toBeDisabled();
  expect(screen.getByText('我爱你')).toBeTruthy();
  expect(screen.queryByText('02:00')).toBeNull();
  expect(screen.queryByLabelText('Câu trả lời viết câu 3')).toBeNull();
});
test('an expired exam submits once even when the page rerenders', async () => {
  mockOpen.mockResolvedValue(exam);
  mockTimer.mockReturnValue(0);
  const submit = jest.fn();
  show(
    <HskExamTestView
      durationMin={40}
      examId="9"
      onBack={jest.fn()}
      onSubmit={submit}
    />,
  );
  await screen.findByText('00:00');
  fireEvent.press(screen.getByLabelText('Đánh dấu câu 1'));
  expect(submit).toHaveBeenCalledTimes(1);
  mockTimer.mockReturnValue(mockTimeLeft);
});

test('speech review includes only display data and scores for the recorded prompts', async () => {
  const submit = jest.fn<
    undefined,
    [SpeakingPracticeResult, SpeakingReview[]]
  >();
  show(<SpeakingPracticeView {...practice} onSubmit={submit} />);
  await screen.findByText('0/2 câu đã ghi âm');
  act(() => {
    mockSpeech({
      bytes: 800,
      durationMs: 1200,
      questionId: '1',
      type: 'saved',
    });
  });
  expect(await screen.findByText('Phát âm tốt')).toBeTruthy();
  expect(screen.getByText('1/2 câu đã ghi âm')).toBeTruthy();
  finish();
  const [result, review] = submit.mock.calls[0];
  expect(result).toMatchObject({ gradedCount: 1, recordedCount: 1, score: 82 });
  expect(result).not.toHaveProperty('review');
  expect(review[0]).toEqual({
    character: '水',
    id: '1',
    meaning: 'Nước',
    pinyin: 'shuǐ',
    recorded: true,
    score: 82,
  });
  screen.unmount();
  show(
    <SpeakingPracticeResultView result={{ ...result, review }} {...actions} />,
  );
  expect(screen.getByText('Chưa ghi âm')).toBeTruthy();
});
test('writing progress follows the active word, completion and reset events', async () => {
  show(<WritingPracticeView {...practice} onSubmit={jest.fn()} />);
  const canvas = await screen.findByLabelText('Khung luyện viết');
  function emit(type: string, wordId: string) {
    fireEvent(canvas, 'message', {
      nativeEvent: {
        data: JSON.stringify({ characterCount: 1, type, wordId }),
      },
    });
  }
  emit('quizComplete', '2');
  expect(screen.getByText('0/2 từ đã viết')).toBeTruthy();
  emit('quizComplete', '1');
  expect(screen.getByText('1/2 từ đã viết')).toBeTruthy();
  emit('wordReset', '1');
  expect(screen.getByText('0/2 từ đã viết')).toBeTruthy();
});
