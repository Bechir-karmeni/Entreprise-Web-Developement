package com.dailytracker.nutrition.service;

import com.dailytracker.nutrition.dto.PreferencesRequest;
import com.dailytracker.nutrition.dto.PreferencesResponse;
import com.dailytracker.nutrition.entity.UserPreference;
import com.dailytracker.nutrition.repository.UserPreferenceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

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
                .orElseGet(() -> new PreferencesResponse("en", null));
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
        return toResponse(preferences.save(preference));
    }

    private static PreferencesResponse toResponse(UserPreference preference) {
        return new PreferencesResponse(preference.getLanguage(), preference.getLunchTipDismissedOn());
    }
}
