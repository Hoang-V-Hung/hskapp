import type { PkLeaderboardPage, PkRecord } from './types';

import { useQuery } from '@tanstack/react-query';

import { isAuthenticated } from '../storage';
import { leaderboardApi } from './api';

const freshMs = 60_000;

// The record endpoint omits rank. Locate the player's row in the server's
// sorted pages; the displayed rank always comes from that row (including ties).
export function usePkStanding(
  userId: number | undefined,
  pages: PkLeaderboardPage[] | undefined,
  active: boolean,
) {
  const current = pages?.[0];
  const onPage = pages
    ?.flatMap((page) => page.leaderboard)
    .find((row) => row.id === userId);
  const enabled = active && !!userId && isAuthenticated() && !!current;
  const personal = useQuery({
    enabled: enabled && !onPage,
    queryFn: ({ signal }) => leaderboardApi.getPkRecord(signal),
    queryKey: ['leaderboard', 'pkRecord', userId],
    retry: false,
    staleTime: freshMs,
  });
  const record = personal.data;
  const standing = useQuery({
    enabled:
      enabled && !onPage && !!current.totalPages && !!record?.totalMatches,
    queryFn: async ({ signal }) => {
      if (!userId || !current || !record) return {};
      const entry = await findStanding(userId, record, current, (page) => {
        const loaded = pages.find((result) => result.page === page);
        if (loaded) return Promise.resolve(loaded);
        return leaderboardApi.getPkLeaderboard(page, signal);
      });
      return { entry };
    },
    queryKey: ['leaderboard', 'pkStanding', userId, record, current?.total],
    retry: false,
    staleTime: freshMs,
  });
  return {
    entry: onPage ?? standing.data?.entry,
    record: onPage ?? standing.data?.entry ?? record,
  };
}

async function findStanding(
  userId: number,
  record: PkRecord,
  current: PkLeaderboardPage,
  readPage: (page: number) => Promise<PkLeaderboardPage>,
) {
  let low = 1;
  let high = current.totalPages;
  let result = current;
  while (low <= high) {
    const found = result.leaderboard.find((row) => row.id === userId);
    if (found) return found;
    if (result.leaderboard.length === 0) break;
    const first = result.leaderboard[0];
    const order =
      first.wins - record.wins ||
      record.losses - first.losses ||
      first.draws - record.draws ||
      userId - first.id;
    if (order < 0) high = result.page - 1;
    else low = result.page + 1;
    high = Math.min(high, result.totalPages);
    if (low <= high) result = await readPage(Math.floor((low + high) / 2));
  }
  return undefined;
}
