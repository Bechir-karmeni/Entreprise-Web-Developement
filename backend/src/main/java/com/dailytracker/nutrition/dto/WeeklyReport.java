package com.dailytracker.nutrition.dto;

import java.time.LocalDate;
import java.util.List;

/**
 * One week in numbers, for the weekly email and its preview on the settings page.
 * tip is a short sentence in the user's language about the area that most needs attention.
 */
public record WeeklyReport(
        LocalDate from,
        LocalDate to,
        int daysLogged,
        int averageCalories,
        int calorieTarget,
        int daysOnTarget,
        int proteinDays,
        int waterDays,
        int fiveADayDays,
        int xpEarned,
        List<String> badgesEarned,
        int fridgeUsed,
        int fridgeWasted,
        String tip
) {
}
