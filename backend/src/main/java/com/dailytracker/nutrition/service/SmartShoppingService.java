package com.dailytracker.nutrition.service;

import com.dailytracker.nutrition.dto.ShoppingItemRequest;
import com.dailytracker.nutrition.dto.ShoppingItemResponse;
import com.dailytracker.nutrition.dto.SmartShoppingResponse;
import com.dailytracker.nutrition.entity.Food;
import com.dailytracker.nutrition.entity.MealPlanEntry;
import com.dailytracker.nutrition.entity.Recipe;
import com.dailytracker.nutrition.entity.RecipeIngredient;
import com.dailytracker.nutrition.entity.ShoppingItem;
import com.dailytracker.nutrition.exception.InvalidRequestException;
import com.dailytracker.nutrition.repository.MealPlanRepository;
import com.dailytracker.nutrition.repository.RecipeRepository;
import com.dailytracker.nutrition.repository.ShoppingItemRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Smart shopping list: every ingredient of the recipes planned between two dates (one serving per planned meal),
 * added up per food, minus what is already in the fridge and what is already on the list.
 */
@Service
public class SmartShoppingService {

    static final int MAX_DAYS = 14;

    private final MealPlanRepository plans;
    private final RecipeRepository recipes;
    private final ShoppingItemRepository shoppingItems;
    private final ShoppingListService shopping;
    private final FridgeService fridge;
    private final HouseholdLookup households;

    public SmartShoppingService(MealPlanRepository plans, RecipeRepository recipes, ShoppingItemRepository shoppingItems,
                                ShoppingListService shopping, FridgeService fridge, HouseholdLookup households) {
        this.households = households;
        this.plans = plans;
        this.recipes = recipes;
        this.shoppingItems = shoppingItems;
        this.shopping = shopping;
        this.fridge = fridge;
    }

    /** One food the plan needs, with the total amount. */
    record Need(Food food, double amount) {
    }

    @Transactional
    public SmartShoppingResponse fromPlan(UUID userId, LocalDate from, LocalDate to) {
        if (to.isBefore(from) || to.isAfter(from.plusDays(MAX_DAYS - 1L))) {
            throw new InvalidRequestException("Choose a range of at most 14 days.");
        }
        List<MealPlanEntry> entries = plans.findByUserIdAndPlanDateBetweenOrderByPlanDateAsc(households.dataOwner(userId), from, to);
        if (entries.isEmpty()) {
            throw new InvalidRequestException("Plan some meals first.");
        }
        Map<UUID, Recipe> byId = recipes.findAllById(entries.stream().map(MealPlanEntry::getRecipeId).filter(Objects::nonNull).distinct().toList())
                .stream().collect(Collectors.toMap(Recipe::getId, Function.identity()));
        Map<UUID, Need> needs = needs(entries.stream().map(entry -> byId.get(entry.getRecipeId())).filter(Objects::nonNull).toList());

        List<String> fridgeNames = fridge.names(userId);
        List<String> listed = shoppingItems.findByUserIdOrderByCreatedAtAsc(households.dataOwner(userId)).stream()
                .filter(item -> !item.isChecked())
                .map(item -> item.getName().toLowerCase(Locale.ROOT))
                .toList();

        List<ShoppingItemResponse> added = new ArrayList<>();
        List<String> inFridge = new ArrayList<>();
        List<String> alreadyListed = new ArrayList<>();
        for (Need need : needs.values()) {
            String name = need.food().getName();
            if (inFridge(name, fridgeNames)) {
                inFridge.add(name);
            } else if (listed.contains(name.toLowerCase(Locale.ROOT))) {
                alreadyListed.add(name);
            } else {
                String quantity = Math.max(1, Math.round(need.amount())) + " " + need.food().getServingUnit();
                added.add(shopping.add(userId, new ShoppingItemRequest(name, quantity,
                        RecipeShoppingService.category(need.food().getCategory()), RecipeShoppingService.barcodeOf(need.food()))));
            }
        }
        return new SmartShoppingResponse(added, inFridge, alreadyListed);
    }

    /** One serving per planned meal: each ingredient's amount divided by the recipe's servings, added up per food. */
    static Map<UUID, Need> needs(List<Recipe> planned) {
        Map<UUID, Need> needs = new LinkedHashMap<>();
        for (Recipe recipe : planned) {
            for (RecipeIngredient ingredient : recipe.getIngredients()) {
                double amount = ingredient.getGrams() / Math.max(1, recipe.getServings());
                needs.merge(ingredient.getFood().getId(), new Need(ingredient.getFood(), amount),
                        (a, b) -> new Need(a.food(), a.amount() + b.amount()));
            }
        }
        return needs;
    }

    /** A fridge item covers a food when one name contains the other ("rice" covers "Rice, white, cooked"). */
    static boolean inFridge(String foodName, List<String> fridgeNames) {
        String food = foodName.toLowerCase(Locale.ROOT);
        String firstWord = food.split("[ ,]")[0];
        return fridgeNames.stream().anyMatch(item -> food.contains(item) || item.contains(firstWord) && firstWord.length() >= 3);
    }
}
