package com.dailytracker.nutrition.service;

import com.dailytracker.nutrition.dto.FeelingInsights;
import com.dailytracker.nutrition.dto.FoodResponse;
import com.dailytracker.nutrition.dto.MealPlanSetRequest;
import com.dailytracker.nutrition.dto.MealPrepRequest;
import com.dailytracker.nutrition.dto.MealPrepResponse;
import com.dailytracker.nutrition.entity.Food;
import com.dailytracker.nutrition.entity.FoodLogEntry;
import com.dailytracker.nutrition.entity.MealFeeling;
import com.dailytracker.nutrition.entity.Recipe;
import com.dailytracker.nutrition.exception.InvalidRequestException;
import com.dailytracker.nutrition.food.FoodCategory;
import com.dailytracker.nutrition.food.MealType;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class Batch2ServicesTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 9);
    private final UUID me = UUID.randomUUID();

    @Test
    void swapsSuggestBetterGradedFoodsOfTheSameKindClosestInEnergyFirst() {
        Food butter = new Food("Butter", FoodCategory.FAT, 100, "g", 717, 0.9, 0.1, 81, 0);
        Food avocado = new Food("Avocado", FoodCategory.FAT, 100, "g", 160, 2, 9, 15, 7);
        Food oliveOil = new Food("Olive oil", FoodCategory.FAT, 100, "g", 884, 0, 0, 100, 0);
        List<FoodResponse> swaps = FoodSwapService.swaps(butter, List.of(butter, avocado, oliveOil), me);
        assertThat(swaps).extracting(FoodResponse::name).containsExactly("Avocado");
        assertThat(swaps.get(0).grade()).isIn("A", "B", "C");
        assertThat(FoodSwapService.swaps(avocado, List.of(butter, avocado), me)).isEmpty();
    }

    private static MealFeeling feeling(LocalDate date, MealType meal, int fullness, int energy) {
        MealFeeling feeling = new MealFeeling(UUID.randomUUID(), date, meal);
        feeling.set(fullness, energy, null);
        return feeling;
    }

    private static FoodLogEntry eaten(LocalDate date, MealType meal, String name) {
        return new FoodLogEntry(UUID.randomUUID(), date, meal, null, name, 100, "g", 300, 10, 30, 10, 3);
    }

    @Test
    void insightsFindTheFoodsThatKeepYouFull() {
        List<MealFeeling> rated = List.of(
                feeling(TODAY, MealType.BREAKFAST, 5, 4),
                feeling(TODAY.minusDays(1), MealType.BREAKFAST, 4, 4),
                feeling(TODAY, MealType.SNACK, 1, 2),
                feeling(TODAY.minusDays(1), MealType.SNACK, 2, 2));
        List<FoodLogEntry> entries = List.of(
                eaten(TODAY, MealType.BREAKFAST, "Oats"), eaten(TODAY.minusDays(1), MealType.BREAKFAST, "Oats"),
                eaten(TODAY, MealType.SNACK, "Cola"), eaten(TODAY.minusDays(1), MealType.SNACK, "Cola"),
                eaten(TODAY, MealType.SNACK, "Cookie"));

        FeelingInsights insights = MealFeelingService.insights(rated, entries);

        assertThat(insights.ratedMeals()).isEqualTo(4);
        assertThat(insights.mostFilling()).extracting(FeelingInsights.FoodFeeling::name).containsExactly("Oats");
        assertThat(insights.leastFilling()).extracting(FeelingInsights.FoodFeeling::name).containsExactly("Cola");
        assertThat(insights.fullnessByMeal()).containsEntry("BREAKFAST", 4.5).containsEntry("SNACK", 1.5);
        // A food from only one rated meal is not enough to judge.
        assertThat(insights.leastFilling()).extracting(FeelingInsights.FoodFeeling::name).doesNotContain("Cookie");
        assertThat(MealFeelingService.insights(List.of(), List.of()).averageFullness()).isNull();
    }

    @Test
    void mealPrepPlansEachDayStocksTheFridgeAndSuggestsFreezing() {
        RecipeService recipes = mock(RecipeService.class);
        MealPlanService plans = mock(MealPlanService.class);
        FridgeService fridge = mock(FridgeService.class);
        RecipeShoppingService shopping = mock(RecipeShoppingService.class);
        Recipe chili = new Recipe(me, "Bean chili", "", 4, 40, "", "");
        when(recipes.visible(me, chili.getId())).thenReturn(chili);
        when(shopping.addIngredients(eq(me), eq(chili.getId()), eq(5), any())).thenReturn(List.of());
        MealPrepService service = new MealPrepService(recipes, plans, fridge, shopping,
                Clock.fixed(Instant.parse("2026-12-09T10:00:00Z"), ZoneOffset.UTC));

        MealPrepResponse result = service.prepare(me, new MealPrepRequest(chili.getId(), 5, TODAY, MealType.LUNCH, true, true));

        assertThat(result.plannedDays()).containsExactly(TODAY, TODAY.plusDays(1), TODAY.plusDays(2), TODAY.plusDays(3), TODAY.plusDays(4));
        verify(plans, times(5)).set(eq(me), any(MealPlanSetRequest.class));
        verify(fridge).add(me, "Bean chili (meal prep)", TODAY.plusDays(3));
        assertThat(result.freezeSome()).isTrue();
        assertThatThrownBy(() -> service.prepare(me, new MealPrepRequest(chili.getId(), 2, TODAY.minusDays(1), MealType.LUNCH, false, false)))
                .isInstanceOf(InvalidRequestException.class);
        verify(shopping, never()).addIngredients(eq(me), eq(chili.getId()), eq(2), any());
    }

    @Test
    void leftoverNamesFitTheFridgeLimit() {
        assertThat(MealPrepService.leftoverName("x".repeat(120))).hasSize(100).endsWith("(meal prep)");
    }
}
