package com.dailytracker.nutrition.dto;

import com.dailytracker.nutrition.food.MealType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.util.UUID;

/** Cook one recipe in several portions: one portion per day, starting on startDate, at the same meal. */
public record MealPrepRequest(
        @NotNull UUID recipeId,
        @Min(2) @Max(6) int portions,
        @NotNull LocalDate startDate,
        @NotNull MealType mealType,
        boolean addToShopping,
        boolean addToFridge
) {
}
