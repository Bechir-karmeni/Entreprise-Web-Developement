package com.dailytracker.nutrition.repository;

import com.dailytracker.nutrition.entity.UserBadge;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface UserBadgeRepository extends JpaRepository<UserBadge, UserBadge.Key> {
    List<UserBadge> findByUserId(UUID userId);
}
