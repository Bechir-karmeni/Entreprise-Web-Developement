package com.dailytracker.nutrition.dto;

import com.dailytracker.nutrition.food.Allergen;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

/** Fields left out (null) are not changed. */
public record PreferencesRequest(
        @Pattern(regexp = "en|de", message = "Language must be en or de.") String language,
        LocalDate lunchTipDismissedOn,
        @Size(max = 10) List<Allergen> allergens,
        Boolean weeklyReport,
        /** Option numbers of the avatar, for example "skin=2;hair=5;". An empty string removes the avatar. */
        @Size(max = 120) @Pattern(regexp = "([a-z]{1,12}=[0-9]{1,2};){0,12}", message = "The avatar could not be read.") String avatar,
        LocalDate dayReviewShownOn,
        @Pattern(regexp = "light|dark|system", message = "Theme must be light, dark or system.") String theme,
        Boolean tourDone
) {
    public PreferencesRequest(String language, LocalDate lunchTipDismissedOn, List<Allergen> allergens, Boolean weeklyReport) {
        this(language, lunchTipDismissedOn, allergens, weeklyReport, null, null, null, null);
    }

    public PreferencesRequest(String language, LocalDate lunchTipDismissedOn, List<Allergen> allergens, Boolean weeklyReport,
                              String avatar, LocalDate dayReviewShownOn) {
        this(language, lunchTipDismissedOn, allergens, weeklyReport, avatar, dayReviewShownOn, null, null);
    }
}
