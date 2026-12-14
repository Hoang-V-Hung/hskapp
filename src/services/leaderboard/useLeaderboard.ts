import type {
  SpiritStoneLeaderboardItem,
  StreakLeaderboardFilters,
  StreakLeaderboardResponse,
} from './types';

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { isAuthenticated } from '../storage';
import { leaderboardApi } from './api';

export const LEADERBOARD_QUERY_KEYS = {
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
  walletBalance?: number,
) {
  const {
    data: response,
    isError,
    isLoading,
    refetch,
  } = useStreakLeaderboard(undefined, enabled && !!userId);
  const data = useMemo(
    () =>
      response && userId
        ? rankByBalance(response, userId, walletBalance)
        : undefined,
    [response, userId, walletBalance],
  );
  const message = isError
    ? 'Không thể tải bảng xếp hạng.'
    : 'Chưa đủ dữ liệu để xếp hạng Linh Thạch.';
  return { data, isError, isLoading, message, refetch };
}

// The student list is capped and ordered by streak. Its positions are never LT ranks.
// Only a complete set of explicit balances can be re-ranked locally.
function rankByBalance(
  response: StreakLeaderboardResponse,
  userId: number,
  walletBalance?: number,
) {
  const players = response.leaderboard ?? [];
  const entries = new Map<number, SpiritStoneLeaderboardItem>();
  if (players.length !== response.summary.totalStudents) return;
  for (const player of players) {
    const balance =
      player.id === userId
        ? (walletBalance ?? player.spiritStoneBalance)
        : player.spiritStoneBalance;
    if (
      typeof balance !== 'number' ||
      !Number.isSafeInteger(balance) ||
      balance < 0 ||
      entries.has(player.id)
    )
      return;
    entries.set(player.id, { ...player, balance, rank: 0 });
  }
  const leaderboard = [...entries.values()];
  leaderboard.sort((a, b) => b.balance - a.balance || a.id - b.id);
  for (const [index, entry] of leaderboard.entries()) entry.rank = index + 1;
  const viewer = entries.get(userId);
  return { leaderboard, myBalance: viewer?.balance, myRank: viewer?.rank };
}
