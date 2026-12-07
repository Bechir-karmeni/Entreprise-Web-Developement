package com.dailytracker.nutrition.dto;

import jakarta.validation.constraints.Pattern;

import java.time.LocalDate;

/** Fields left out (null) are not changed. */
public record PreferencesRequest(
        @Pattern(regexp = "en|de", message = "Language must be en or de.") String language,
        LocalDate lunchTipDismissedOn
) {
}
