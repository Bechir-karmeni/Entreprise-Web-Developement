package com.dailytracker.nutrition.service;

import com.dailytracker.nutrition.entity.Food;
import com.dailytracker.nutrition.entity.Recipe;
import com.dailytracker.nutrition.entity.RecipeIngredient;
import com.dailytracker.nutrition.food.FoodCategory;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class SmartShoppingServiceTest {

    private static Recipe recipe(int servings, Object... foodAndGrams) {
        Recipe recipe = mock(Recipe.class);
        when(recipe.getServings()).thenReturn(servings);
        List<RecipeIngredient> ingredients = new java.util.ArrayList<>();
        for (int i = 0; i < foodAndGrams.length; i += 2) {
            RecipeIngredient ingredient = mock(RecipeIngredient.class);
            when(ingredient.getFood()).thenReturn((Food) foodAndGrams[i]);
            when(ingredient.getGrams()).thenReturn((Double) foodAndGrams[i + 1]);
            ingredients.add(ingredient);
        }
        when(recipe.getIngredients()).thenReturn(ingredients);
        return recipe;
    }

    @Test
    void addsUpOneServingPerPlannedMealPerFood() {
        Food rice = new Food("Rice, white, cooked", FoodCategory.GRAIN, 100, "g", 130, 3, 28, 0, 0);
        Food broccoli = new Food("Broccoli, cooked", FoodCategory.VEGETABLE, 100, "g", 35, 2, 7, 0, 3);
        Recipe bowl = recipe(2, rice, 300.0, broccoli, 200.0);

        // The same 2-serving bowl planned twice: one serving each time.
        Map<UUID, SmartShoppingService.Need> needs = SmartShoppingService.needs(List.of(bowl, bowl));

        assertThat(needs.get(rice.getId()).amount()).isEqualTo(300.0);
        assertThat(needs.get(broccoli.getId()).amount()).isEqualTo(200.0);
    }

    @Test
    void fridgeItemsCoverFoodsWithTheSameMainWord() {
        assertThat(SmartShoppingService.inFridge("Rice, white, cooked", List.of("rice"))).isTrue();
        assertThat(SmartShoppingService.inFridge("Broccoli, cooked", List.of("broccoli"))).isTrue();
        assertThat(SmartShoppingService.inFridge("Chicken breast, cooked", List.of("chicken breast"))).isTrue();
        assertThat(SmartShoppingService.inFridge("Salmon, Atlantic, cooked", List.of("rice", "milk"))).isFalse();
    }
}
