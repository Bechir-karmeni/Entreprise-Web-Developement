package com.dailytracker.nutrition.service;

import com.dailytracker.nutrition.ai.AnalysisCooldown;
import com.dailytracker.nutrition.ai.GeminiClient;
import com.dailytracker.nutrition.dto.AssistantChatRequest;
import com.dailytracker.nutrition.dto.AssistantChatResponse;
import com.dailytracker.nutrition.dto.DailyTotalResponse;
import com.dailytracker.nutrition.dto.FridgeItemResponse;
import com.dailytracker.nutrition.dto.MealPlanPreferences;
import com.dailytracker.nutrition.dto.NutrientTotals;
import com.dailytracker.nutrition.dto.ProfileResponse;
import com.dailytracker.nutrition.dto.RecipeIngredientResponse;
import com.dailytracker.nutrition.dto.RecipeResponse;
import com.dailytracker.nutrition.dto.TargetsResponse;
import com.dailytracker.nutrition.dto.TodayResponse;
import com.dailytracker.nutrition.exception.ExternalServiceUnavailableException;
import com.dailytracker.nutrition.exception.InvalidRequestException;
import com.dailytracker.nutrition.exception.ResourceNotFoundException;
import com.dailytracker.nutrition.food.Allergen;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.LocalDate;
import java.time.Period;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * The NutriDay chat assistant. Before each answer it retrieves the facts the model needs (retrieval-augmented
 * generation): the user's profile and targets, today's log, the last 7 days, the food preferences, and the app
 * recipes that best match the question and the preferences. The model is told to answer only from these facts.
 * The conversation itself is not stored on the server.
 */
@Service
public class AssistantService {

    static final int RECIPES_IN_CONTEXT = 4;
    static final Duration MESSAGE_GAP = Duration.ofSeconds(3);

    static final String SYSTEM_PROMPT = """
            You are NutriDay, the nutrition assistant inside the NutriDay app. You help one user plan and understand what they eat.

            The CONTEXT below is retrieved from the user's own data and the app's recipe list for this question. Rules:
            - Use only the numbers and recipes in the CONTEXT. Do not invent the user's intake, targets or recipes. If the data does not answer the question, say so and suggest what to log.
            - When you suggest a meal, prefer recipes from the RECIPES list and write their names exactly as listed. Never suggest a recipe or food that conflicts with the FOOD PREFERENCES.
            - Help avoid food waste: when items in FRIDGE, USE FIRST fit the question, suggest using them. Tell the user to check expired items before eating them.
            - Keep answers short: at most about 120 words, plain sentences, and "- " lists when listing. No tables, no headings, no markdown bold.
            - You are not a doctor. Do not diagnose, do not recommend medication or supplements. Values are estimates.
            - If the user mentions very low intake, skipping meals to lose weight fast, binge eating, pregnancy, an eating disorder or a medical condition, do not give a diet plan: recommend a doctor or a registered dietitian, kindly.
            - Do not suggest eating less than the calorie target or fasting.
            - Questions that have nothing to do with food, nutrition, water, weight or this app: answer in one sentence that you can only help with nutrition.
            """;

    private final ProfileService profiles;
    private final TodayService today;
    private final FoodLogService foodLog;
    private final RecipeService recipes;
    private final MealPlanPreferenceService preferences;
    private final FridgeService fridge;
    private final GeminiClient client;
    private final AnalysisCooldown cooldown;
    private final Clock clock;

    public AssistantService(ProfileService profiles, TodayService today, FoodLogService foodLog, RecipeService recipes,
                            MealPlanPreferenceService preferences, FridgeService fridge, GeminiClient client,
                            AnalysisCooldown cooldown, Clock clock) {
        this.profiles = profiles;
        this.today = today;
        this.foodLog = foodLog;
        this.recipes = recipes;
        this.preferences = preferences;
        this.fridge = fridge;
        this.client = client;
        this.cooldown = cooldown;
        this.clock = clock;
    }

    public boolean isAvailable() {
        return client.isConfigured();
    }

    @Transactional(readOnly = true)
    public AssistantChatResponse chat(UUID userId, AssistantChatRequest request) {
        if (!client.isConfigured()) {
            throw new ExternalServiceUnavailableException("The assistant is not set up yet. Add GEMINI_API_KEY to the backend settings.");
        }
        List<AssistantChatRequest.Message> messages = request.messages();
        AssistantChatRequest.Message last = messages.get(messages.size() - 1);
        if (!"user".equals(last.role())) {
            throw new InvalidRequestException("The last message must be yours.");
        }
        cooldown.requireAllowed(userId, "assistant", MESSAGE_GAP, "Please wait a moment before sending the next message.");

        LocalDate date = LocalDate.now(clock);
        MealPlanPreferences prefs = preferences.get(userId);
        List<RecipeResponse> found = retrieveRecipes(recipes.listFor(userId), prefs, last.content(), remainingKcal(userId, date));
        String context = buildContext(userId, date, prefs, found);

        List<GeminiClient.Turn> turns = new ArrayList<>();
        for (AssistantChatRequest.Message message : messages) {
            turns.add(new GeminiClient.Turn("assistant".equals(message.role()) ? "model" : "user", message.content()));
        }
        String language = "de".equals(request.language()) ? "Antworte auf Deutsch." : "Answer in English.";
        String reply = client.chat(SYSTEM_PROMPT + "\n" + language + "\n\n" + context, turns).trim();
        return new AssistantChatResponse(reply, mentioned(found, reply));
    }

    private int remainingKcal(UUID userId, LocalDate date) {
        try {
            return today.today(userId, date).remainingKcal();
        } catch (ResourceNotFoundException noProfile) {
            return 600;
        }
    }

    /** All facts for one answer, as plain text. Missing parts (no profile yet) are named, not guessed. */
    String buildContext(UUID userId, LocalDate date, MealPlanPreferences prefs, List<RecipeResponse> found) {
        StringBuilder text = new StringBuilder("CONTEXT (today is ").append(date).append(")\n\n");
        try {
            ProfileResponse profile = profiles.getProfile(userId);
            TargetsResponse targets = profiles.getTargets(userId);
            int age = Period.between(profile.dateOfBirth(), date).getYears();
            text.append(String.format(Locale.ROOT, "PROFILE: %s, %d years, %.0f cm, %.1f kg, activity %s, goal %s%n",
                    profile.sex(), age, profile.heightCm(), profile.weightKg(), profile.activityLevel(), profile.goal()));
            text.append("DAILY TARGETS: ").append(targets.calories()).append(" kcal, protein ").append(targets.proteinGrams())
                    .append(" g, carbs ").append(targets.carbsGrams()).append(" g, fat ").append(targets.fatGrams())
                    .append(" g, fiber ").append(targets.fiberGrams()).append(" g, water ").append(targets.waterLiters())
                    .append(" L\n\n");
            TodayResponse day = today.today(userId, date);
            text.append("TODAY SO FAR: ").append(totals(day.totals()))
                    .append(", water ").append(day.water().totalMl()).append(" ml")
                    .append(", remaining ").append(day.remainingKcal()).append(" kcal\n");
            for (TodayResponse.MealSummary meal : day.meals()) {
                text.append("- ").append(meal.meal()).append(": ").append(meal.calories()).append(" kcal");
                if (!meal.logged()) {
                    text.append(" (not logged yet)");
                }
                text.append('\n');
            }
        } catch (ResourceNotFoundException noProfile) {
            text.append("PROFILE: not set up yet, so there are no personal targets. Suggest finishing the profile on the dashboard.\n");
        }

        List<DailyTotalResponse> week = foodLog.dailyTotals(userId, date.minusDays(7), date.minusDays(1));
        text.append("\nLAST 7 DAYS (before today):\n");
        if (week.isEmpty()) {
            text.append("- nothing logged\n");
        }
        for (DailyTotalResponse dayTotal : week) {
            text.append("- ").append(dayTotal.date()).append(": ").append(totals(dayTotal.totals())).append('\n');
        }

        text.append("\nFOOD PREFERENCES: ").append(describe(prefs)).append('\n');

        List<FridgeItemResponse> soon = fridge.useSoon(userId);
        text.append("\nFRIDGE, USE FIRST (to avoid food waste):\n");
        if (soon.isEmpty()) {
            text.append("- nothing expires in the next two days\n");
        }
        for (FridgeItemResponse item : soon) {
            text.append("- ").append(item.name()).append(": ")
                    .append(item.daysLeft() < 0 ? "expired " + (-item.daysLeft()) + " day(s) ago, check before eating"
                            : item.daysLeft() == 0 ? "expires today" : "expires in " + item.daysLeft() + " day(s)")
                    .append('\n');
        }

        text.append("\nRECIPES (from the app, per serving, best matches for this question):\n");
        if (found.isEmpty()) {
            text.append("- none match the preferences\n");
        }
        for (RecipeResponse recipe : found) {
            NutrientTotals n = recipe.perServing();
            text.append(String.format(Locale.ROOT, "- %s: %d kcal, protein %.0f g, carbs %.0f g, fat %.0f g, %d min, tags %s%n",
                    recipe.name(), n.calories(), n.proteinGrams(), n.carbsGrams(), n.fatGrams(), recipe.prepMinutes(),
                    String.join(", ", recipe.tags())));
        }
        return text.toString();
    }

    private static String totals(NutrientTotals n) {
        return String.format(Locale.ROOT, "%d kcal, protein %.0f g, carbs %.0f g, fat %.0f g, fiber %.0f g",
                n.calories(), n.proteinGrams(), n.carbsGrams(), n.fatGrams(), n.fiberGrams());
    }

    static String describe(MealPlanPreferences prefs) {
        List<String> parts = new ArrayList<>();
        if (prefs.vegetarian()) parts.add("vegetarian");
        if ("NONE".equals(prefs.dairy())) parts.add("no dairy");
        if ("LACTOSE_FREE".equals(prefs.dairy())) parts.add("lactose-free dairy only");
        if (!prefs.eggs()) parts.add("no eggs");
        if (!prefs.nuts()) parts.add("no nuts");
        if (!prefs.gluten()) parts.add("no gluten");
        if (!prefs.fish()) parts.add("no fish");
        if (prefs.excludedFoods() != null && !prefs.excludedFoods().isBlank()) {
            parts.add("never: " + prefs.excludedFoods().trim());
        }
        return parts.isEmpty() ? "none" : String.join(", ", parts);
    }

    /**
     * Retrieval step: removes recipes that conflict with the preferences, then ranks the rest by how many words of
     * the question appear in the recipe (name, description, tags, ingredients). Ties go to recipes that fit into the
     * calories left today, then to more protein.
     */
    static List<RecipeResponse> retrieveRecipes(List<RecipeResponse> all, MealPlanPreferences prefs, String question, int remainingKcal) {
        Set<String> words = words(question);
        return all.stream()
                .filter(recipe -> allowed(recipe, prefs))
                .sorted(Comparator
                        .comparingInt((RecipeResponse recipe) -> -score(recipe, words))
                        .thenComparingInt(recipe -> recipe.perServing().calories() <= Math.max(remainingKcal, 0) ? 0 : 1)
                        .thenComparingDouble(recipe -> -recipe.perServing().proteinGrams()))
                .limit(RECIPES_IN_CONTEXT)
                .toList();
    }

    static boolean allowed(RecipeResponse recipe, MealPlanPreferences prefs) {
        Set<Allergen> blocked = EnumSet.noneOf(Allergen.class);
        if (!prefs.eggs()) blocked.add(Allergen.EGGS);
        if (!prefs.nuts()) {
            blocked.add(Allergen.PEANUTS);
            blocked.add(Allergen.TREE_NUTS);
        }
        if (!prefs.gluten()) {
            blocked.add(Allergen.GLUTEN);
            blocked.add(Allergen.WHEAT);
        }
        if (!prefs.fish()) {
            blocked.add(Allergen.FISH);
            blocked.add(Allergen.SHELLFISH);
        }
        if ("NONE".equals(prefs.dairy())) blocked.add(Allergen.MILK);
        if (recipe.allergens().stream().anyMatch(blocked::contains)) {
            return false;
        }
        // An unknown allergen list is not proof of safety when the user avoids something.
        if (!blocked.isEmpty() && !recipe.allergensKnown()) {
            return false;
        }
        if (prefs.vegetarian() && recipe.tags().stream().noneMatch(tag -> tag.toLowerCase(Locale.ROOT).contains("vegetarian"))) {
            return false;
        }
        String excluded = prefs.excludedFoods() == null ? "" : prefs.excludedFoods().toLowerCase(Locale.ROOT);
        if (!excluded.isBlank()) {
            String haystack = text(recipe);
            for (String food : excluded.split("[,;\\n]")) {
                String trimmed = food.trim();
                if (trimmed.length() >= 3 && haystack.contains(trimmed)) {
                    return false;
                }
            }
        }
        return true;
    }

    private static int score(RecipeResponse recipe, Set<String> words) {
        String haystack = text(recipe);
        int score = 0;
        for (String word : words) {
            if (haystack.contains(word)) {
                score++;
            }
        }
        return score;
    }

    private static String text(RecipeResponse recipe) {
        String ingredients = recipe.ingredients().stream().map(RecipeIngredientResponse::foodName).collect(Collectors.joining(" "));
        return (recipe.name() + " " + recipe.description() + " " + String.join(" ", recipe.tags()) + " " + ingredients)
                .toLowerCase(Locale.ROOT);
    }

    static Set<String> words(String question) {
        return java.util.Arrays.stream(question.toLowerCase(Locale.ROOT).split("[^\\p{L}\\p{N}]+"))
                .filter(word -> word.length() >= 3)
                .collect(Collectors.toSet());
    }

    /** The retrieved recipes the reply names, so the page can link to them. */
    static List<AssistantChatResponse.Source> mentioned(List<RecipeResponse> found, String reply) {
        String lower = reply.toLowerCase(Locale.ROOT);
        return found.stream()
                .filter(recipe -> lower.contains(recipe.name().toLowerCase(Locale.ROOT)))
                .map(recipe -> new AssistantChatResponse.Source(recipe.id(), recipe.name(),
                        recipe.perServing().calories(), recipe.prepMinutes()))
                .toList();
    }
}
