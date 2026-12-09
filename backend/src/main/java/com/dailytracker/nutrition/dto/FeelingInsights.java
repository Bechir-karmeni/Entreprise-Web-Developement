package com.dailytracker.nutrition.dto;

import java.util.List;
import java.util.Map;

/**
 * What the last 30 days of ratings show: how many meals were rated, average fullness and energy, the average
 * fullness per meal, and the foods (eaten in at least two rated meals) that kept the user fullest or least full.
 */
public record FeelingInsights(int ratedMeals, Double averageFullness, Double averageEnergy, Map<String, Double> fullnessByMeal,
                              List<FoodFeeling> mostFilling, List<FoodFeeling> leastFilling) {

    public record FoodFeeling(String name, double averageFullness, int meals) {
    }
}
