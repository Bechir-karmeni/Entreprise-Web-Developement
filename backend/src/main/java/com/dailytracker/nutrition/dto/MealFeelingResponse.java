package com.dailytracker.nutrition.dto;

import com.dailytracker.nutrition.food.MealType;

import java.time.LocalDate;

public record MealFeelingResponse(LocalDate date, MealType mealType, int fullness, int energy, String note) {
}
