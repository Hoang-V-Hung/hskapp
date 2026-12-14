const halfLevelCost = 500;
export const getTotalExperience = (
  user?: { currentExp?: number; level?: number } | null,
): number => {
  const level = Math.max(1, Math.floor(user?.level ?? 1));
  const currentExp = Math.max(0, user?.currentExp ?? 0);

  // The backend spends level * 1000 EXP on each level-up. currentExp is
  // only the remainder, so include EXP spent reaching the current level.
  return currentExp + halfLevelCost * level * (level - 1);
};
