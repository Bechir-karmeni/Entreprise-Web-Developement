package com.dailytracker.nutrition.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.dailytracker.nutrition.dto.NutrientTotals;
import com.dailytracker.nutrition.dto.OwnFridgeMatch;
import com.dailytracker.nutrition.dto.RecipeIngredientResponse;
import com.dailytracker.nutrition.dto.RecipeResponse;
import java.util.List;
import java.util.UUID;
import java.util.Set;
import org.junit.jupiter.api.Test;

class RecommendationServiceTest {

    @Test
    void readsTagAndKeywordFromAProteinPrompt() {
        RecommendationService.PromptIntent intent = RecommendationService.parse("high protein meal with chicken");

        assertTrue(intent.tags().contains("HIGH_PROTEIN"));
        assertEquals(List.of("chicken"), intent.keywords());
    }

    @Test
    void quickAndVegetarianWithoutKeywords() {
        RecommendationService.PromptIntent intent = RecommendationService.parse("quick vegetarian dinner");

        assertEquals(Set.of("QUICK", "VEGETARIAN"), intent.tags());
        assertTrue(intent.keywords().isEmpty());
    }

    @Test
    void shortWordsAndEmptyPromptsGiveNothing() {
        assertTrue(RecommendationService.parse("a of to").keywords().isEmpty());
        assertTrue(RecommendationService.parse(null).tags().isEmpty());
    }

    private static RecipeResponse recipe(String name, String... foods) {
        return new RecipeResponse(UUID.randomUUID(), name, "", 2, 20, List.of(), new NutrientTotals(500, 30, 50, 15, 5),
                List.of(), java.util.Arrays.stream(foods).map(food -> new RecipeIngredientResponse(UUID.randomUUID(), food, 100, null)).toList(),
                List.of(), true, false);
    }

    @Test
    void recipesThatUseSoonToExpireItemsComeFirst() {
        RecipeResponse riceBowl = recipe("Rice bowl", "Rice", "Chicken breast", "Broccoli");
        RecipeResponse spinachOmelette = recipe("Spinach omelette", "Egg", "Spinach");

        List<OwnFridgeMatch> ranked = RecommendationService.rankForFridge(
                List.of(riceBowl, spinachOmelette), List.of("spinach", "rice", "chicken", "broccoli"), List.of("spinach"));

        // The rice bowl uses more fridge items, but the omelette uses the spinach that expires soon.
        assertEquals("Spinach omelette", ranked.get(0).recipe().name());
        assertEquals(List.of("spinach"), ranked.get(0).useSoon());
        assertEquals(3, ranked.get(1).matchedIngredients());
        assertTrue(ranked.get(1).useSoon().isEmpty());
    }
}
