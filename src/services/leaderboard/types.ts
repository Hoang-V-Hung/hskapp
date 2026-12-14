export type SpiritStoneLeaderboardItem = {
  balance: number;
  rank: number;
} & Pick<
  StreakLeaderboardItem,
  'currentHskLevel' | 'fullName' | 'id' | 'level' | 'photo'
>;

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
  spiritStoneBalance?: number;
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
