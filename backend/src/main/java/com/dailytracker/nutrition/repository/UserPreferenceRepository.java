package com.dailytracker.nutrition.repository;

import com.dailytracker.nutrition.entity.UserPreference;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface UserPreferenceRepository extends JpaRepository<UserPreference, UUID> {
    java.util.List<UserPreference> findByWeeklyReportTrue();
}
