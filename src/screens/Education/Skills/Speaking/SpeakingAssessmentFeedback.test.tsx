/* eslint-disable unicorn/no-null -- TonePerfect returns explicit null for unmeasured fields. */
import { render, screen } from '@testing-library/react-native';
import { createMMKV } from 'react-native-mmkv';

import { ThemeProvider } from '@/theme';

import {
  assessmentSchema,
  assessPronunciation,
} from '@/services/education/pronunciation';
import { instance } from '@/services/instance';

import { SpeakingAssessmentFeedback } from './SpeakingAssessmentFeedback';

jest.mock('@/services/instance', () => ({ instance: { post: jest.fn() } }));
jest.mock('@/services/offline/store', () => ({ isOffline: () => false }));

const mandarin = {
  accuracyScore: 74.6,
  completenessScore: 100,
  feedback: 'Thử đọc rõ hơn 你.',
  finalScore: 93.2,
  fluencyScore: null,
  initialScore: 74.3,
  locale: 'zh-CN',
  provider: 'toneperfect',
  recognizedText: null,
  score: 74.3,
  toneScore: 94,
  words: [
    {
      accuracyScore: 65.6,
      errorType: 'Uncertain',
      pinyin: 'ni3',
      toneScore: 92.8,
      word: '你',
    },
    {
      accuracyScore: 83,
      errorType: 'None',
      pinyin: 'hao3',
      toneScore: 95.2,
      word: '好',
    },
  ],
};
function show(data: unknown) {
  const assessment = assessmentSchema.parse(data);
  render(
    <ThemeProvider storage={createMMKV()}>
      <SpeakingAssessmentFeedback
        assessment={assessment}
        onRetry={jest.fn()}
        pending={false}
      />
    </ThemeProvider>,
  );
}

test('sends only the recording and prompt to the authenticated backend and parses TonePerfect', async () => {
  const audio = {
    name: 'speech.wav',
    type: 'audio/wav',
    uri: 'data:audio/wav;base64,UklGRg==',
  } as const;
  const { signal } = new AbortController();
  const append = jest.spyOn(FormData.prototype, 'append').mockImplementation(() => {});
  jest.mocked(instance.post).mockReturnValueOnce({
    json: async () => mandarin,
  } as ReturnType<typeof instance.post>);
  try {
    const result = await assessPronunciation(audio, ' 你好 ', signal);
    expect(instance.post).toHaveBeenCalledWith(
      'ai/speaking/pronunciation-assessment',
      { body: expect.any(FormData), retry: 0, signal, timeout: 45_000 },
    );
    expect(append.mock.calls).toEqual([
      ['audio', audio],
      ['referenceText', '你好'],
    ]);
    expect(result).toEqual(mandarin);
  } finally {
    append.mockRestore();
  }
});

test('renders Mandarin tones, hides unmeasured fluency, and never treats the reference as recognized speech', () => {
  show(mandarin);
  expect(screen.getByText('Thanh điệu')).toBeTruthy();
  expect(screen.getByText('94/100')).toBeTruthy();
  expect(screen.getByText('Thanh điệu 92.8/100')).toBeTruthy();
  expect(screen.getByText('你 ni3 · 65.6/100')).toBeTruthy();
  expect(screen.getByText('Thanh mẫu')).toBeTruthy();
  expect(screen.getByText('Vận mẫu')).toBeTruthy();
  expect(screen.queryByText('Trôi chảy')).toBeNull();
  expect(screen.queryByText(/Nội dung nhận diện/)).toBeNull();
});

test('shows real zero scores, omissions and unassessed words separately', () => {
  show({
    ...mandarin,
    fluencyScore: 0,
    words: [
      { accuracyScore: 0, errorType: 'Omission', word: '你' },
      { accuracyScore: null, errorType: 'Unassessed', word: '好' },
    ],
  });
  expect(screen.getByText('0/100')).toBeTruthy();
  expect(screen.getByText('你 · Đọc thiếu')).toBeTruthy();
  expect(screen.getByText('好 · Chưa chấm')).toBeTruthy();
});

test('keeps existing Azure results and refuses unknown providers and out of range grades', () => {
  show({
    ...mandarin,
    fluencyScore: 92,
    provider: 'azure-speech',
    recognizedText: '你好',
    words: [{ accuracyScore: 85, errorType: 'None', word: '你好' }],
  });
  expect(screen.getByText('Nội dung nhận diện: 你好')).toBeTruthy();
  expect(screen.queryByText('Thanh điệu')).toBeNull();
  expect(
    assessmentSchema.safeParse({ ...mandarin, provider: 'other' }).success,
  ).toBe(false);
  expect(
    assessmentSchema.safeParse({ ...mandarin, toneScore: 101 }).success,
  ).toBe(false);
});
