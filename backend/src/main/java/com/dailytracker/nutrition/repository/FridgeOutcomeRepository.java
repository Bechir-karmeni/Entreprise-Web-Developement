package com.dailytracker.nutrition.repository;

import com.dailytracker.nutrition.entity.FridgeOutcome;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public interface FridgeOutcomeRepository extends JpaRepository<FridgeOutcome, UUID> {
    List<FridgeOutcome> findByUserIdAndRecordedOnGreaterThanEqual(UUID userId, LocalDate from);

    long countByUserIdAndOutcomeAndRecordedOnGreaterThanEqual(UUID userId, FridgeOutcome.Kind outcome, LocalDate from);
}
