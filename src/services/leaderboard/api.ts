import type {
  StreakLeaderboardFilters,
  StreakLeaderboardResponse,
} from './types';

import { instance } from '../instance';
import {
  pkLeaderboardSchema,
  pkRecordSchema,
  spiritStoneLeaderboardSchema,
} from './types';

const pkPageSize = 20;

export const leaderboardApi = {
  getPkLeaderboard: async (page: number, signal: AbortSignal) => {
    const response = await instance
      .get('leaderboard/game/record', {
        searchParams: {
          limit: pkPageSize,
          page,
          timeframe: 'all',
        },
        signal,
      })
      .json<unknown>();
    return pkLeaderboardSchema.parse(response);
  },

  getPkRecord: async (signal: AbortSignal) =>
    pkRecordSchema.parse(
      await instance.get('game/pk/record', { signal }).json(),
    ),

  getSpiritStoneLeaderboard: async (signal?: AbortSignal) => {
    const response = await instance
      .get('leaderboard/streak', {
        searchParams: { limit: 100, metric: 'spiritStones', timeframe: 'all' },
        signal,
      })
      .json<unknown>();
    return spiritStoneLeaderboardSchema.parse(response);
  },

  getStreakLeaderboard: async (
    filters?: StreakLeaderboardFilters,
  ): Promise<StreakLeaderboardResponse> => {
    const searchParameters: Record<string, number | string> = {};
    if (filters?.hskLevel) searchParameters.hskLevel = filters.hskLevel;
    if (filters?.timeframe) searchParameters.timeframe = filters.timeframe;
    if (filters?.limit) searchParameters.limit = filters.limit;

    return instance
      .get('leaderboard/streak', {
        searchParams: searchParameters,
      })
      .json<StreakLeaderboardResponse>();
  },
};
