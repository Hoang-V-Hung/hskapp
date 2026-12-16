import type { StreakLeaderboardFilters } from './types';

import { useQuery } from '@tanstack/react-query';

import { isAuthenticated } from '../storage';
import { leaderboardApi } from './api';

export const LEADERBOARD_QUERY_KEYS = {
  spiritStones: (userId?: number) =>
    ['leaderboard', 'spiritStones', userId] as const,
  streak: (filters?: StreakLeaderboardFilters) =>
    ['leaderboard', 'streak', filters] as const,
};

const streakFreshMs = 120_000;

export const useStreakLeaderboard = (
  filters?: StreakLeaderboardFilters,
  enabled = true,
) =>
  useQuery({
    enabled: enabled && isAuthenticated(),
    queryFn: () => leaderboardApi.getStreakLeaderboard(filters),
    queryKey: LEADERBOARD_QUERY_KEYS.streak(filters),
    staleTime: streakFreshMs,
  });

export function useSpiritStoneLeaderboard(
  userId: number | undefined,
  enabled: boolean,
) {
  const { data, isError, isLoading, refetch } = useQuery({
    enabled: enabled && !!userId && isAuthenticated(),
    queryFn: ({ signal }) => leaderboardApi.getSpiritStoneLeaderboard(signal),
    queryKey: LEADERBOARD_QUERY_KEYS.spiritStones(userId),
    retry: false,
    staleTime: 0,
  });
  const message = isError
    ? 'Không thể tải bảng xếp hạng.'
    : 'Chưa có học viên trong bảng xếp hạng Linh Thạch.';
  return { data, isError, isLoading, message, refetch };
}
