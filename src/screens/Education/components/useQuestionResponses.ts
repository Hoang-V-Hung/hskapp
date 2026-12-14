import { useCallback, useState } from 'react';

type Answers = Record<string, string>;
type Bookmarks = Record<string, boolean>;

export function useQuestionResponses(
  reviewAnswers?: Answers,
  isReviewMode = false,
) {
  const [answers, setAnswers] = useState<Answers>(reviewAnswers ?? {});
  const [bookmarks, setBookmarks] = useState<Bookmarks>({});
  const restoreResponses = useCallback(
    (draft: { answers?: Answers; bookmarks?: Bookmarks }) => {
      setAnswers(draft.answers ?? {});
      setBookmarks(draft.bookmarks ?? {});
    },
    [],
  );
  const handleSelectOption = useCallback(
    (questionId: string, optionId: string) => {
      if (isReviewMode) return;
      setAnswers((previous) => {
        if (previous[questionId] === optionId) return previous;
        if (optionId.trim()) return { ...previous, [questionId]: optionId };
        const { [questionId]: removed, ...remaining } = previous;
        return removed ? remaining : previous;
      });
    },
    [isReviewMode],
  );
  const handleToggleBookmark = useCallback((questionId: string) => {
    setBookmarks((previous) => ({
      ...previous,
      [questionId]: !previous[questionId],
    }));
  }, []);
  return {
    answers,
    bookmarks,
    handleSelectOption,
    handleToggleBookmark,
    restoreResponses,
  };
}
