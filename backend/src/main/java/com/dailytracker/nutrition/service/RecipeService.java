package com.dailytracker.nutrition.service;

import com.dailytracker.nutrition.dto.NutrientTotals;
import com.dailytracker.nutrition.dto.FoodResponse;
import com.dailytracker.nutrition.dto.RecipeIngredientResponse;
import com.dailytracker.nutrition.dto.RecipeResponse;
import com.dailytracker.nutrition.entity.Food;
import com.dailytracker.nutrition.entity.Recipe;
import com.dailytracker.nutrition.entity.RecipeIngredient;
import com.dailytracker.nutrition.exception.ResourceNotFoundException;
import com.dailytracker.nutrition.food.Allergen;
import com.dailytracker.nutrition.dto.RecipeRequest;
import com.dailytracker.nutrition.exception.InvalidRequestException;
import com.dailytracker.nutrition.repository.FoodRepository;
import com.dailytracker.nutrition.repository.RecipeRepository;
import java.util.ArrayList;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class RecipeService {

    private final RecipeRepository recipes;
    private final FoodRepository foods;

    private final HouseholdLookup households;

    public RecipeService(RecipeRepository recipes, FoodRepository foods, HouseholdLookup households) {
        this.households = households;
        this.recipes = recipes;
        this.foods = foods;
    }

    /** The app's starter recipes (no owner). */
    @Transactional(readOnly = true)
    public List<RecipeResponse> list() {
        return recipes.findAllByOrderByNameAsc().stream()
                .filter(recipe -> recipe.getOwnerUserId() == null)
                .map(RecipeService::toResponse).toList();
    }

    /** Starter recipes plus the recipes of the user and their household. Other users' recipes are never included. */
    @Transactional(readOnly = true)
    public List<RecipeResponse> listFor(UUID userId) {
        Set<UUID> people = households.members(userId);
        return recipes.findAllByOrderByNameAsc().stream()
                .filter(recipe -> recipe.getOwnerUserId() == null || people.contains(recipe.getOwnerUserId()))
                .map(recipe -> toResponse(recipe, userId)).toList();
    }

    @Transactional(readOnly = true)
    public RecipeResponse get(UUID userId, UUID id) {
        return toResponse(visible(userId, id), userId);
    }

    @Transactional
    public RecipeResponse create(UUID userId, RecipeRequest request) {
        Recipe recipe = new Recipe(userId, request.name().trim(), description(request), request.servings(), request.prepMinutes(),
                tags(request), steps(request));
        setIngredients(userId, recipe, request);
        return toResponse(recipes.save(recipe), userId);
    }

    @Transactional
    public RecipeResponse update(UUID userId, UUID id, RecipeRequest request) {
        Recipe recipe = owned(userId, id);
        recipe.update(request.name().trim(), description(request), request.servings(), request.prepMinutes(), tags(request), steps(request));
        setIngredients(userId, recipe, request);
        return toResponse(recipes.save(recipe), userId);
    }

    @Transactional
    public void delete(UUID userId, UUID id) {
        recipes.delete(owned(userId, id));
    }

    /** A starter recipe or one from the user's household. Anyone else's recipe looks like it does not exist. */
    Recipe visible(UUID userId, UUID id) {
        Recipe recipe = recipes.findById(id).orElseThrow(() -> new ResourceNotFoundException("Recipe not found."));
        if (recipe.getOwnerUserId() != null && !households.members(userId).contains(recipe.getOwnerUserId())) {
            throw new ResourceNotFoundException("Recipe not found.");
        }
        return recipe;
    }

    private Recipe owned(UUID userId, UUID id) {
        Recipe recipe = visible(userId, id);
        if (recipe.getOwnerUserId() == null) {
            throw new InvalidRequestException("Starter recipes cannot be changed. Create your own recipe instead.");
        }
        if (!recipe.getOwnerUserId().equals(userId)) {
            throw new InvalidRequestException("Only the person who wrote this recipe can change it.");
        }
        return recipe;
    }

    private void setIngredients(UUID userId, Recipe recipe, RecipeRequest request) {
        List<Food> foodList = new ArrayList<>();
        List<Double> grams = new ArrayList<>();
        for (RecipeRequest.Ingredient ingredient : request.ingredients()) {
            Food food = foods.findById(ingredient.foodId())
                    .filter(found -> found.getOwnerUserId() == null || found.getOwnerUserId().equals(userId))
                    .orElseThrow(() -> new InvalidRequestException("An ingredient was not found. Choose it again."));
            foodList.add(food);
            grams.add(ingredient.grams());
        }
        recipe.replaceIngredients(foodList, grams);
    }

    private static String description(RecipeRequest request) {
        return request.description() == null ? "" : request.description().trim();
    }

    private static String tags(RecipeRequest request) {
        return request.tags() == null ? "" : String.join(",", request.tags().stream().distinct().toList());
    }

    private static String steps(RecipeRequest request) {
        String joined = request.steps() == null ? "" : String.join("\n", request.steps().stream().map(String::trim).filter(step -> !step.isEmpty()).toList());
        if (joined.length() > 3000) {
            throw new InvalidRequestException("The steps are too long.");
        }
        return joined;
    }

    /** As seen by one user: "own" only for recipes that user wrote (household recipes can be used, not edited). */
    static RecipeResponse toResponse(Recipe recipe, UUID userId) {
        RecipeResponse response = toResponse(recipe);
        boolean own = recipe.getOwnerUserId() != null && recipe.getOwnerUserId().equals(userId);
        return new RecipeResponse(response.id(), response.name(), response.description(), response.servings(), response.prepMinutes(),
                response.tags(), response.perServing(), response.steps(), response.ingredients(), response.allergens(),
                response.allergensKnown(), own);
    }

    static RecipeResponse toResponse(Recipe recipe) {
        List<RecipeIngredientResponse> ingredients = recipe.getIngredients().stream()
                .map(item -> new RecipeIngredientResponse(item.getFood().getId(), item.getFood().getName(), item.getGrams(),
                        RecipeShoppingService.barcodeOf(item.getFood()), FoodResponse.from(item.getFood())))
                .toList();
        Set<Allergen> allergens = EnumSet.noneOf(Allergen.class);
        boolean allergensKnown = true;
        for (RecipeIngredient item : recipe.getIngredients()) {
            allergens.addAll(item.getFood().getAllergens());
            allergensKnown &= item.getFood().isAllergensKnown();
        }
        return new RecipeResponse(
                recipe.getId(),
                recipe.getName(),
                recipe.getDescription(),
                recipe.getServings(),
                recipe.getPrepMinutes(),
                splitTags(recipe.getTags()),
                perServing(recipe.getIngredients(), recipe.getServings()),
                Arrays.stream(recipe.getSteps().split("\n")).map(String::trim).filter(step -> !step.isEmpty()).toList(),
                ingredients,
                allergens.stream().sorted().toList(),
                allergensKnown,
                recipe.getOwnerUserId() != null);
    }

    /** Nutrition of one serving: each food is scaled from its serving size to the grams used in the recipe. */
    static NutrientTotals perServing(List<RecipeIngredient> ingredients, int servings) {
        double calories = 0;
        double protein = 0;
        double carbs = 0;
        double fat = 0;
        double fiber = 0;
        for (RecipeIngredient item : ingredients) {
            Food food = item.getFood();
            double factor = item.getGrams() / food.getServingSize();
            calories += food.getCalories() * factor;
            protein += food.getProtein() * factor;
            carbs += food.getCarbs() * factor;
            fat += food.getFat() * factor;
            fiber += food.getFiber() * factor;
        }
        return new NutrientTotals(
                (int) Math.round(calories / servings),
                round1(protein / servings),
                round1(carbs / servings),
                round1(fat / servings),
                round1(fiber / servings));
    }

    static List<String> splitTags(String tags) {
        return Arrays.stream(tags.split(",")).map(String::trim).filter(tag -> !tag.isEmpty()).toList();
    }

    static double round1(double value) {
        return Math.round(value * 10.0) / 10.0;
    }
}
