package com.dailytracker.nutrition.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

/** Membership of one user in one household (a user is in at most one). */
@Entity
@Table(name = "household_members")
public class HouseholdMember {

    @Id
    @Column(name = "user_id", nullable = false, updatable = false)
    private UUID userId;

    @Column(name = "household_id", nullable = false, updatable = false)
    private UUID householdId;

    @Column(name = "joined_at", nullable = false, updatable = false)
    private Instant joinedAt;

    protected HouseholdMember() {
        // required by JPA
    }

    public HouseholdMember(UUID userId, UUID householdId) {
        this.userId = userId;
        this.householdId = householdId;
        this.joinedAt = Instant.now();
    }

    public UUID getUserId() { return userId; }
    public UUID getHouseholdId() { return householdId; }
    public Instant getJoinedAt() { return joinedAt; }
}
