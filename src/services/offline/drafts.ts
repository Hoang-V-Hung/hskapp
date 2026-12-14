import { useEffect, useMemo, useRef } from 'react';

import { AppAlert } from '../feedback/appAlert';
import {
  accountScope,
  readOffline,
  removeOffline,
  writeOffline,
} from './store';

export type LearningDraft = {
  answers?: Record<string, string>;
  bookmarks?: Record<string, boolean>;
  currentIndex?: number;
  deadline?: number;
  sourceVersion?: string;
  statuses?: Record<string, 'done' | 'skipped'>;
};
export const readLearningDraft = (
  key: string,
  sourceVersion?: string,
): LearningDraft => {
  const draft = readOffline<LearningDraft>(`draft:${key}`, {});
  return sourceVersion && draft.sourceVersion !== sourceVersion ? {} : draft;
};
export const clearLearningDraft = (key: string) =>
  removeOffline(`draft:${key}`);
export const remainingExamSeconds = (deadline: number, now = Date.now()) =>
  Math.max(0, Math.ceil((deadline - now) / 1000));
export function useLearningDraft(
  key: string,
  enabled: boolean,
  {
    answers,
    bookmarks,
    currentIndex,
    deadline,
    sourceVersion,
    statuses,
  }: LearningDraft,
) {
  const scope = useMemo(() => accountScope(), []);
  const notified = useRef(false);
  useEffect(() => {
    if (!enabled || !scope || scope !== accountScope()) return;
    try {
      writeOffline(
        `draft:${key}`,
        { answers, bookmarks, currentIndex, deadline, sourceVersion, statuses },
        scope,
      );
    } catch {
      if (!notified.current) {
        notified.current = true;
        AppAlert.error(
          'Chưa lưu được bài đang làm',
          'Bộ nhớ thiết bị không đủ. Hãy giải phóng bộ nhớ trước khi thoát app.',
        );
      }
    }
  }, [
    answers,
    bookmarks,
    currentIndex,
    deadline,
    enabled,
    key,
    scope,
    sourceVersion,
    statuses,
  ]);
}
