package com.dailytracker.nutrition.dto;

import java.util.List;

import com.dailytracker.nutrition.dto.RecipeResponse;

/** One of our recipes, with how many of its ingredients the user has in the fridge. */
/** A recipe that uses fridge items. useSoon lists the matched items that expire within two days (or already did). */
public record OwnFridgeMatch(RecipeResponse recipe, int matchedIngredients, int totalIngredients, List<String> useSoon) {
}
