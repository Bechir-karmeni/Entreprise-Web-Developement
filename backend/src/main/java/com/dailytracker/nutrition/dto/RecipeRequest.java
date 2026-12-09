package com.dailytracker.nutrition.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.UUID;

/** A recipe the user writes. Nutrition, allergens and the label are calculated from the ingredients. */
public record RecipeRequest(
        @NotBlank @Size(max = 150) String name,
        @Size(max = 500) String description,
        @Min(1) @Max(12) int servings,
        @Min(1) @Max(600) int prepMinutes,
        @Size(max = 3) List<@Pattern(regexp = "VEGETARIAN|QUICK|HIGH_PROTEIN") String> tags,
        @Size(max = 30) List<@NotBlank @Size(max = 300) String> steps,
        @NotEmpty(message = "Add at least one ingredient.") @Size(max = 25) List<@Valid Ingredient> ingredients
) {
    public record Ingredient(@NotNull UUID foodId, @Positive @Max(5000) double grams) {
    }
}
