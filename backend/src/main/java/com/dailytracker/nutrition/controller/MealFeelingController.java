package com.dailytracker.nutrition.controller;

import com.dailytracker.nutrition.dto.FeelingInsights;
import com.dailytracker.nutrition.dto.MealFeelingRequest;
import com.dailytracker.nutrition.dto.MealFeelingResponse;
import com.dailytracker.nutrition.service.MealFeelingService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/feelings")
public class MealFeelingController {

    private final MealFeelingService feelings;

    public MealFeelingController(MealFeelingService feelings) {
        this.feelings = feelings;
    }

    /** Saves (or replaces) how one meal felt. */
    @PutMapping
    public MealFeelingResponse save(@AuthenticationPrincipal UUID userId, @Valid @RequestBody MealFeelingRequest request) {
        return feelings.save(userId, request);
    }

    @GetMapping
    public List<MealFeelingResponse> range(@AuthenticationPrincipal UUID userId, @RequestParam LocalDate from, @RequestParam LocalDate to) {
        return feelings.range(userId, from, to);
    }

    /** What the last 30 days of ratings show. */
    @GetMapping("/insights")
    public FeelingInsights insights(@AuthenticationPrincipal UUID userId) {
        return feelings.insights(userId);
    }
}
