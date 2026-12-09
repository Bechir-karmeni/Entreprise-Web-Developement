package com.dailytracker.nutrition.service;

import com.dailytracker.nutrition.dto.FeelingInsights;
import com.dailytracker.nutrition.dto.MealFeelingRequest;
import com.dailytracker.nutrition.dto.MealFeelingResponse;
import com.dailytracker.nutrition.entity.FoodLogEntry;
import com.dailytracker.nutrition.entity.MealFeeling;
import com.dailytracker.nutrition.exception.InvalidRequestException;
import com.dailytracker.nutrition.food.MealType;
import com.dailytracker.nutrition.repository.FoodLogRepository;
import com.dailytracker.nutrition.repository.MealFeelingRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** Hunger and mood journal: one rating per meal and day, and what 30 days of ratings say about the foods eaten. */
@Service
public class MealFeelingService {

    static final int INSIGHT_DAYS = 30;
    static final int MIN_MEALS_PER_FOOD = 2;

    private final MealFeelingRepository feelings;
    private final FoodLogRepository foodLog;
    private final Clock clock;

    public MealFeelingService(MealFeelingRepository feelings, FoodLogRepository foodLog, Clock clock) {
        this.feelings = feelings;
        this.foodLog = foodLog;
        this.clock = clock;
    }

    @Transactional
    public MealFeelingResponse save(UUID userId, MealFeelingRequest request) {
        if (request.date().isAfter(LocalDate.now(clock))) {
            throw new InvalidRequestException("You can only rate meals you have eaten.");
        }
        MealFeeling feeling = feelings.findById(new MealFeeling.Key(userId, request.date(), request.mealType()))
                .orElseGet(() -> new MealFeeling(userId, request.date(), request.mealType()));
        String note = request.note() == null || request.note().isBlank() ? null : request.note().trim();
        feeling.set(request.fullness(), request.energy(), note);
        return toResponse(feelings.save(feeling));
    }

    @Transactional(readOnly = true)
    public List<MealFeelingResponse> range(UUID userId, LocalDate from, LocalDate to) {
        if (to.isBefore(from) || ChronoUnit.DAYS.between(from, to) > 92) {
            throw new InvalidRequestException("Choose a range of at most three months.");
        }
        return feelings.findByUserIdAndLogDateBetween(userId, from, to).stream().map(MealFeelingService::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public FeelingInsights insights(UUID userId) {
        LocalDate today = LocalDate.now(clock);
        LocalDate from = today.minusDays(INSIGHT_DAYS - 1L);
        return insights(feelings.findByUserIdAndLogDateBetween(userId, from, today),
                foodLog.findByUserIdAndLogDateBetweenOrderByLogDateAsc(userId, from, today));
    }

    static FeelingInsights insights(List<MealFeeling> rated, List<FoodLogEntry> entries) {
        if (rated.isEmpty()) {
            return new FeelingInsights(0, null, null, Map.of(), List.of(), List.of());
        }
        Map<String, List<Integer>> byMeal = new LinkedHashMap<>();
        for (MealType meal : MealType.values()) {
            byMeal.put(meal.name(), new ArrayList<>());
        }
        Map<String, List<Integer>> byFood = new HashMap<>();
        for (MealFeeling feeling : rated) {
            byMeal.get(feeling.getMealType().name()).add(feeling.getFullness());
            entries.stream()
                    .filter(entry -> entry.getLogDate().equals(feeling.getLogDate()) && entry.getMealType() == feeling.getMealType())
                    .map(entry -> entry.getFoodName().trim())
                    .distinct()
                    .forEach(name -> byFood.computeIfAbsent(name, key -> new ArrayList<>()).add(feeling.getFullness()));
        }
        Map<String, Double> fullnessByMeal = new LinkedHashMap<>();
        byMeal.forEach((meal, values) -> {
            if (!values.isEmpty()) fullnessByMeal.put(meal, average(values));
        });
        List<FeelingInsights.FoodFeeling> foods = byFood.entrySet().stream()
                .filter(entry -> entry.getValue().size() >= MIN_MEALS_PER_FOOD)
                .map(entry -> new FeelingInsights.FoodFeeling(entry.getKey(), average(entry.getValue()), entry.getValue().size()))
                .toList();
        Comparator<FeelingInsights.FoodFeeling> fullest = Comparator.comparingDouble(FeelingInsights.FoodFeeling::averageFullness)
                .reversed().thenComparing(FeelingInsights.FoodFeeling::name);
        List<FeelingInsights.FoodFeeling> most = foods.stream().filter(food -> food.averageFullness() >= 3.5).sorted(fullest).limit(3).toList();
        List<FeelingInsights.FoodFeeling> least = foods.stream().filter(food -> food.averageFullness() <= 2.5)
                .sorted(fullest.reversed()).limit(3).toList();
        return new FeelingInsights(rated.size(),
                average(rated.stream().map(MealFeeling::getFullness).toList()),
                average(rated.stream().map(MealFeeling::getEnergy).toList()),
                fullnessByMeal, most, least);
    }

    private static double average(List<Integer> values) {
        return Math.round(values.stream().mapToInt(Integer::intValue).average().orElse(0) * 10) / 10.0;
    }

    private static MealFeelingResponse toResponse(MealFeeling feeling) {
        return new MealFeelingResponse(feeling.getLogDate(), feeling.getMealType(), feeling.getFullness(), feeling.getEnergy(), feeling.getNote());
    }
}
