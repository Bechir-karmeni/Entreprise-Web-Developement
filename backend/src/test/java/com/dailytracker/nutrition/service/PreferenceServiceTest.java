package com.dailytracker.nutrition.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import com.dailytracker.nutrition.dto.PreferencesRequest;
import com.dailytracker.nutrition.dto.PreferencesResponse;
import com.dailytracker.nutrition.entity.UserPreference;
import com.dailytracker.nutrition.repository.UserPreferenceRepository;
import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class PreferenceServiceTest {

    private static final UUID USER = UUID.randomUUID();

    @Mock
    private UserPreferenceRepository repository;

    @Test
    void userWithoutSavedSettingsGetsDefaults() {
        when(repository.findById(USER)).thenReturn(Optional.empty());
        PreferencesResponse response = new PreferenceService(repository).get(USER);
        assertEquals("en", response.language());
        assertNull(response.lunchTipDismissedOn());
    }

    @Test
    void updateChangesOnlyTheFieldsThatAreSent() {
        UserPreference saved = new UserPreference(USER);
        saved.setLunchTipDismissedOn(LocalDate.of(2026, 12, 1));
        when(repository.findById(USER)).thenReturn(Optional.of(saved));
        when(repository.save(any(UserPreference.class))).thenAnswer(invocation -> invocation.getArgument(0));

        PreferencesResponse response = new PreferenceService(repository).update(USER, new PreferencesRequest("de", null, null, null));

        assertEquals("de", response.language());
        assertEquals(LocalDate.of(2026, 12, 1), response.lunchTipDismissedOn());
    }

    @Test
    void avatarAndReviewDayAreSavedAndAnEmptyAvatarRemovesIt() {
        UserPreference saved = new UserPreference(USER);
        when(repository.findById(USER)).thenReturn(Optional.of(saved));
        when(repository.save(any(UserPreference.class))).thenAnswer(invocation -> invocation.getArgument(0));
        PreferenceService service = new PreferenceService(repository);

        PreferencesResponse response = service.update(USER,
                new PreferencesRequest(null, null, null, null, "skin=2;hair=5;", LocalDate.of(2026, 12, 17)));
        assertEquals("skin=2;hair=5;", response.avatar());
        assertEquals(LocalDate.of(2026, 12, 17), response.dayReviewShownOn());
        assertEquals("en", response.language());

        assertNull(service.update(USER, new PreferencesRequest(null, null, null, null, "", null)).avatar());
        assertEquals(LocalDate.of(2026, 12, 17), saved.getDayReviewShownOn());
    }

    @Test
    void themeAndTourAreSaved() {
        UserPreference saved = new UserPreference(USER);
        when(repository.findById(USER)).thenReturn(Optional.of(saved));
        when(repository.save(any(UserPreference.class))).thenAnswer(invocation -> invocation.getArgument(0));
        PreferenceService service = new PreferenceService(repository);
        assertEquals("light", service.update(USER, new PreferencesRequest(null, null, null, null)).theme());
        PreferencesResponse response = service.update(USER, new PreferencesRequest(null, null, null, null, null, null, "dark", true));
        assertEquals("dark", response.theme());
        assertEquals(true, response.tourDone());
    }
}
