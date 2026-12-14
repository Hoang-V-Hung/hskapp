import { useIsFocused } from '@react-navigation/native';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { AppState } from 'react-native';

import { recordStudyInterval } from '@/services/analytics/recording';
import { getUser } from '@/services/storage';

const IDLE_LIMIT_MS = 60000;
export const createStudyTimer = (now: () => number = Date.now) => {
  let startedAt: null | number = null;
  let lastActivity = now();
  let elapsed = 0;
  let intervals: Array<{ endedAt: number; startedAt: number }> = [];
  const pause = () => {
    if (startedAt !== null) {
      const end = Math.max(
        startedAt,
        Math.min(now(), lastActivity + IDLE_LIMIT_MS),
      );
      elapsed += end - startedAt;
      if (end > startedAt) intervals.push({ endedAt: end, startedAt });
    }
    startedAt = null;
  };
  return {
    activity() {
      if (now() >= lastActivity + IDLE_LIMIT_MS) pause();
      lastActivity = now();
      if (startedAt === null) startedAt = now();
    },
    drainIntervals() {
      const active = startedAt !== null;
      pause();
      const drained = intervals;
      intervals = [];
      if (active && now() < lastActivity + IDLE_LIMIT_MS) startedAt = now();
      return drained;
    },
    pause,
    reset() {
      startedAt = null;
      elapsed = 0;
      intervals = [];
      lastActivity = now();
    },
    resume(activity = true) {
      if (activity) lastActivity = now();
      if (startedAt === null && now() < lastActivity + IDLE_LIMIT_MS)
        startedAt = now();
    },
    takeSeconds() {
      pause();
      const seconds = Math.floor(elapsed / 1000);
      elapsed = 0;
      return seconds;
    },
  };
};

export const useStudyTimer = (enabled: boolean, module?: string) => {
  const focused = useIsFocused();
  const { timer, userId } = useMemo(
    () => ({ timer: createStudyTimer(), userId: getUser<{ id: number }>()?.id }),
    [],
  );
  const finished = useRef(false);
  const persist = useCallback(() => {
    if (!module || !userId) return;
    for (const interval of timer.drainIntervals()) {
      recordStudyInterval(userId, module, interval.startedAt, interval.endedAt);
    }
  }, [module, userId, timer]);

  useEffect(() => {
    if (!enabled || !focused) return;
    const sync = () => {
      if (!finished.current && AppState.currentState === 'active')
        timer.resume();
      else {
        timer.pause();
        persist();
      }
    };
    sync();
    const subscription = AppState.addEventListener('change', sync);
    const heartbeat =
      module && userId
        ? setInterval(() => {
            if (!finished.current && AppState.currentState === 'active')
              persist();
          }, 15000)
        : undefined;
    return () => {
      clearInterval(heartbeat);
      subscription.remove();
      timer.pause();
      persist();
    };
  }, [enabled, focused, module, userId, timer, persist]);

  return {
    markActivity: useCallback(() => {
      if (
        enabled &&
        focused &&
        !finished.current &&
        AppState.currentState === 'active'
      )
        timer.activity();
    }, [enabled, focused, timer]),
    reset: useCallback(() => {
      timer.pause();
      persist();
      timer.reset();
      finished.current = false;
      if (enabled && focused && AppState.currentState === 'active')
        timer.resume();
    }, [enabled, focused, persist, timer]),
    takeSeconds: useCallback(() => {
      finished.current = true;
      timer.pause();
      persist();
      return timer.takeSeconds();
    }, [persist, timer]),
  };
};
