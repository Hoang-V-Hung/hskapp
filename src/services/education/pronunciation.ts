import { HTTPError } from 'ky';
import { z } from 'zod';
import { instance } from '../instance';
import { isOffline } from '../offline/store';
import type { VoiceRecordingAudio } from '../audio/VoiceRecorder';

const maxScore = 100;
const maxWords = 5000;
const score = z.number().min(0).max(maxScore);
const word = z.object({
  accuracyScore: score.nullable(),
  errorType: z.string(),
  pinyin: z.string().optional(),
  toneScore: score.nullish(),
  word: z.string().min(1),
});
const common = z.object({
  feedback: z.string(),
  locale: z.literal('zh-CN'),
  score,
  words: z.array(word).min(1).max(maxWords),
});
export const assessmentSchema = z.discriminatedUnion('provider', [
  common.extend({
    accuracyScore: score,
    completenessScore: score,
    fluencyScore: score,
    provider: z.literal('azure-speech'),
    recognizedText: z.string(),
  }),
  common.extend({
    accuracyScore: score.nullable(),
    completenessScore: score.nullable(),
    finalScore: score.nullable(),
    fluencyScore: score.nullable(),
    initialScore: score.nullable(),
    provider: z.literal('toneperfect'),
    recognizedText: z.null(),
    toneScore: score.nullable(),
  }),
]);

export type PronunciationAssessment = z.infer<typeof assessmentSchema>;

export async function assessPronunciation(audio: VoiceRecordingAudio, referenceText: string, signal: AbortSignal): Promise<PronunciationAssessment> {
  if (isOffline()) throw new Error('Bạn vẫn có thể ghi âm và nghe lại. Hãy kết nối mạng để chấm phát âm.');
  if (!referenceText.trim()) throw new Error('Câu này chưa có nội dung tiếng Trung để đối chiếu.');
  const form = new FormData();
  // React Native's multipart uploader supports data URIs on Android and iOS.
  // This keeps the WAV in memory and lets the shared client handle JWT refresh.
  form.append('audio', audio as unknown as Blob);
  form.append('referenceText', referenceText.trim());
  try {
    const response = await instance.post('ai/speaking/pronunciation-assessment', {
      body: form, signal, timeout: 45000, retry: 0,
    }).json<unknown>();
    const parsed = assessmentSchema.safeParse(response);
    if (!parsed.success) throw new Error('Kết quả chấm chưa hợp lệ. Vui lòng thử chấm lại.');
    return parsed.data;
  } catch (error) {
    if (signal.aborted) throw error;
    if (error instanceof HTTPError) {
      const data = await error.response.clone().json().catch(() => null) as { message?: unknown } | null;
      if (typeof data?.message === 'string') throw new Error(data.message);
      throw new Error('Không thể chấm phát âm lúc này. Vui lòng thử lại.');
    }
    if (error instanceof Error && error.message && !['Network request failed', 'Failed to fetch'].includes(error.message) && error.name !== 'TimeoutError') throw error;
    throw new Error('Không kết nối được dịch vụ chấm. Bản ghi vẫn còn để nghe lại; bạn có thể thử chấm lại.');
  }
}
