import type { ListeningSubmission } from './ListeningPracticeResultView';

import {
  act,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react-native';
import { Modal, Text } from 'react-native';
import { createMMKV } from 'react-native-mmkv';

import { ThemeProvider } from '@/theme';

import { ListeningPracticeResultView } from './ListeningPracticeResultView';
import { ListeningPracticeView } from './ListeningPracticeView';

const mockInject = jest.fn<undefined, [string]>();
const mockPlayer = jest.fn<
  undefined,
  [
    {
      onLoadEnd: () => void;
      onMessage: (event: { nativeEvent: { data: string } }) => void;
    },
  ]
>();

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual<typeof import('@react-navigation/native')>(
    '@react-navigation/native',
  ),
  useFocusEffect(effect: React.EffectCallback) {
    jest
      .requireActual<typeof import('react')>('react')
      .useEffect(effect, [effect]);
  },
}));
jest.mock('react-native-webview', () => ({
  WebView(
    props: { ref: React.Ref<unknown> } & Parameters<typeof mockPlayer>[0],
  ) {
    const { useImperativeHandle } =
      jest.requireActual<typeof import('react')>('react');
    useImperativeHandle(props.ref, () => ({ injectJavaScript: mockInject }));
    mockPlayer(props);
  },
}));

const mockSeconds = 56;
const mockOpenSet = jest.fn<Promise<unknown>, [number]>();
const mockSeek = jest.fn();
const mockToggle = jest.fn();
const mockClear = jest.fn<undefined, [string]>();
const mockRead = jest.fn(() => ({}));
jest.mock('@/services/education/api', () => ({
  educationApi: { openPracticeSet: (id: number) => mockOpenSet(id) },
}));
jest.mock('@/navigation/useScreenBackHandler', () => ({
  useScreenBackHandler: jest.fn(),
}));
jest.mock('@/navigation/useReducedMotion', () => ({
  useReducedMotion: () => true,
}));
jest.mock('@/hooks/useStudyTimer', () => ({
  useStudyTimer: () => ({ takeSeconds: () => mockSeconds }),
}));
jest.mock('@/services/feedback/appAlert', () => ({
  AppAlert: { confirm: jest.fn(), error: jest.fn() },
}));
jest.mock('@/services/offline/transport', () => ({
  OfflineUnavailableError: Error,
}));
jest.mock('@/services/offline/drafts', () => ({
  clearLearningDraft: (key: string) => {
    mockClear(key);
  },
  readLearningDraft: () => mockRead(),
  useLearningDraft: jest.fn(),
}));
jest.mock('@/services/media', () => ({
  imageSource: (uri: string) => ({ uri }),
  resolveMediaUrl: (url?: string) => url,
}));
jest.mock('@/services/audio/AudioProvider', () => ({
  audioTime: String,
  useAudioPlayback: () => ({
    duration: 50,
    loading: false,
    playing: false,
    position: 15,
    progress: 30,
    seek: mockSeek,
    toggle: mockToggle,
  }),
}));

const repeat = { instruction: 'Đọc lại từng từ.', templateId: 'listen-repeat' };
const dictate = {
  inputHint: 'Mỗi dòng ghi một từ.',
  instruction: 'Nghe và chép lại.',
  templateId: 'listen-dictation',
};
const multipleChoice = {
  audioUrl: 'track-2',
  instruction: 'Chọn nghĩa đúng.',
  options: ['mưa', 'gió'],
};
function finish(footer = false) {
  const buttons = screen.getAllByRole('button', { name: 'Hoàn thành' });
  fireEvent.press(buttons[footer ? 1 : 0]);
  const dialog = screen
    .UNSAFE_getAllByType(Modal)
    .find((modal) => (modal.props as { visible: boolean }).visible);
  if (!dialog) throw new Error('Missing submit dialog');
  fireEvent.press(within(dialog).getByText('Hoàn thành'));
}

function showPractice(payloads: Record<string, unknown>[]) {
  const submit = jest.fn<undefined, [ListeningSubmission]>();
  mockOpenSet.mockResolvedValueOnce({
    audioUrl: 'track-1',
    hskLevel: 2,
    id: 99,
    practiceSetQuestions: Array.from(
      { length: payloads.length },
      (_, position) => {
        const index = payloads.length - 1 - position;
        const payload = payloads[index];
        return {
          order: index + 1,
          question: {
            correctAnswer:
              payload.templateId === 'listen-dictation'
                ? { answer: '明天' }
                : { optionId: 'B' },
            hskLevel: 2,
            id: index + 1,
            payload,
            skill: 'LISTENING',
            type: 'MULTIPLE_CHOICE',
          },
        };
      },
    ),
    skill: 'LISTENING',
  });
  render(
    <ThemeProvider storage={createMMKV()}>
      <ListeningPracticeView
        hskLevel={2}
        onBack={jest.fn()}
        onSubmit={submit}
        practiceSetId={99}
      />
    </ThemeProvider>,
  );
  return submit;
}

function showResult(result: ListeningSubmission) {
  const retake = jest.fn();
  const back = jest.fn();
  screen.unmount();
  render(
    <ThemeProvider storage={createMMKV()}>
      <ListeningPracticeResultView
        {...result}
        onBackToSetup={back}
        onRetake={retake}
      />
    </ThemeProvider>,
  );
  return { back, retake };
}

test('tracks repeat and dictation, controls shared audio and reveals the key only after submission', async () => {
  const submit = showPractice([repeat, dictate]);
  expect(await screen.findByText('0/2 mục đã làm')).toBeTruthy();
  expect(screen.getByText('Audio dùng chung · Câu 1–2')).toBeTruthy();
  fireEvent.press(screen.getByLabelText(/Phát audio chung/));
  fireEvent.press(screen.getByLabelText(/Lùi 5 giây/));
  fireEvent.press(screen.getByLabelText(/Tiến 5 giây/));
  expect(mockToggle).toHaveBeenCalledTimes(1);
  const offset = 5;
  expect(mockSeek.mock.calls).toEqual([[-offset], [offset]]);
  fireEvent.press(screen.getByLabelText('Đánh dấu câu 1'));
  expect(screen.getByLabelText('Bỏ đánh dấu câu 1')).toBeTruthy();
  expect(screen.getByText('0/2 mục đã làm')).toBeTruthy();
  const checkbox = screen.getByRole('checkbox');
  fireEvent.press(checkbox);
  expect(screen.getByText('1/2 mục đã làm')).toBeTruthy();
  fireEvent.press(checkbox);
  expect(screen.getByText('0/2 mục đã làm')).toBeTruthy();
  const field = screen.getByLabelText('Câu trả lời bài nghe 2');
  fireEvent.changeText(field, '今天');
  fireEvent.changeText(field, '   ');
  expect(screen.getByText('0/2 mục đã làm')).toBeTruthy();
  fireEvent.changeText(field, '今天');
  expect(screen.queryByText('明天')).toBeNull();
  finish(true);
  expect(mockClear).toHaveBeenCalledWith('listening:99');
  const result = submit.mock.calls[0][0];
  expect(result.score).toBeNull();
  expect(result).toMatchObject({
    answers: { 2: '今天' },
    completedCount: 1,
    durationInSeconds: mockSeconds,
    gradedCount: 0,
    totalCount: 2,
  });
  const { back, retake } = showResult(result);
  expect(screen.getByText('Kết quả luyện nghe')).toBeTruthy();
  expect(screen.getByText('1/2 mục đã làm')).toBeTruthy();
  expect(screen.getByText('Chưa đánh dấu hoàn thành')).toBeTruthy();
  expect(screen.getByText(/Bạn trả lời: 今天/)).toBeTruthy();
  expect(screen.getByText('明天')).toBeTruthy();
  fireEvent.press(screen.getByText('Làm lại'));
  fireEvent.press(screen.getByText('Đổi học liệu'));
  fireEvent.press(screen.getByLabelText('Quay lại'));
  expect(retake).toHaveBeenCalledTimes(1);
  expect(back).toHaveBeenCalledTimes(2);
});

test('keeps completion separate from the score for a mixed lesson and reviews every item', async () => {
  const submit = showPractice([repeat, multipleChoice, multipleChoice]);
  await screen.findByText('0/3 mục đã làm');
  fireEvent.press(screen.getByLabelText('Đáp án B câu 2'));
  fireEvent.press(screen.getByLabelText('Đáp án A câu 3'));
  expect(screen.getByText('2/3 mục đã làm')).toBeTruthy();
  finish();
  const result = submit.mock.calls[0][0];
  expect(result).toMatchObject({
    completedCount: 2,
    correctCount: 1,
    gradedCount: 2,
    manualCount: 1,
    score: 50,
  });
  showResult(result);
  expect(screen.getByText('Đúng 1/2 câu trắc nghiệm · 50%')).toBeTruthy();
  expect(screen.getByText('B · gió')).toBeTruthy();
  expect(screen.getAllByText(/^Mục [1-3]/)).toHaveLength(3);
});

test('restores the saved draft and derives shared audio boundaries from a longer lesson', async () => {
  mockRead.mockReturnValueOnce({
    answers: { 1: 'completed', 3: 'completed' },
    bookmarks: { 1: true },
  });
  showPractice(Array.from({ length: 11 }, () => repeat));
  expect(await screen.findByText('2/11 mục đã làm')).toBeTruthy();
  expect(screen.getByText('Audio dùng chung · Câu 1–11')).toBeTruthy();
  expect(screen.getByLabelText('Bỏ đánh dấu câu 1')).toBeTruthy();
  expect(screen.getByRole('progressbar')).toHaveAccessibilityValue({
    max: 11,
    min: 0,
    now: 2,
  });
});

test('opens a lesson image, preserves its question and allows cancelling a partial submission', async () => {
  const submit = showPractice([
    { ...repeat, imageUrl: 'https://example.test/lesson-2.png' },
    dictate,
  ]);
  const zoom = await screen.findByLabelText('Phóng to hình bài tập');
  expect(screen.getByText('Chạm vào hình để phóng to')).toBeTruthy();
  fireEvent.press(zoom);
  expect(screen.getByText('Hình bài tập')).toBeTruthy();
  fireEvent.press(screen.getByLabelText('Đóng hình bài tập'));
  fireEvent.press(screen.getByRole('checkbox'));
  fireEvent.press(screen.getAllByRole('button', { name: 'Hoàn thành' })[0]);
  expect(screen.getByText(/Bạn còn 1 mục chưa làm/)).toBeTruthy();
  fireEvent.press(screen.getByText('Tiếp tục làm bài'));
  expect(submit).not.toHaveBeenCalled();
  expect(screen.getByText('1/2 mục đã làm')).toBeTruthy();
  fireEvent.press(screen.getByLabelText('Danh sách câu hỏi'));
  expect(screen.getByText('Danh sách câu hỏi')).toBeTruthy();
});

test('reviews a fully graded lesson without treating completion as a score', async () => {
  const submit = showPractice([multipleChoice]);
  await screen.findByText('0/1 mục đã làm');
  fireEvent.press(screen.getByLabelText('Đáp án A câu 1'));
  expect(screen.getByRole('progressbar')).toHaveAccessibilityValue({
    max: 1,
    min: 0,
    now: 1,
  });
  finish();
  showResult(submit.mock.calls[0][0]);
  expect(screen.getByText('1/1 mục đã làm')).toBeTruthy();
  expect(screen.getByText('Đúng 0/1 câu trắc nghiệm · 0%')).toBeTruthy();
  expect(screen.queryByText(/không chấm tự động/)).toBeNull();
});

test('loads the audio player on demand and updates only the active track', () => {
  mockPlayer.mockClear();
  mockInject.mockClear();
  const { AudioProvider, useAudioPlayback } = jest.requireActual<
    typeof import('@/services/audio/AudioProvider')
  >('@/services/audio/AudioProvider');
  const renders = jest.fn();
  function Track({ url }: { readonly url: string }) {
    const { position, toggle } = useAudioPlayback(url);
    renders(url);
    return <Text onPress={toggle}>{`${url} ${position}`}</Text>;
  }

  render(
    <AudioProvider>
      <Track url="one" />
      <Track url="two" />
    </AudioProvider>,
  );
  expect(mockPlayer).not.toHaveBeenCalled();
  fireEvent.press(screen.getByText('one 0'));
  const [player] = mockPlayer.mock.calls[0];
  act(() => {
    player.onLoadEnd();
  });
  const script = mockInject.mock.calls[0][0];
  const command = JSON.parse(
    script.slice(script.indexOf('(') + 1, script.indexOf(');')),
  ) as { ownerId: string; url: string };
  expect(command.url).toBe('one');
  const notify = () => {
    player.onMessage({
      nativeEvent: {
        data: JSON.stringify({
          ...command,
          duration: 12,
          playing: true,
          position: 5,
        }),
      },
    });
  };
  renders.mockClear();
  act(notify);
  expect(screen.getByText('one 5')).toBeTruthy();
  expect(renders).not.toHaveBeenCalledWith('two');
  fireEvent.press(screen.getByText('two 0'));
  act(notify);
  expect(screen.getByText('one 0')).toBeTruthy();
});
