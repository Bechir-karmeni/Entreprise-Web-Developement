package com.dailytracker.nutrition.dto;

import com.dailytracker.nutrition.food.MealType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

/** How a meal felt: 1 = very low, 5 = very high. */
public record MealFeelingRequest(
        @NotNull LocalDate date,
        @NotNull MealType mealType,
        @Min(1) @Max(5) int fullness,
        @Min(1) @Max(5) int energy,
        @Size(max = 200) String note
) {
}
