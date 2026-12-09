package com.dailytracker.nutrition.controller;

import com.dailytracker.nutrition.dto.GamificationResponse;
import com.dailytracker.nutrition.service.GamificationService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/gamification")
public class GamificationController {

    private final GamificationService gamification;

    public GamificationController(GamificationService gamification) {
        this.gamification = gamification;
    }

    /** Level, XP, streak, this week's challenges and all badges. Newly earned badges are saved and listed. */
    @GetMapping
    public GamificationResponse overview(@AuthenticationPrincipal UUID userId) {
        return gamification.overview(userId);
    }
}
