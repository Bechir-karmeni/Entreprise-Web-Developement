package com.dailytracker.nutrition.repository;

import com.dailytracker.nutrition.entity.MealFeeling;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public interface MealFeelingRepository extends JpaRepository<MealFeeling, MealFeeling.Key> {
    List<MealFeeling> findByUserIdAndLogDateBetween(UUID userId, LocalDate from, LocalDate to);
}
