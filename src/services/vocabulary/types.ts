import type { ListQuery, PaginatedResponse } from '../pagination';

export interface Vocabulary {
  id: number;
  hanzi: string;
  pinyin: string;
  meaning: string;
  hskLevel: number;
  topic?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export type VocabularyQueryParams = ListQuery & { topic?: string };

export type PaginatedVocabulary = PaginatedResponse<Vocabulary>;
export type TopicCounts = Record<string, number>;
