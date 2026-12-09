package com.dailytracker.nutrition.service;

import com.dailytracker.nutrition.dto.FoodResponse;
import com.dailytracker.nutrition.entity.Food;
import com.dailytracker.nutrition.exception.ResourceNotFoundException;
import com.dailytracker.nutrition.food.FoodGrade;
import com.dailytracker.nutrition.repository.FoodRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;
import java.util.UUID;

/** Healthier swaps: foods of the same kind with a better food grade, closest in energy first. */
@Service
public class FoodSwapService {

    static final int MAX_SWAPS = 3;

    private final FoodRepository foods;

    public FoodSwapService(FoodRepository foods) {
        this.foods = foods;
    }

    @Transactional(readOnly = true)
    public List<FoodResponse> swaps(UUID userId, UUID foodId) {
        Food food = foods.findById(foodId)
                .filter(found -> found.getOwnerUserId() == null || found.getOwnerUserId().equals(userId))
                .orElseThrow(() -> new ResourceNotFoundException("Food not found."));
        return swaps(food, foods.findByCategory(food.getCategory()), userId);
    }

    static List<FoodResponse> swaps(Food food, List<Food> sameCategory, UUID userId) {
        String grade = FoodGrade.of(food);
        if (grade == null || "A".equals(grade)) {
            return List.of();
        }
        double energy = per100(food);
        return sameCategory.stream()
                .filter(other -> !other.getId().equals(food.getId()))
                .filter(other -> other.getOwnerUserId() == null || other.getOwnerUserId().equals(userId))
                .filter(other -> FoodGrade.rank(FoodGrade.of(other)) < FoodGrade.rank(grade))
                .sorted(Comparator.comparingInt((Food other) -> FoodGrade.rank(FoodGrade.of(other)))
                        .thenComparingDouble(other -> Math.abs(per100(other) - energy)))
                .limit(MAX_SWAPS)
                .map(FoodResponse::from)
                .toList();
    }

    private static double per100(Food food) {
        return food.getServingSize() <= 0 ? food.getCalories() : food.getCalories() * 100 / food.getServingSize();
    }
}
