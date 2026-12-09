package com.dailytracker.nutrition.service;

import com.dailytracker.nutrition.dto.RecipeRequest;
import com.dailytracker.nutrition.dto.RecipeResponse;
import com.dailytracker.nutrition.entity.Food;
import com.dailytracker.nutrition.entity.Recipe;
import com.dailytracker.nutrition.exception.InvalidRequestException;
import com.dailytracker.nutrition.exception.ResourceNotFoundException;
import com.dailytracker.nutrition.food.FoodCategory;
import com.dailytracker.nutrition.repository.FoodRepository;
import com.dailytracker.nutrition.repository.RecipeRepository;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class RecipeServiceOwnTest {

    private final RecipeRepository recipes = mock(RecipeRepository.class);
    private final FoodRepository foods = mock(FoodRepository.class);
    private final RecipeService service = new RecipeService(recipes, foods, HouseholdLookup.SOLO);
    private final UUID me = UUID.randomUUID();

    private final Food oats = new Food("Oats", FoodCategory.GRAIN, 100, "g", 380, 13, 60, 7, 10);
    private final Food milk = new Food("Milk", FoodCategory.DAIRY, 100, "ml", 64, 3.4, 4.8, 3.6, 0);

    private RecipeRequest request(UUID... foodIds) {
        return new RecipeRequest("  Porridge  ", "Warm", 2, 10, List.of("VEGETARIAN", "VEGETARIAN"),
                List.of("Cook", " ", "Serve"),
                java.util.Arrays.stream(foodIds).map(id -> new RecipeRequest.Ingredient(id, 100)).toList());
    }

    @Test
    void createsARecipeWithNutritionPerServingFromItsIngredients() {
        when(foods.findById(oats.getId())).thenReturn(Optional.of(oats));
        when(foods.findById(milk.getId())).thenReturn(Optional.of(milk));
        when(recipes.save(any(Recipe.class))).thenAnswer(call -> call.getArgument(0));

        RecipeResponse created = service.create(me, request(oats.getId(), milk.getId()));

        assertThat(created.name()).isEqualTo("Porridge");
        assertThat(created.own()).isTrue();
        assertThat(created.tags()).containsExactly("VEGETARIAN");
        assertThat(created.steps()).containsExactly("Cook", "Serve");
        // (380 + 64) kcal for 2 servings
        assertThat(created.perServing().calories()).isEqualTo(222);
    }

    @Test
    void rejectsAnotherUsersCustomFoodAsIngredient() {
        Food someoneElses = new Food(UUID.randomUUID(), "Secret sauce", null, FoodCategory.OTHER, 100, "g", 100, 0, 0, 0, 0, java.util.Set.of());
        when(foods.findById(someoneElses.getId())).thenReturn(Optional.of(someoneElses));

        assertThatThrownBy(() -> service.create(me, request(someoneElses.getId()))).isInstanceOf(InvalidRequestException.class);
    }

    @Test
    void hidesOtherUsersRecipesAndProtectsStarterRecipes() {
        Recipe mine = new Recipe(me, "Mine", "", 1, 5, "", "");
        Recipe theirs = new Recipe(UUID.randomUUID(), "Theirs", "", 1, 5, "", "");
        Recipe starter = mock(Recipe.class);
        UUID starterId = UUID.randomUUID();
        when(starter.getOwnerUserId()).thenReturn(null);
        when(recipes.findById(theirs.getId())).thenReturn(Optional.of(theirs));
        when(recipes.findById(starterId)).thenReturn(Optional.of(starter));
        when(recipes.findAllByOrderByNameAsc()).thenReturn(List.of(mine, theirs));

        assertThat(service.listFor(me)).extracting(RecipeResponse::name).containsExactly("Mine");
        assertThatThrownBy(() -> service.get(me, theirs.getId())).isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> service.delete(me, starterId)).isInstanceOf(InvalidRequestException.class);
    }
}
