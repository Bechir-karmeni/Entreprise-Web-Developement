package com.dailytracker.nutrition.service;

import com.dailytracker.nutrition.dto.PreferencesRequest;
import com.dailytracker.nutrition.dto.PreferencesResponse;
import com.dailytracker.nutrition.entity.UserPreference;
import com.dailytracker.nutrition.repository.UserPreferenceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;
import com.dailytracker.nutrition.food.Allergen;

/** Settings that used to be kept in the browser. A user without a row gets the defaults. */
@Service
public class PreferenceService {

    private final UserPreferenceRepository preferences;

    public PreferenceService(UserPreferenceRepository preferences) {
        this.preferences = preferences;
    }

    @Transactional(readOnly = true)
    public PreferencesResponse get(UUID userId) {
        return preferences.findById(userId).map(PreferenceService::toResponse)
                .orElseGet(() -> new PreferencesResponse("en", null, List.of(), false, null, null, "light", false));
    }

    @Transactional
    public PreferencesResponse update(UUID userId, PreferencesRequest request) {
        UserPreference preference = preferences.findById(userId).orElseGet(() -> new UserPreference(userId));
        if (request.language() != null) {
            preference.setLanguage(request.language());
        }
        if (request.lunchTipDismissedOn() != null) {
            preference.setLunchTipDismissedOn(request.lunchTipDismissedOn());
        }
        if (request.allergens() != null) {
            preference.setAllergens(request.allergens().stream().distinct().map(Enum::name).sorted().collect(Collectors.joining(",")));
        }
        if (request.weeklyReport() != null) {
            preference.setWeeklyReport(request.weeklyReport());
        }
        if (request.avatar() != null) {
            preference.setAvatar(request.avatar().isEmpty() ? null : request.avatar());
        }
        if (request.dayReviewShownOn() != null) {
            preference.setDayReviewShownOn(request.dayReviewShownOn());
        }
        if (request.theme() != null) {
            preference.setTheme(request.theme());
        }
        if (request.tourDone() != null) {
            preference.setTourDone(request.tourDone());
        }
        return toResponse(preferences.save(preference));
    }

    private static PreferencesResponse toResponse(UserPreference preference) {
        return new PreferencesResponse(preference.getLanguage(), preference.getLunchTipDismissedOn(),
                allergens(preference.getAllergens()), preference.isWeeklyReport(), preference.getAvatar(),
                preference.getDayReviewShownOn(), preference.getTheme(), preference.isTourDone());
    }

    /** The stored comma list as allergens; unknown names (from an older version) are skipped. */
    static List<Allergen> allergens(String stored) {
        if (stored == null || stored.isBlank()) {
            return List.of();
        }
        return Arrays.stream(stored.split(","))
                .map(String::trim)
                .filter(name -> Arrays.stream(Allergen.values()).anyMatch(value -> value.name().equals(name)))
                .map(Allergen::valueOf)
                .toList();
    }
}
