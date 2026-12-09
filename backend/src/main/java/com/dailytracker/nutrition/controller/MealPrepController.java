package com.dailytracker.nutrition.controller;

import com.dailytracker.nutrition.dto.MealPrepRequest;
import com.dailytracker.nutrition.dto.MealPrepResponse;
import com.dailytracker.nutrition.service.MealPrepService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/meal-prep")
public class MealPrepController {

    private final MealPrepService mealPrep;

    public MealPrepController(MealPrepService mealPrep) {
        this.mealPrep = mealPrep;
    }

    /** Plans a recipe over several days, and optionally stocks the fridge and the shopping list. */
    @PostMapping
    public MealPrepResponse prepare(@AuthenticationPrincipal UUID userId, @Valid @RequestBody MealPrepRequest request) {
        return mealPrep.prepare(userId, request);
    }
}
