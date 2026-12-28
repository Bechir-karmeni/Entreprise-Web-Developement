package com.dailytracker.nutrition.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/** Per-user settings: language, the day the lunch tip was closed, allergies and the weekly report. */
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

    /** Comma-separated allergen names (see Allergen), empty when none. */
    @Column(nullable = false, length = 200)
    private String allergens = "";

    @Column(name = "weekly_report", nullable = false)
    private boolean weeklyReport;

    @Column(length = 120)
    private String avatar;

    @Column(name = "day_review_shown_on")
    private LocalDate dayReviewShownOn;

    @Column(nullable = false, length = 6)
    private String theme = "light";

    @Column(name = "tour_done", nullable = false)
    private boolean tourDone;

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
    public String getAllergens() { return allergens; }
    public boolean isWeeklyReport() { return weeklyReport; }
    public String getAvatar() { return avatar; }
    public LocalDate getDayReviewShownOn() { return dayReviewShownOn; }
    public String getTheme() { return theme; }
    public boolean isTourDone() { return tourDone; }

    public void setTheme(String theme) {
        this.theme = theme;
        this.updatedAt = Instant.now();
    }

    public void setTourDone(boolean tourDone) {
        this.tourDone = tourDone;
        this.updatedAt = Instant.now();
    }

    public void setAvatar(String avatar) {
        this.avatar = avatar;
        this.updatedAt = Instant.now();
    }

    public void setDayReviewShownOn(LocalDate day) {
        this.dayReviewShownOn = day;
        this.updatedAt = Instant.now();
    }

    public void setAllergens(String allergens) {
        this.allergens = allergens;
        this.updatedAt = Instant.now();
    }

    public void setWeeklyReport(boolean weeklyReport) {
        this.weeklyReport = weeklyReport;
        this.updatedAt = Instant.now();
    }

    public void setLanguage(String language) {
        this.language = language;
        this.updatedAt = Instant.now();
    }

    public void setLunchTipDismissedOn(LocalDate day) {
        this.lunchTipDismissedOn = day;
        this.updatedAt = Instant.now();
    }
}
