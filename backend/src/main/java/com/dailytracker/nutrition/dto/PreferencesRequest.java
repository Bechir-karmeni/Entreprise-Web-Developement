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
        Boolean weeklyReport
) {
}
