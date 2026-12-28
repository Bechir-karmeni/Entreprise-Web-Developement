package com.dailytracker.nutrition.dto;

import com.dailytracker.nutrition.food.Allergen;

import java.time.LocalDate;
import java.util.List;

public record PreferencesResponse(String language, LocalDate lunchTipDismissedOn, List<Allergen> allergens, boolean weeklyReport,
                                  String avatar, LocalDate dayReviewShownOn, String theme, boolean tourDone) {
}
