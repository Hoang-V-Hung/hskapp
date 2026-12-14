import { useEffect, useState } from 'react';

import { AppAlert } from '@/services/feedback/appAlert';
import { vocabularyApi } from '@/services/vocabulary';

import { orderWritingWords } from './flashcardSession';

export type WritingPracticeWord = {
  character: string;
  id: string;
  meaning: string;
  pinyin: string;
};

export function useWritingWords(
  hskLevel: number,
  topic: string,
  onLoaded: (words: WritingPracticeWord[]) => void,
  wordOrder?: string[],
) {
  const [words, setWords] = useState<WritingPracticeWord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setIsLoading(true);
      try {
        const vocabulary = await vocabularyApi.getAllForPractice({
          hskLevel,
          topic,
        });
        if (cancelled) return;
        const items = vocabulary.map(({ hanzi, id, meaning, pinyin }) => ({
          character: hanzi,
          id: String(id),
          meaning,
          pinyin,
        }));
        const ordered = wordOrder?.length
          ? orderWritingWords(items, wordOrder)
          : items;
        setWords(ordered);
        onLoaded(ordered);
      } catch {
        if (cancelled) return;
        setWords([]);
        AppAlert.error(
          'Không thể tải từ vựng',
          'Vui lòng kiểm tra kết nối và mở lại bài luyện.',
        );
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [hskLevel, topic, wordOrder, onLoaded]);
  return { isLoading, words };
}
