package com.dailytracker.nutrition.dto;

import java.util.UUID;

/**
 * Amount of one food for the whole recipe. The barcode is set only for foods imported from Open Food Facts,
 * so the shopping list can look up store prices for it; it is null otherwise. The food carries its nutrition
 * per serving, so the recipe editor can show a live label; it is null where it is not needed.
 */
public record RecipeIngredientResponse(UUID foodId, String foodName, double grams, String barcode, FoodResponse food) {

    public RecipeIngredientResponse(UUID foodId, String foodName, double grams, String barcode) {
        this(foodId, foodName, grams, barcode, null);
    }
}
