package com.dailytracker.nutrition.dto;

import java.time.LocalDate;

public record PreferencesResponse(String language, LocalDate lunchTipDismissedOn) {
}
