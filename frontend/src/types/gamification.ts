export interface GamificationLevel {
  number: number;
  name: string;
  xp: number;
  levelStartXp: number;
  /** XP needed for the next level; null at the highest level. */
  nextLevelXp: number | null;
}

export interface Challenge {
  key: "FIVE_A_DAY" | "HYDRATION" | "PROTEIN" | "FULL_LOG" | "ZERO_WASTE";
  progress: number;
  goal: number;
  status: "ACTIVE" | "COMPLETED" | "MISSED";
  xpReward: number;
}

export interface Badge {
  key: string;
  earned: boolean;
  earnedOn: string | null;
  progress: number;
  goal: number;
}

export interface GamificationOverview {
  level: GamificationLevel;
  xpToday: number;
  currentStreak: number;
  weekStart: string;
  weekEnd: string;
  challenges: Challenge[];
  badges: Badge[];
  /** Badges earned with this request: show a celebration once. */
  newlyEarned: string[];
}
