import { z } from 'zod';

const playerPhoto = z.object({ path: z.string() }).nullish();

// The streak and lifetime rankings share a route. Only accept the LT payload.
const spiritStonePlayer = z.object({
  currentHskLevel: z.number().nullish(),
  fullName: z.string(),
  id: z.int().positive(),
  level: z.int().positive(),
  photo: playerPhoto,
  rank: z.int().positive(),
  totalSpiritStones: z.int().nonnegative(),
});

export const spiritStoneLeaderboardSchema = z.object({
  leaderboard: z.array(spiritStonePlayer),
  metric: z.literal('spiritStones'),
  myRank: z.int().positive().nullable(),
  myTotalSpiritStones: z.int().nonnegative().nullable(),
  summary: z.object({ totalStudents: z.int().nonnegative() }),
});

export type SpiritStoneLeaderboardItem = z.infer<typeof spiritStonePlayer>;

export const pkRecordSchema = z.object({
  draws: z.int().nonnegative(),
  losses: z.int().nonnegative(),
  totalMatches: z.int().nonnegative(),
  wins: z.int().nonnegative(),
});
const pkLeaderboardPlayer = pkRecordSchema.extend({
  fullName: z.string(),
  id: z.int().positive(),
  photo: playerPhoto,
  rank: z.int().positive(),
});

export const pkLeaderboardSchema = z.object({
  leaderboard: z.array(pkLeaderboardPlayer),
  page: z.int().positive(),
  total: z.int().nonnegative(),
  totalPages: z.int().nonnegative(),
});

export type LeaderboardEntry = PkLeaderboardItem | SpiritStoneLeaderboardItem;
export type PkLeaderboardItem = z.infer<typeof pkLeaderboardPlayer>;
export type PkLeaderboardPage = z.infer<typeof pkLeaderboardSchema>;
export type PkRecord = z.infer<typeof pkRecordSchema>;

export type StreakLeaderboardFilters = {
  hskLevel?: number;
  limit?: number;
  timeframe?: 'all' | 'month' | 'week';
};

export type StreakLeaderboardItem = {
  avatarFrame?: null | string;
  currentHskLevel?: null | number;
  currentStreak: number;
  email?: string;
  fullName: string;
  id: number;
  lastStudyDate?: null | string;
  level: number;
  longestStreak?: number;
  photo?: { id?: string; path: string } | null;
  streakStatus?: string;
  studentCode?: null | number;
  targetHskLevel?: null | number;
  totalDays?: number;
  totalHours?: number;
};

export type StreakLeaderboardResponse = {
  leaderboard?: StreakLeaderboardItem[];
  rankings?: StreakRankingStudent[];
  summary: {
    activeStreaksCount?: number;
    allTimeRecord?: number;
    topStreak?: number;
    topStreakUser?: null | string;
    totalStudents?: number;
    totalStudyHours?: number;
  };
};

export type StreakRankingStudent = {
  avatar?: null | string;
  currentStreak: number;
  hskLevel: number;
  rank: number;
  totalStudyDays?: number;
  totalStudySeconds?: number;
  userId: number;
  userName: string;
};
