import type { ListQuery, PaginatedResponse } from '../pagination';

import { BackendQuestion } from '../education/types';

export interface BackendExamSectionQuestion {
  sectionId: number;
  questionId: number;
  order: number;
  question?: BackendQuestion;
}

export interface BackendExamSection {
  id: number;
  examId: number;
  title: string;
  order: number;
  audioUrl?: string | null;
  skill?: BackendQuestion['skill'];
  skills?: BackendQuestion['skill'][];
  questionCount?: number;
  sectionQuestions?: BackendExamSectionQuestion[];
}

export interface ExamAccess {
  hasCompanionAccess?: boolean;
  canAttempt: boolean;
  isFree: boolean;
  isPurchased: boolean;
  price: number;
  currency: 'VND';
}

export interface BackendExam {
  id: number;
  title: string;
  description?: string | null;
  hskLevel: number;
  sections?: BackendExamSection[];
  totalQuestions?: number;
  access?: ExamAccess;
  createdAt?: string;
  updatedAt?: string;
}

export type ExamQueryParams = ListQuery;

export type PaginatedExams = PaginatedResponse<BackendExam>;
