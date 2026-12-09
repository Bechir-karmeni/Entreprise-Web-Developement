package com.dailytracker.nutrition.dto;

import java.time.LocalDate;
import java.util.List;

/**
 * What meal prep did: the planned days, the leftovers put in the fridge (name and use-by date, or null),
 * how many ingredients went on the shopping list, and whether some portions should be frozen.
 */
public record MealPrepResponse(List<LocalDate> plannedDays, String fridgeItem, LocalDate useBy, int shoppingItems, boolean freezeSome) {
}
