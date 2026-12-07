package com.dailytracker.nutrition.controller;

import com.dailytracker.nutrition.dto.PreferencesRequest;
import com.dailytracker.nutrition.dto.PreferencesResponse;
import com.dailytracker.nutrition.dto.UserSummary;
import com.dailytracker.nutrition.service.PreferenceService;
import com.dailytracker.nutrition.service.UserService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;
    private final PreferenceService preferenceService;

    public UserController(UserService userService, PreferenceService preferenceService) {
        this.userService = userService;
        this.preferenceService = preferenceService;
    }

    @GetMapping("/me")
    public UserSummary me(@AuthenticationPrincipal UUID userId) {
        return userService.getUser(userId);
    }

    @GetMapping("/me/preferences")
    public PreferencesResponse preferences(@AuthenticationPrincipal UUID userId) {
        return preferenceService.get(userId);
    }

    @PatchMapping("/me/preferences")
    public PreferencesResponse updatePreferences(@AuthenticationPrincipal UUID userId,
                                                 @Valid @RequestBody PreferencesRequest request) {
        return preferenceService.update(userId, request);
    }
}
