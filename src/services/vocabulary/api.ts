import { educationApi } from '../education/api';
import { instance } from '../instance';
import { loadLesson } from '../offline/cache';
import { isOffline } from '../offline/store';
import { listSearchParameters, loadAllPages } from '../pagination';
import {
  PaginatedVocabulary,
  TopicCounts,
  Vocabulary,
  VocabularyQueryParams,
} from './types';

export const vocabularyApi = {
  getAllForPractice: async (
    params: Pick<VocabularyQueryParams, 'hskLevel' | 'topic'>,
    signal?: AbortSignal,
  ): Promise<Vocabulary[]> => {
    const load = () =>
      loadAllPages((page) =>
        vocabularyApi.getVocabularies({ ...params, ...page }, signal),
      );
    return params.topic
      ? loadLesson(
          `vocabulary-topic:${JSON.stringify([params.hskLevel, params.topic])}`,
          load,
          (words) => words.length > 0,
        )
      : load();
  },

  getById: async (id: number): Promise<Vocabulary> => {
    return instance.get(`vocabulary/${id}`).json<Vocabulary>();
  },

  getTopicCounts: async (): Promise<TopicCounts> => {
    return instance.get('vocabulary/topic-counts').json<TopicCounts>();
  },

  getTopicsForWriting: async (
    hskLevel: number,
    signal?: AbortSignal,
  ): Promise<Array<{ id: string; title: string; wordCount: number }>> => {
    const metadata = await educationApi.getTopics(hskLevel, signal);
    const topics = metadata.filter(
      (topic) =>
        topic.hskLevel === hskLevel &&
        (/^HSK\d+-L\d+$/i.test(topic.topicKey) ||
          /^\s*Bài\s*\d+/i.test(topic.titleVi)),
    );
    if (topics.length === 0) return [];
    // Offline totals must reflect the words on this device, not the entire catalogue.
    const countLocally =
      isOffline() ||
      topics.some(
        ({ vocabularyCount }) =>
          !Number.isSafeInteger(vocabularyCount) || vocabularyCount < 0,
      );
    const counts = new Map<string, number>();
    if (countLocally) {
      const words = await vocabularyApi.getAllForPractice({ hskLevel }, signal);
      for (const { topic } of words) {
        if (topic) counts.set(topic, (counts.get(topic) ?? 0) + 1);
      }
    }
    return topics.flatMap(({ titleVi, topicKey, vocabularyCount }) => {
      const wordCount = countLocally
        ? (counts.get(topicKey) ?? 0)
        : vocabularyCount;
      return wordCount > 0 ? [{ id: topicKey, title: titleVi, wordCount }] : [];
    });
  },

  getVocabularies: async (
    params?: VocabularyQueryParams,
    signal?: AbortSignal,
  ): Promise<PaginatedVocabulary> => {
    const searchParams = listSearchParameters(params, ['topic']);

    return instance
      .get('vocabulary', {
        searchParams,
        signal,
      })
      .json<PaginatedVocabulary>();
  },
};
