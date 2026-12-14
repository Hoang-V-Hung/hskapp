import type {
  StreakLeaderboardFilters,
  StreakLeaderboardResponse,
} from './types';

import { instance } from '../instance';

export const leaderboardApi = {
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
