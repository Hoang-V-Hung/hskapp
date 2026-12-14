import type { FlatListProps } from 'react-native';

import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList } from 'react-native';

import { ms } from '@/theme';

const viewabilityConfig = { itemVisiblePercentThreshold: 50 };

// Grid jumps account for the pinned player so it does not cover the target question.
export function useAudioListScroll<
  T extends { kind: string; question?: { id: string } },
>(rows: readonly T[]) {
  const listRef = useRef<FlatList<T>>(null);
  // Scrolling only moves a pointer. Highlight the question when opening the grid.
  const visibleId = useRef<string | undefined>(undefined);
  const [currentQuestionId, setCurrentQuestionId] = useState<string>();
  const onViewableItemsChanged = useCallback<
    NonNullable<FlatListProps<T>['onViewableItemsChanged']>
  >(({ viewableItems }) => {
    const row = viewableItems.find(
      ({ item }) => item.kind === 'question',
    )?.item;
    if (row?.question) visibleId.current = row.question.id;
  }, []);
  const captureCurrentQuestion = useCallback(() => {
    setCurrentQuestionId(visibleId.current);
  }, []);
  const heights = useRef(new Map<string, number>());
  const pending = useRef<{ headerId?: string; index: number } | null>(null);
  const retries = useRef(0);
  const retryTimer = useRef<null | ReturnType<typeof setTimeout>>(null);
  const rememberHeaderHeight = useCallback((id: string, height: number) => {
    heights.current.set(id, height);
  }, []);
  const jump = useCallback((animated: boolean) => {
    if (!pending.current) return;
    const { headerId, index } = pending.current;
    listRef.current?.scrollToIndex({
      animated,
      index,
      viewOffset: headerId ? (heights.current.get(headerId) ?? ms(104)) : 0,
      viewPosition: 0,
    });
  }, []);
  const scrollToQuestion = useCallback(
    (index: number, headerId?: string) => {
      if (index < 0) return;
      if (retryTimer.current) clearTimeout(retryTimer.current);
      retries.current = 0;
      pending.current = { headerId, index };
      jump(true);
    },
    [jump],
  );
  const onScrollToIndexFailed = useCallback<
    NonNullable<FlatListProps<T>['onScrollToIndexFailed']>
  >(
    (info) => {
      if (!pending.current || retries.current >= 3) return;
      retries.current++;
      listRef.current?.scrollToOffset({
        animated: false,
        offset: Math.max(0, info.averageItemLength * info.index),
      });
      if (retryTimer.current) clearTimeout(retryTimer.current);
      retryTimer.current = setTimeout(() => jump(false), 250);
    },
    [jump],
  );
  useEffect(() => {
    heights.current.clear();
    pending.current = null;
    retries.current = 0;
    return () => {
      if (retryTimer.current) clearTimeout(retryTimer.current);
    };
  }, [rows]);
  return {
    captureCurrentQuestion,
    currentQuestionId,
    listRef,
    onScrollToIndexFailed,
    onViewableItemsChanged,
    rememberHeaderHeight,
    scrollToQuestion,
    viewabilityConfig,
  };
}
