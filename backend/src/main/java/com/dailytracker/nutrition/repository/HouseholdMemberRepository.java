package com.dailytracker.nutrition.repository;

import com.dailytracker.nutrition.entity.HouseholdMember;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface HouseholdMemberRepository extends JpaRepository<HouseholdMember, UUID> {
    List<HouseholdMember> findByHouseholdIdOrderByJoinedAtAsc(UUID householdId);

    long countByHouseholdId(UUID householdId);

    void deleteByHouseholdId(UUID householdId);
}
