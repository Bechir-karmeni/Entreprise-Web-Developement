package com.dailytracker.nutrition.service;

import com.dailytracker.nutrition.dto.AssistantChatResponse;
import com.dailytracker.nutrition.dto.MealPlanPreferences;
import com.dailytracker.nutrition.dto.NutrientTotals;
import com.dailytracker.nutrition.dto.RecipeIngredientResponse;
import com.dailytracker.nutrition.dto.RecipeResponse;
import com.dailytracker.nutrition.food.Allergen;
import com.dailytracker.nutrition.ai.AnalysisCooldown;
import com.dailytracker.nutrition.ai.GeminiClient;
import com.dailytracker.nutrition.dto.AssistantChatRequest;
import com.dailytracker.nutrition.dto.DailyTotalResponse;
import com.dailytracker.nutrition.dto.ProfileResponse;
import com.dailytracker.nutrition.dto.TargetsResponse;
import com.dailytracker.nutrition.dto.TodayResponse;
import com.dailytracker.nutrition.dto.WaterDayResponse;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AssistantServiceTest {

    private static RecipeResponse recipe(String name, int kcal, double protein, List<String> tags, List<Allergen> allergens,
                                         boolean known, String... ingredients) {
        List<RecipeIngredientResponse> parts = java.util.Arrays.stream(ingredients)
                .map(food -> new RecipeIngredientResponse(UUID.randomUUID(), food, 100, null)).toList();
        return new RecipeResponse(UUID.randomUUID(), name, name + " description", 2, 20, tags,
                new NutrientTotals(kcal, protein, 40, 10, 5), List.of(), parts, allergens, known, false);
    }

    private final RecipeResponse oats = recipe("Banana oat bowl", 533, 21, List.of("vegetarian", "quick"),
            List.of(Allergen.PEANUTS, Allergen.MILK), true, "Oats", "Banana", "Peanut butter");
    private final RecipeResponse salmon = recipe("Salmon with potatoes", 630, 41, List.of("high protein"),
            List.of(Allergen.FISH), true, "Salmon", "Potatoes");
    private final RecipeResponse tofu = recipe("Tofu stir-fry", 608, 43, List.of("vegetarian", "high protein"),
            List.of(Allergen.SOY), true, "Tofu", "Broccoli", "Rice");
    private final RecipeResponse mystery = recipe("Chef surprise", 400, 30, List.of("vegetarian"), List.of(), false, "Secret");

    @Test
    void ranksRecipesByTheWordsOfTheQuestion() {
        List<RecipeResponse> found = AssistantService.retrieveRecipes(
                List.of(oats, salmon, tofu, mystery), MealPlanPreferences.defaults(), "Any idea with salmon for dinner?", 800);
        assertThat(found.get(0)).isEqualTo(salmon);
    }

    @Test
    void neverReturnsRecipesThatConflictWithThePreferences() {
        MealPlanPreferences noFishNoNuts = new MealPlanPreferences(false, "ALL", true, false, true, false, "", 3);
        List<RecipeResponse> found = AssistantService.retrieveRecipes(
                List.of(oats, salmon, tofu, mystery), noFishNoNuts, "salmon or oats please", 800);
        // Salmon has fish, the oat bowl has peanuts, and an unknown allergen list is not trusted when something is avoided.
        assertThat(found).containsExactly(tofu);
    }

    @Test
    void vegetarianAndExcludedFoodsAreRespected() {
        MealPlanPreferences vegetarianNoBroccoli = new MealPlanPreferences(true, "ALL", true, true, true, true, "broccoli", 3);
        List<RecipeResponse> found = AssistantService.retrieveRecipes(
                List.of(oats, salmon, tofu, mystery), vegetarianNoBroccoli, "dinner", 800);
        assertThat(found).containsExactlyInAnyOrder(oats, mystery);
    }

    @Test
    void prefersRecipesThatFitTheCaloriesLeftWhenNothingMatches() {
        List<RecipeResponse> found = AssistantService.retrieveRecipes(
                List.of(oats, salmon, tofu), MealPlanPreferences.defaults(), "what now", 550);
        assertThat(found.get(0)).isEqualTo(oats);
    }

    @Test
    void linksOnlyTheRecipesTheReplyNames() {
        List<AssistantChatResponse.Source> sources = AssistantService.mentioned(List.of(oats, tofu),
                "Try the Tofu stir-fry tonight: it covers most of your protein.");
        assertThat(sources).extracting(AssistantChatResponse.Source::name).containsExactly("Tofu stir-fry");
    }

    @Test
    void describesThePreferencesInPlainWords() {
        MealPlanPreferences prefs = new MealPlanPreferences(true, "NONE", false, true, true, true, "mushrooms", 3);
        assertThat(AssistantService.describe(prefs)).isEqualTo("vegetarian, no dairy, no eggs, never: mushrooms");
        assertThat(AssistantService.describe(MealPlanPreferences.defaults())).isEqualTo("none");
    }

    @Test
    void chatSendsTheUsersDataAndTheConversationToTheModel() {
        LocalDate day = LocalDate.of(2026, 12, 7);
        Clock clock = Clock.fixed(Instant.parse("2026-12-07T18:00:00Z"), ZoneOffset.UTC);
        UUID userId = UUID.randomUUID();
        ProfileService profiles = mock(ProfileService.class);
        TodayService today = mock(TodayService.class);
        FoodLogService foodLog = mock(FoodLogService.class);
        RecipeService recipes = mock(RecipeService.class);
        MealPlanPreferenceService preferences = mock(MealPlanPreferenceService.class);
        GeminiClient client = mock(GeminiClient.class);
        AnalysisCooldown cooldown = mock(AnalysisCooldown.class);
        FridgeService fridge = mock(FridgeService.class);
        when(fridge.useSoon(userId)).thenReturn(List.of(new com.dailytracker.nutrition.dto.FridgeItemResponse(
                UUID.randomUUID(), "spinach", day.plusDays(1), day.minusDays(3), 1, "SOON")));

        TargetsResponse targets = new TargetsResponse(2151, 128, 275, 60, 30, 2.8, 1793, 2151, false, "estimate");
        List<TodayResponse.MealSummary> meals = List.of(
                new TodayResponse.MealSummary(com.dailytracker.nutrition.food.MealType.BREAKFAST, true, 265, 9, 49, 3.2, List.of()),
                new TodayResponse.MealSummary(com.dailytracker.nutrition.food.MealType.DINNER, false, 0, 0, 0, 0, List.of()));
        TodayResponse todayResponse = new TodayResponse(day, targets, new NutrientTotals(265, 9, 49, 3.2, 2.7), 1886, 12, meals,
                new WaterDayResponse(day, 1500, List.of()), null, null, new TodayResponse.MicronutrientDay(0, 0, List.of()));
        when(client.isConfigured()).thenReturn(true);
        when(preferences.get(userId)).thenReturn(new MealPlanPreferences(false, "ALL", true, true, true, false, "", 3));
        when(recipes.listFor(userId)).thenReturn(List.of(oats, salmon, tofu));
        when(today.today(userId, day)).thenReturn(todayResponse);
        when(profiles.getProfile(userId)).thenReturn(new ProfileResponse(com.dailytracker.nutrition.nutrition.Sex.MALE,
                LocalDate.of(1998, 3, 1), 180, 81.5, com.dailytracker.nutrition.nutrition.ActivityLevel.SEDENTARY,
                com.dailytracker.nutrition.nutrition.NutritionGoal.MAINTAIN_WEIGHT));
        when(profiles.getTargets(userId)).thenReturn(targets);
        when(foodLog.dailyTotals(userId, day.minusDays(7), day.minusDays(1)))
                .thenReturn(List.of(new DailyTotalResponse(day.minusDays(1), new NutrientTotals(1900, 90, 220, 70, 20))));
        when(client.chat(anyString(), anyList())).thenReturn("Try the Tofu stir-fry tonight.");

        AssistantService service = new AssistantService(profiles, today, foodLog, recipes, preferences, fridge, client, cooldown, clock);
        var answer = service.chat(userId, new AssistantChatRequest(List.of(
                new AssistantChatRequest.Message("user", "Hi"),
                new AssistantChatRequest.Message("assistant", "Hello!"),
                new AssistantChatRequest.Message("user", "Dinner with tofu?")), "en"));

        ArgumentCaptor<String> system = ArgumentCaptor.forClass(String.class);
        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<GeminiClient.Turn>> turns = ArgumentCaptor.forClass(List.class);
        verify(client).chat(system.capture(), turns.capture());
        verify(cooldown).requireAllowed(eq(userId), eq("assistant"), any(), anyString());
        assertThat(system.getValue())
                .contains("DAILY TARGETS: 2151 kcal, protein 128 g")
                .contains("TODAY SO FAR: 265 kcal")
                .contains("remaining 1886 kcal")
                .contains("2026-12-06: 1900 kcal")
                .contains("FOOD PREFERENCES: no fish")
                .contains("- Tofu stir-fry: 608 kcal")
                .doesNotContain("Salmon with potatoes")
                .contains("- spinach: expires in 1 day(s)")
                .contains("Answer in English.");
        assertThat(turns.getValue()).extracting(GeminiClient.Turn::role).containsExactly("user", "model", "user");
        assertThat(answer.sources()).extracting(AssistantChatResponse.Source::name).containsExactly("Tofu stir-fry");
    }
}
