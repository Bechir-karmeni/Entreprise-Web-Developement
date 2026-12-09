package com.dailytracker.nutrition.service;

import com.dailytracker.nutrition.dto.GamificationResponse;
import com.dailytracker.nutrition.dto.TargetsResponse;
import com.dailytracker.nutrition.entity.Food;
import com.dailytracker.nutrition.entity.FoodLogEntry;
import com.dailytracker.nutrition.entity.UserBadge;
import com.dailytracker.nutrition.food.FoodCategory;
import com.dailytracker.nutrition.food.MealType;
import com.dailytracker.nutrition.repository.FoodLogRepository;
import com.dailytracker.nutrition.repository.FoodRepository;
import com.dailytracker.nutrition.repository.FridgeOutcomeRepository;
import com.dailytracker.nutrition.repository.UserBadgeRepository;
import com.dailytracker.nutrition.repository.WaterIntakeRepository;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class GamificationServiceTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 9); // a Wednesday
    private static final GamificationService.Goals GOALS = new GamificationService.Goals(2000, 120, 30, 2500);

    private static GamificationService.Day day(LocalDate date, boolean logged, boolean water, boolean protein, boolean fiveADay,
                                               int fridgeUsed, int fridgeWasted) {
        return new GamificationService.Day(date, logged, logged, logged, water, protein, false, false, fiveADay,
                fiveADay ? 5 : 0, fridgeUsed, fridgeWasted, logged ? 1800 : 0);
    }

    private static FoodLogEntry entry(MealType meal, int kcal, double protein, String unit, double amount, UUID foodId) {
        return new FoodLogEntry(UUID.randomUUID(), TODAY, meal, foodId, "food", amount, unit, kcal, protein, 0, 0, 0);
    }

    @Test
    void dayXpAddsEveryRuleThatWasMet() {
        GamificationService.Day perfect = new GamificationService.Day(TODAY, true, true, true, true, true, true, true, true, 6, 2, 0, 2000);
        assertThat(GamificationService.dayXp(perfect)).isEqualTo(10 + 10 + 10 + 10 + 15 + 10 + 2 * 5);
        assertThat(GamificationService.dayXp(day(TODAY, false, false, false, false, 0, 0))).isZero();
    }

    @Test
    void levelsFollowTheXpThresholds() {
        assertThat(GamificationService.level(0).name()).isEqualTo("SEEDLING");
        assertThat(GamificationService.level(99).number()).isEqualTo(1);
        GamificationResponse.Level sprout = GamificationService.level(100);
        assertThat(sprout.number()).isEqualTo(2);
        assertThat(sprout.nextLevelXp()).isEqualTo(250);
        GamificationResponse.Level top = GamificationService.level(5000);
        assertThat(top.name()).isEqualTo("MASTER_CHEF");
        assertThat(top.nextLevelXp()).isNull();
    }

    @Test
    void theStreakSurvivesUntilTonightWhenTodayIsNotLoggedYet() {
        List<GamificationService.Day> days = List.of(
                day(TODAY.minusDays(3), false, false, false, false, 0, 0),
                day(TODAY.minusDays(2), true, false, false, false, 0, 0),
                day(TODAY.minusDays(1), true, false, false, false, 0, 0),
                day(TODAY, false, false, false, false, 0, 0));
        assertThat(GamificationService.currentStreak(days, TODAY)).isEqualTo(2);
    }

    @Test
    void calorieRuleCountsDaysWithinTenPercentInBothDirections() {
        assertThat(GamificationService.day(TODAY, List.of(entry(MealType.LUNCH, 1850, 0, "g", 100, null)), 0, 0, 0, 0, GOALS).onTarget()).isTrue();
        assertThat(GamificationService.day(TODAY, List.of(entry(MealType.LUNCH, 2150, 0, "g", 100, null)), 0, 0, 0, 0, GOALS).onTarget()).isTrue();
        // Eating far less is never rewarded.
        assertThat(GamificationService.day(TODAY, List.of(entry(MealType.LUNCH, 1200, 0, "g", 100, null)), 0, 0, 0, 0, GOALS).onTarget()).isFalse();
        // Without a profile there is no target, so the rule cannot count.
        assertThat(GamificationService.day(TODAY, List.of(entry(MealType.LUNCH, 0, 0, "g", 100, null)), 0, 0, 0, 0,
                new GamificationService.Goals(0, 0, 0, 0)).onTarget()).isFalse();
    }

    @Test
    void onlyVegetablesAndFruitCountAsPortions() {
        Food broccoli = new Food("Broccoli", FoodCategory.VEGETABLE, 100, "g", 34, 3, 7, 0, 3);
        Food apple = new Food("Apple", FoodCategory.FRUIT, 1, "piece", 95, 0, 25, 0, 4);
        Food rice = new Food("Rice", FoodCategory.GRAIN, 100, "g", 130, 3, 28, 0, 0);
        assertThat(GamificationService.portions(entry(MealType.LUNCH, 0, 0, "g", 160, broccoli.getId()), broccoli)).isEqualTo(2.0);
        assertThat(GamificationService.portions(entry(MealType.SNACK, 0, 0, "piece", 1, apple.getId()), apple)).isEqualTo(1.0);
        assertThat(GamificationService.portions(entry(MealType.LUNCH, 0, 0, "g", 200, rice.getId()), rice)).isZero();
        assertThat(GamificationService.portions(entry(MealType.LUNCH, 0, 0, "g", 200, null), null)).isZero();
    }

    @Test
    void dayChallengesAreMissedOnlyWhenTheGoalIsOutOfReach() {
        assertThat(GamificationService.dayChallenge("HYDRATION", 5, 5, 3).status()).isEqualTo("COMPLETED");
        // Wednesday, 1 of 5 done, Thursday to Sunday left plus today: still possible.
        assertThat(GamificationService.dayChallenge("HYDRATION", 1, 5, 4).status()).isEqualTo("ACTIVE");
        // Saturday with 1 of 5: impossible.
        assertThat(GamificationService.dayChallenge("HYDRATION", 1, 5, 1).status()).isEqualTo("MISSED");
    }

    @Test
    void zeroWasteNeedsThreeUsedItemsAndNothingThrownAway() {
        assertThat(GamificationService.zeroWaste(List.of(day(TODAY, true, false, false, false, 3, 0))).status()).isEqualTo("COMPLETED");
        assertThat(GamificationService.zeroWaste(List.of(day(TODAY, true, false, false, false, 2, 0))).status()).isEqualTo("ACTIVE");
        assertThat(GamificationService.zeroWaste(List.of(day(TODAY, true, false, false, false, 5, 1))).status()).isEqualTo("MISSED");
    }

    @Test
    void aWeekOfWaterUnlocksTheHydrationBadge() {
        List<GamificationService.Day> days = new ArrayList<>();
        for (int i = 9; i >= 0; i--) {
            days.add(day(TODAY.minusDays(i), true, i < 7, false, false, 0, 0));
        }
        int[] hydrated = GamificationService.badgeProgress(days, 0).get("HYDRATED_7");
        assertThat(hydrated[0]).isEqualTo(7);
        assertThat(hydrated[1]).isEqualTo(7);
        assertThat(GamificationService.badgeProgress(days, 0)).containsKeys("FIRST_LOG", "ZERO_WASTE_WEEK", "FIVE_A_DAY_7", "CHALLENGER");
    }

    @Test
    void aNewBadgeIsSavedOnceAndReportedAsNew() {
        UUID userId = UUID.randomUUID();
        FoodLogRepository foodLog = mock(FoodLogRepository.class);
        FoodRepository foods = mock(FoodRepository.class);
        WaterIntakeRepository water = mock(WaterIntakeRepository.class);
        FridgeOutcomeRepository outcomes = mock(FridgeOutcomeRepository.class);
        UserBadgeRepository badges = mock(UserBadgeRepository.class);
        ProfileService profiles = mock(ProfileService.class);
        when(profiles.hasProfile(userId)).thenReturn(true);
        when(profiles.getTargets(userId)).thenReturn(new TargetsResponse(2000, 120, 250, 60, 30, 2.5, 1600, 2000, false, "estimate"));
        when(foodLog.findByUserIdAndLogDateBetweenOrderByLogDateAsc(any(), any(), any()))
                .thenReturn(List.of(entry(MealType.BREAKFAST, 400, 20, "g", 100, null)));
        when(badges.save(any(UserBadge.class))).thenAnswer(call -> call.getArgument(0));
        Clock clock = Clock.fixed(Instant.parse("2026-12-09T12:00:00Z"), ZoneOffset.UTC);
        GamificationService service = new GamificationService(foodLog, foods, water, outcomes, badges, profiles, clock);

        GamificationResponse first = service.overview(userId);
        assertThat(first.newlyEarned()).containsExactly("FIRST_LOG");
        assertThat(first.xpToday()).isEqualTo(10);
        assertThat(first.level().xp()).isEqualTo(10 + 25); // one logged day plus the badge
        assertThat(first.currentStreak()).isEqualTo(1);

        when(badges.findByUserId(userId)).thenReturn(List.of(new UserBadge(userId, "FIRST_LOG", TODAY)));
        GamificationResponse second = service.overview(userId);
        assertThat(second.newlyEarned()).isEmpty();
        assertThat(second.badges().get(0).earned()).isTrue();
    }

    @Test
    void doesNotSaveBadgesThatAreNotEarned() {
        UUID userId = UUID.randomUUID();
        UserBadgeRepository badges = mock(UserBadgeRepository.class);
        ProfileService profiles = mock(ProfileService.class);
        when(profiles.getTargets(userId)).thenThrow(new com.dailytracker.nutrition.exception.ResourceNotFoundException("no profile"));
        GamificationService service = new GamificationService(mock(FoodLogRepository.class), mock(FoodRepository.class),
                mock(WaterIntakeRepository.class), mock(FridgeOutcomeRepository.class), badges, profiles,
                Clock.fixed(Instant.parse("2026-12-09T12:00:00Z"), ZoneOffset.UTC));

        GamificationResponse result = service.overview(userId);
        assertThat(result.level().name()).isEqualTo("SEEDLING");
        assertThat(result.challenges()).hasSize(5);
        verify(badges, never()).save(any());
    }
}
