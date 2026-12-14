import type { BackendQuestion } from '@/services/education/types';

import { useEffect, useState } from 'react';

import { educationApi } from '@/services/education/api';
import { AppAlert } from '@/services/feedback/appAlert';
import { readLearningDraft, useLearningDraft } from '@/services/offline/drafts';
import { OfflineUnavailableError } from '@/services/offline/transport';

import { useQuestionResponses } from '../components/useQuestionResponses';

export function usePracticeSet<Question extends { id: string }>(
  skill: 'LISTENING' | 'READING',
  hskLevel: number,
  practiceSetId: number,
  transform: (
    question: BackendQuestion,
    index: number,
    audioUrl?: null | string,
  ) => Question,
) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [sourceVersion, setSourceVersion] = useState('');
  const {
    answers,
    bookmarks,
    handleSelectOption,
    handleToggleBookmark,
    restoreResponses,
  } = useQuestionResponses();
  const draftKey = `${skill.toLowerCase()}:${practiceSetId}`;

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        setIsLoading(true);
        const set = await educationApi.openPracticeSet(practiceSetId);
        if (cancelled) return;
        const listening = skill === 'LISTENING';
        if (
          set.skill !== skill ||
          set.hskLevel !== hskLevel ||
          (listening && set.id !== practiceSetId)
        ) {
          throw new Error('Unexpected practice set or HSK level.');
        }
        const links = [...(set.practiceSetQuestions ?? [])];
        // Listening must match the shared audio. Reading can skip missing items.
        if (
          listening &&
          links.some(
            ({ question }) =>
              question.skill !== skill || question.hskLevel !== hskLevel,
          )
        ) {
          throw new Error('Mismatched listening questions.');
        }
        links.sort((a, b) => a.order - b.order);
        const mapped = links
          .map(({ question }) => question)
          .filter(Boolean)
          .map((question, index) =>
            transform(question, index + 1, set.audioUrl),
          );
        const version = JSON.stringify([
          set.updatedAt,
          mapped.map((question) => question.id),
        ]);
        const draft = readLearningDraft(draftKey, version);
        setSourceVersion(version);
        setQuestions(mapped);
        restoreResponses(draft);
        setCurrentIndex(
          Math.max(0, Math.min(mapped.length - 1, draft.currentIndex ?? 0)),
        );
      } catch (error) {
        if (cancelled) return;
        setQuestions([]);
        AppAlert.error(
          'Không thể tải bài luyện',
          error instanceof OfflineUnavailableError
            ? error.message
            : 'Vui lòng kiểm tra kết nối và mở lại bài luyện.',
        );
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [draftKey, hskLevel, practiceSetId, restoreResponses, skill, transform]);

  useLearningDraft(draftKey, !isLoading && questions.length > 0, {
    answers,
    bookmarks,
    currentIndex: skill === 'READING' ? currentIndex : undefined,
    sourceVersion,
  });
  return {
    answers,
    bookmarks,
    currentIndex,
    draftKey,
    handleSelectOption,
    handleToggleBookmark,
    isLoading,
    questions,
    setCurrentIndex,
  };
}
