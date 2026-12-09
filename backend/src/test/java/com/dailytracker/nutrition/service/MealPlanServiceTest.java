package com.dailytracker.nutrition.service;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.dailytracker.nutrition.dto.MealPlanSetRequest;
import com.dailytracker.nutrition.exception.InvalidRequestException;
import com.dailytracker.nutrition.exception.ResourceNotFoundException;
import com.dailytracker.nutrition.food.MealType;
import com.dailytracker.nutrition.repository.MealPlanRepository;
import com.dailytracker.nutrition.repository.RecipeRepository;
import java.time.LocalDate;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class MealPlanServiceTest {

    private final MealPlanRepository plans = mock(MealPlanRepository.class);
    private final RecipeRepository recipes = mock(RecipeRepository.class);
    private final MealPlanService service = new MealPlanService(plans, recipes, HouseholdLookup.SOLO);
    private final UUID userId = UUID.randomUUID();

    @Test
    void rangeRejectsEndBeforeStart() {
        assertThrows(InvalidRequestException.class,
                () -> service.range(userId, LocalDate.of(2026, 10, 26), LocalDate.of(2026, 10, 20)));
    }

    @Test
    void rangeRejectsMoreThanThirtyOneDays() {
        assertThrows(InvalidRequestException.class,
                () -> service.range(userId, LocalDate.of(2026, 1, 1), LocalDate.of(2026, 3, 1)));
    }

    @Test
    void setRejectsUnknownRecipe() {
        UUID recipeId = UUID.randomUUID();
        assertThrows(ResourceNotFoundException.class,
                () -> service.set(userId, new MealPlanSetRequest(LocalDate.of(2026, 10, 26), MealType.LUNCH, recipeId)));
    }

    @Test
    void setRejectsAnotherUsersPrivateRecipe() {
        UUID recipeId = UUID.randomUUID();
        com.dailytracker.nutrition.entity.Recipe someoneElses = org.mockito.Mockito.mock(com.dailytracker.nutrition.entity.Recipe.class);
        when(someoneElses.getOwnerUserId()).thenReturn(UUID.randomUUID());
        when(recipes.findById(recipeId)).thenReturn(java.util.Optional.of(someoneElses));
        assertThrows(ResourceNotFoundException.class,
                () -> service.set(userId, new MealPlanSetRequest(LocalDate.of(2026, 10, 26), MealType.LUNCH, recipeId)));
    }
}
