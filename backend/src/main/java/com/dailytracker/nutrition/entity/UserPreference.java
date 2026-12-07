package com.dailytracker.nutrition.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/** Per-user settings: interface language and the day the lunch tip was closed. */
@Entity
@Table(name = "user_preferences")
public class UserPreference {

    @Id
    @Column(name = "user_id", nullable = false, updatable = false)
    private UUID userId;

    @Column(nullable = false, length = 2)
    private String language;

    @Column(name = "lunch_tip_dismissed_on")
    private LocalDate lunchTipDismissedOn;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected UserPreference() {
        // required by JPA
    }

    public UserPreference(UUID userId) {
        this.userId = userId;
        this.language = "en";
        this.updatedAt = Instant.now();
    }

    public UUID getUserId() { return userId; }
    public String getLanguage() { return language; }
    public LocalDate getLunchTipDismissedOn() { return lunchTipDismissedOn; }

    public void setLanguage(String language) {
        this.language = language;
        this.updatedAt = Instant.now();
    }

    public void setLunchTipDismissedOn(LocalDate day) {
        this.lunchTipDismissedOn = day;
        this.updatedAt = Instant.now();
    }
}
