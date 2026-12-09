package com.dailytracker.nutrition.service;

import com.dailytracker.nutrition.dto.MealPlanSetRequest;
import com.dailytracker.nutrition.dto.MealPrepRequest;
import com.dailytracker.nutrition.dto.MealPrepResponse;
import com.dailytracker.nutrition.entity.Recipe;
import com.dailytracker.nutrition.exception.InvalidRequestException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Meal prep: cook a recipe once, eat it over several days. Plans one portion per day, can put the cooked portions in
 * the fridge (cooked food keeps about 3 days) and add the ingredients for all portions to the shopping list.
 */
@Service
public class MealPrepService {

    /** Days cooked food keeps in the fridge. Portions for later days should be frozen. */
    static final int COOKED_KEEPS_DAYS = 3;

    private final RecipeService recipes;
    private final MealPlanService plans;
    private final FridgeService fridge;
    private final RecipeShoppingService shopping;
    private final Clock clock;

    public MealPrepService(RecipeService recipes, MealPlanService plans, FridgeService fridge, RecipeShoppingService shopping, Clock clock) {
        this.recipes = recipes;
        this.plans = plans;
        this.fridge = fridge;
        this.shopping = shopping;
        this.clock = clock;
    }

    @Transactional
    public MealPrepResponse prepare(UUID userId, MealPrepRequest request) {
        LocalDate today = LocalDate.now(clock);
        if (request.startDate().isBefore(today) || request.startDate().isAfter(today.plusDays(30))) {
            throw new InvalidRequestException("Choose a start day within the next 30 days.");
        }
        Recipe recipe = recipes.visible(userId, request.recipeId());
        List<LocalDate> days = new ArrayList<>();
        for (int i = 0; i < request.portions(); i++) {
            LocalDate day = request.startDate().plusDays(i);
            plans.set(userId, new MealPlanSetRequest(day, request.mealType(), recipe.getId()));
            days.add(day);
        }
        String fridgeItem = null;
        LocalDate useBy = null;
        if (request.addToFridge()) {
            useBy = request.startDate().plusDays(COOKED_KEEPS_DAYS);
            fridgeItem = leftoverName(recipe.getName());
            fridge.add(userId, fridgeItem, useBy);
        }
        int shoppingItems = request.addToShopping() ? shopping.addIngredients(userId, recipe.getId(), request.portions(), null).size() : 0;
        return new MealPrepResponse(days, fridgeItem, useBy, shoppingItems, request.portions() > COOKED_KEEPS_DAYS + 1);
    }

    /** "<recipe> (meal prep)", shortened to the fridge's 100-character limit. */
    static String leftoverName(String recipeName) {
        String suffix = " (meal prep)";
        String name = recipeName.length() + suffix.length() > 100 ? recipeName.substring(0, 100 - suffix.length()) : recipeName;
        return name + suffix;
    }
}
