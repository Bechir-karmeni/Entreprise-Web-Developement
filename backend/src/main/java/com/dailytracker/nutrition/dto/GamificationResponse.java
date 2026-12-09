package com.dailytracker.nutrition.dto;

import java.time.LocalDate;
import java.util.List;

/**
 * Everything the achievements page shows: level and XP, the current logging streak, this week's challenges,
 * all badges with progress, and the badges earned just now (for a celebration message).
 */
public record GamificationResponse(
        Level level,
        int xpToday,
        int currentStreak,
        LocalDate weekStart,
        LocalDate weekEnd,
        List<Challenge> challenges,
        List<Badge> badges,
        List<String> newlyEarned
) {
    public record Level(int number, String name, int xp, int levelStartXp, Integer nextLevelXp) {
    }

    /** status: ACTIVE, COMPLETED or MISSED (only for challenges that can no longer be completed this week). */
    public record Challenge(String key, int progress, int goal, String status, int xpReward) {
    }

    public record Badge(String key, boolean earned, LocalDate earnedOn, int progress, int goal) {
    }
}
