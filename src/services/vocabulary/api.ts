import { educationApi } from '../education/api';
import { instance } from '../instance';
import { loadLesson } from '../offline/cache';
import { listSearchParameters, loadAllPages } from '../pagination';
import {
  PaginatedVocabulary,
  TopicCounts,
  Vocabulary,
  VocabularyQueryParams,
} from './types';

export const vocabularyApi = {
  getVocabularies: async (
    params?: VocabularyQueryParams,
  ): Promise<PaginatedVocabulary> => {
    const searchParams = listSearchParameters(params, ['topic']);

    return instance
      .get('vocabulary', {
        searchParams,
      })
      .json<PaginatedVocabulary>();
  },

  getTopicCounts: async (): Promise<TopicCounts> => {
    return instance.get('vocabulary/topic-counts').json<TopicCounts>();
  },

  getAllForPractice: async (
    params: Pick<VocabularyQueryParams, 'hskLevel' | 'topic'>,
  ): Promise<Vocabulary[]> => {
    const load = () => loadAllPages((page) =>
      vocabularyApi.getVocabularies({ ...params, ...page }),
    );
    return params.topic
      ? loadLesson(
          `vocabulary-topic:${JSON.stringify([params.hskLevel, params.topic])}`,
          load,
          (words) => words.length > 0,
        )
      : load();
  },

  getTopicsForWriting: async (
    hskLevel: number,
  ): Promise<Array<{ id: string; title: string; wordCount: number }>> => {
    const [metadata, words] = await Promise.all([
      educationApi.getTopics(hskLevel),
      vocabularyApi.getAllForPractice({ hskLevel }),
    ]);
    const counts = new Map<string, number>();
    words.forEach((word) => {
      if (word.topic) counts.set(word.topic, (counts.get(word.topic) ?? 0) + 1);
    });
    return metadata
      .filter(
        (topic) =>
          /^HSK\d+-L\d+$/i.test(topic.topicKey) ||
          /^\s*Bài\s*\d+/i.test(topic.titleVi),
      )
      .flatMap((topic) => {
        const wordCount = counts.get(topic.topicKey) ?? 0;
        return wordCount > 0
          ? [{ id: topic.topicKey, title: topic.titleVi, wordCount }]
          : [];
      });
  },

  getById: async (id: number): Promise<Vocabulary> => {
    return instance.get(`vocabulary/${id}`).json<Vocabulary>();
  },
};
