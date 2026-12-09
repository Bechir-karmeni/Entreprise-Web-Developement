package com.dailytracker.nutrition.service;

import com.dailytracker.nutrition.dto.WeeklyReport;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class WeeklyReportServiceTest {

    private static final LocalDate MONDAY = LocalDate.of(2026, 11, 30);

    private static GamificationService.Day day(int offset, boolean logged, int calories, boolean water, boolean protein, int used, int wasted) {
        return new GamificationService.Day(MONDAY.plusDays(offset), logged, false, false, water, protein, false, false, false, 0,
                used, wasted, calories);
    }

    @Test
    void summarizesTheWeekAndAveragesCaloriesOverLoggedDaysOnly() {
        List<GamificationService.Day> days = new ArrayList<>();
        days.add(day(0, true, 2000, true, true, 1, 0));
        days.add(day(1, true, 1800, true, false, 0, 1));
        days.add(day(2, false, 0, false, false, 0, 0));
        for (int i = 3; i < 7; i++) {
            days.add(day(i, true, 2200, true, true, 0, 0));
        }

        WeeklyReport report = WeeklyReportService.summarize(days, MONDAY, MONDAY.plusDays(6), 2100, List.of("STREAK_7"), false);

        assertThat(report.daysLogged()).isEqualTo(6);
        assertThat(report.averageCalories()).isEqualTo((2000 + 1800 + 4 * 2200) / 6);
        assertThat(report.waterDays()).isEqualTo(6);
        assertThat(report.proteinDays()).isEqualTo(5);
        assertThat(report.fridgeUsed()).isEqualTo(1);
        assertThat(report.fridgeWasted()).isEqualTo(1);
        assertThat(report.badgesEarned()).containsExactly("On a roll");
        assertThat(WeeklyReportService.badgeName("STREAK_7", true)).isEqualTo("Am Ball");
        assertThat(report.xpEarned()).isPositive();
    }

    @Test
    void theTipPointsAtTheWeakestAreaInTheUsersLanguage() {
        assertThat(WeeklyReportService.tip(2, 0, 0, 0, 0, false)).startsWith("Log at least one meal");
        assertThat(WeeklyReportService.tip(6, 1, 5, 5, 0, false)).contains("water");
        assertThat(WeeklyReportService.tip(6, 6, 1, 5, 0, true)).contains("Eiweißquelle");
        assertThat(WeeklyReportService.tip(6, 6, 6, 1, 0, false)).contains("5 a day");
        assertThat(WeeklyReportService.tip(7, 7, 7, 7, 2, false)).contains("fridge");
        assertThat(WeeklyReportService.tip(7, 7, 7, 7, 0, false)).startsWith("Strong week");
    }

    @Test
    void tipsNeverSuggestEatingLess() {
        for (boolean german : new boolean[] {false, true}) {
            for (int days = 0; days <= 7; days++) {
                String tip = WeeklyReportService.tip(days, days, days, days, days % 2, german).toLowerCase();
                assertThat(tip).doesNotContain("eat less").doesNotContain("weniger essen").doesNotContain("skip");
            }
        }
    }
}
