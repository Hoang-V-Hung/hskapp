import type { PkLeaderboardPage, StreakLeaderboardFilters } from './types';

import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { HTTPError } from 'ky';

import { useConnectionStatus } from '../offline/useOffline';
import { isAuthenticated } from '../storage';
import { leaderboardApi } from './api';

export const LEADERBOARD_QUERY_KEYS = {
  pk: (userId: number | undefined) => ['leaderboard', 'pk', userId] as const,
  spiritStones: (userId?: number) =>
    ['leaderboard', 'spiritStones', userId] as const,
  streak: (filters?: StreakLeaderboardFilters) =>
    ['leaderboard', 'streak', filters] as const,
};

const streakFreshMs = 120_000;
const forbiddenStatus = 403;

export function usePkLeaderboard(userId: number | undefined, enabled: boolean) {
  const connection = useConnectionStatus();
  const online = connection === 'online';
  const query = useInfiniteQuery({
    enabled: enabled && online && isAuthenticated(),
    getNextPageParam: (last: PkLeaderboardPage) =>
      last.page < last.totalPages ? last.page + 1 : undefined,
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      leaderboardApi.getPkLeaderboard(pageParam, signal),
    queryKey: LEADERBOARD_QUERY_KEYS.pk(userId),
    retry: false,
  });
  const forbidden =
    query.error instanceof HTTPError &&
    query.error.response.status === forbiddenStatus;
  let message = 'Chưa có trận PK đã hoàn tất để xếp hạng.';
  if (connection === 'offline')
    message = 'Kết nối mạng để xem bảng xếp hạng PK.';
  else if (connection === 'unreachable')
    message = 'Máy chủ chưa phản hồi. Bảng xếp hạng sẽ tải khi kết nối lại.';
  else if (query.isPending) message = 'Đang tải bảng xếp hạng PK…';
  else if (forbidden)
    message = 'Tài khoản của bạn chưa có quyền xem bảng xếp hạng PK.';
  else if (query.error) message = 'Không thể tải bảng xếp hạng PK.';
  return { ...query, canRetry: online && !forbidden, message, online };
}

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
