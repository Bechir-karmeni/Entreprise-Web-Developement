package com.dailytracker.nutrition.dto;

import java.util.List;

/**
 * Result of building the shopping list from the meal plan: what was added, and what was skipped because it is
 * already in the fridge or already on the list (not checked off).
 */
public record SmartShoppingResponse(List<ShoppingItemResponse> added, List<String> inFridge, List<String> alreadyListed) {
}
