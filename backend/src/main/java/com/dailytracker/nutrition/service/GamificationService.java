package com.dailytracker.nutrition.service;

import com.dailytracker.nutrition.dto.GamificationResponse;
import com.dailytracker.nutrition.dto.TargetsResponse;
import com.dailytracker.nutrition.entity.Food;
import com.dailytracker.nutrition.entity.FoodLogEntry;
import com.dailytracker.nutrition.entity.FridgeOutcome;
import com.dailytracker.nutrition.entity.UserBadge;
import com.dailytracker.nutrition.entity.WaterIntakeEntry;
import com.dailytracker.nutrition.exception.ResourceNotFoundException;
import com.dailytracker.nutrition.food.FoodCategory;
import com.dailytracker.nutrition.food.MealType;
import com.dailytracker.nutrition.repository.FoodLogRepository;
import com.dailytracker.nutrition.repository.FoodRepository;
import com.dailytracker.nutrition.repository.FridgeOutcomeRepository;
import com.dailytracker.nutrition.repository.UserBadgeRepository;
import com.dailytracker.nutrition.repository.WaterIntakeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.function.Predicate;
import java.util.stream.Collectors;

/**
 * Gamification: XP and levels, a logging streak, weekly challenges (Monday to Sunday) and badges.
 * Everything is calculated from data the app already has (food log, water, fridge), using the current targets.
 * Only the earned badges are stored, so their date stays the same. Nothing rewards eating less: the calorie
 * rule counts days within ±10 % of the target, in both directions.
 */
@Service
public class GamificationService {

    /** History that counts for XP and badges. */
    static final int HISTORY_DAYS = 365;
    /** One portion of vegetables or fruit, as in "5 a day". */
    static final double PORTION_GRAMS = 80;

    static final int XP_LOGGED = 10;
    static final int XP_ALL_MEALS = 10;
    static final int XP_WATER = 10;
    static final int XP_PROTEIN = 10;
    static final int XP_ON_TARGET = 15;
    static final int XP_FIVE_A_DAY = 10;
    static final int XP_FRIDGE_USED = 5;
    static final int XP_CHALLENGE = 50;
    static final int XP_BADGE = 25;

    static final int[] LEVEL_XP = {0, 100, 250, 500, 900, 1400, 2100, 3000};
    static final String[] LEVEL_NAMES = {"SEEDLING", "SPROUT", "SAPLING", "HOME_COOK", "LINE_COOK", "CHEF", "HEAD_CHEF", "MASTER_CHEF"};

    private static final Set<MealType> MAIN_MEALS = EnumSet.of(MealType.BREAKFAST, MealType.LUNCH, MealType.DINNER);
    private static final Set<FoodCategory> PRODUCE = EnumSet.of(FoodCategory.VEGETABLE, FoodCategory.FRUIT);

    private final FoodLogRepository foodLog;
    private final FoodRepository foods;
    private final WaterIntakeRepository water;
    private final FridgeOutcomeRepository outcomes;
    private final UserBadgeRepository badges;
    private final ProfileService profiles;
    private final Clock clock;

    public GamificationService(FoodLogRepository foodLog, FoodRepository foods, WaterIntakeRepository water,
                               FridgeOutcomeRepository outcomes, UserBadgeRepository badges, ProfileService profiles,
                               Clock clock) {
        this.foodLog = foodLog;
        this.foods = foods;
        this.water = water;
        this.outcomes = outcomes;
        this.badges = badges;
        this.profiles = profiles;
        this.clock = clock;
    }

    /** What happened on one day, reduced to the facts the rules need. */
    record Day(LocalDate date, boolean logged, boolean allMeals, boolean breakfast, boolean water, boolean protein,
               boolean onTarget, boolean fiber, boolean fiveADay, double portions, int fridgeUsed, int fridgeWasted, int calories) {
    }

    /** Targets the rules compare against. Zero means "no target" (profile not set up), so that rule never counts. */
    record Goals(int calories, int protein, int fiber, int waterMl) {
        static Goals of(TargetsResponse targets) {
            return new Goals(targets.calories(), targets.proteinGrams(), targets.fiberGrams(), (int) Math.round(targets.waterLiters() * 1000));
        }
    }

    @Transactional
    public GamificationResponse overview(UUID userId) {
        LocalDate today = LocalDate.now(clock);
        LocalDate from = today.minusDays(HISTORY_DAYS - 1L);
        Goals goals = goals(userId);
        List<Day> days = days(userId, from, today, goals);

        LocalDate weekStart = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        List<GamificationResponse.Challenge> challenges = challenges(days, weekStart, today);
        int completedChallenges = completedChallengeWeeks(days, today);

        Map<String, int[]> badgeProgress = badgeProgress(days, completedChallenges);
        Map<String, UserBadge> stored = badges.findByUserId(userId).stream()
                .collect(Collectors.toMap(UserBadge::getBadgeKey, badge -> badge));
        List<String> newlyEarned = new ArrayList<>();
        List<GamificationResponse.Badge> badgeList = new ArrayList<>();
        for (Map.Entry<String, int[]> entry : badgeProgress.entrySet()) {
            int progress = entry.getValue()[0];
            int goal = entry.getValue()[1];
            UserBadge earned = stored.get(entry.getKey());
            if (earned == null && progress >= goal) {
                earned = badges.save(new UserBadge(userId, entry.getKey(), today));
                newlyEarned.add(entry.getKey());
            }
            badgeList.add(new GamificationResponse.Badge(entry.getKey(), earned != null,
                    earned == null ? null : earned.getEarnedOn(), Math.min(progress, goal), goal));
        }

        int earnedCount = (int) badgeList.stream().filter(GamificationResponse.Badge::earned).count();
        int xp = days.stream().mapToInt(GamificationService::dayXp).sum()
                + completedChallenges * XP_CHALLENGE + earnedCount * XP_BADGE;
        int xpToday = days.stream().filter(day -> day.date().equals(today)).mapToInt(GamificationService::dayXp).sum();
        return new GamificationResponse(level(xp), xpToday, currentStreak(days, today), weekStart, weekStart.plusDays(6),
                challenges, badgeList, newlyEarned);
    }

    /** What friends may see: level, streak and XP this week. Read-only (does not award badges). */
    record PublicStats(GamificationResponse.Level level, int streak, int weekXp) {
    }

    @Transactional(readOnly = true)
    public PublicStats publicStats(UUID userId) {
        LocalDate today = LocalDate.now(clock);
        List<Day> days = days(userId, today.minusDays(HISTORY_DAYS - 1L), today, goals(userId));
        LocalDate weekStart = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        int xp = days.stream().mapToInt(GamificationService::dayXp).sum()
                + completedChallengeWeeks(days, today) * XP_CHALLENGE + badges.findByUserId(userId).size() * XP_BADGE;
        return new PublicStats(level(xp), currentStreak(days, today), weekXp(days, weekStart, today));
    }

    /** Day XP from Monday to today plus 50 for each challenge completed this week. */
    static int weekXp(List<Day> days, LocalDate weekStart, LocalDate today) {
        List<Day> week = days.stream().filter(day -> !day.date().isBefore(weekStart)).toList();
        int challengeXp = (int) challenges(week, weekStart, today).stream()
                .filter(challenge -> "COMPLETED".equals(challenge.status())).count() * XP_CHALLENGE;
        return week.stream().mapToInt(GamificationService::dayXp).sum() + challengeXp;
    }

    /** The day facts for a date range, with the user's current targets. Used by the weekly report. */
    List<Day> daysFor(UUID userId, LocalDate from, LocalDate to) {
        return days(userId, from, to, goals(userId));
    }

    /** Keys of the badges first earned between the two dates (inclusive). */
    List<String> badgesEarnedBetween(UUID userId, LocalDate from, LocalDate to) {
        return badges.findByUserId(userId).stream()
                .filter(badge -> !badge.getEarnedOn().isBefore(from) && !badge.getEarnedOn().isAfter(to))
                .map(UserBadge::getBadgeKey)
                .toList();
    }

    int calorieTarget(UUID userId) {
        return goals(userId).calories();
    }

    Goals goals(UUID userId) {
        if (!profiles.hasProfile(userId)) {
            return new Goals(0, 0, 0, 0);
        }
        try {
            return Goals.of(profiles.getTargets(userId));
        } catch (ResourceNotFoundException noProfile) {
            return new Goals(0, 0, 0, 0);
        }
    }

    /** One Day per calendar day from 'from' to 'today', built from three queries. */
    List<Day> days(UUID userId, LocalDate from, LocalDate today, Goals goals) {
        List<FoodLogEntry> entries = foodLog.findByUserIdAndLogDateBetweenOrderByLogDateAsc(userId, from, today);
        Set<UUID> foodIds = entries.stream().map(FoodLogEntry::getFoodId).filter(Objects::nonNull).collect(Collectors.toSet());
        Map<UUID, Food> foodById = new HashMap<>();
        foods.findAllById(foodIds).forEach(food -> foodById.put(food.getId(), food));
        Map<LocalDate, List<FoodLogEntry>> byDay = entries.stream().collect(Collectors.groupingBy(FoodLogEntry::getLogDate));
        Map<LocalDate, Integer> waterByDay = water.findByUserIdAndLogDateBetweenOrderByLogDateAsc(userId, from, today).stream()
                .collect(Collectors.groupingBy(WaterIntakeEntry::getLogDate, Collectors.summingInt(WaterIntakeEntry::getAmountMl)));
        Map<LocalDate, List<FridgeOutcome>> fridgeByDay = outcomes.findByUserIdAndRecordedOnGreaterThanEqual(userId, from).stream()
                .collect(Collectors.groupingBy(FridgeOutcome::getRecordedOn));

        List<Day> days = new ArrayList<>();
        for (LocalDate date = from; !date.isAfter(today); date = date.plusDays(1)) {
            List<FoodLogEntry> dayEntries = byDay.getOrDefault(date, List.of());
            double portions = dayEntries.stream().mapToDouble(entry -> portions(entry, foodById.get(entry.getFoodId()))).sum();
            List<FridgeOutcome> dayFridge = fridgeByDay.getOrDefault(date, List.of());
            days.add(day(date, dayEntries, waterByDay.getOrDefault(date, 0), portions,
                    (int) dayFridge.stream().filter(o -> o.getOutcome() == FridgeOutcome.Kind.USED).count(),
                    (int) dayFridge.stream().filter(o -> o.getOutcome() == FridgeOutcome.Kind.WASTED).count(), goals));
        }
        return days;
    }

    static Day day(LocalDate date, List<FoodLogEntry> entries, int waterMl, double portions, int fridgeUsed, int fridgeWasted, Goals goals) {
        Set<MealType> meals = entries.stream().map(FoodLogEntry::getMealType).collect(Collectors.toSet());
        int calories = entries.stream().mapToInt(FoodLogEntry::getCalories).sum();
        double protein = entries.stream().mapToDouble(FoodLogEntry::getProtein).sum();
        double fiber = entries.stream().mapToDouble(FoodLogEntry::getFiber).sum();
        boolean logged = !entries.isEmpty();
        return new Day(date, logged, meals.containsAll(MAIN_MEALS), meals.contains(MealType.BREAKFAST),
                goals.waterMl() > 0 && waterMl >= goals.waterMl(),
                goals.protein() > 0 && protein >= goals.protein(),
                logged && goals.calories() > 0 && Math.abs(calories - goals.calories()) <= goals.calories() * 0.1,
                goals.fiber() > 0 && fiber >= goals.fiber(),
                portions >= 5, portions, fridgeUsed, fridgeWasted, calories);
    }

    /** Vegetables and fruit only: 80 g is one portion; other units count one portion per entry. */
    static double portions(FoodLogEntry entry, Food food) {
        if (food == null || !PRODUCE.contains(food.getCategory())) {
            return 0;
        }
        String unit = entry.getServingUnit() == null ? "" : entry.getServingUnit().trim().toLowerCase();
        return unit.equals("g") || unit.equals("ml") ? entry.getAmount() / PORTION_GRAMS : 1;
    }

    static int dayXp(Day day) {
        int xp = 0;
        if (day.logged()) xp += XP_LOGGED;
        if (day.allMeals()) xp += XP_ALL_MEALS;
        if (day.water()) xp += XP_WATER;
        if (day.protein()) xp += XP_PROTEIN;
        if (day.onTarget()) xp += XP_ON_TARGET;
        if (day.fiveADay()) xp += XP_FIVE_A_DAY;
        xp += day.fridgeUsed() * XP_FRIDGE_USED;
        return xp;
    }

    static GamificationResponse.Level level(int xp) {
        int index = 0;
        for (int i = 0; i < LEVEL_XP.length; i++) {
            if (xp >= LEVEL_XP[i]) index = i;
        }
        Integer next = index + 1 < LEVEL_XP.length ? LEVEL_XP[index + 1] : null;
        return new GamificationResponse.Level(index + 1, LEVEL_NAMES[index], xp, LEVEL_XP[index], next);
    }

    /** Days in a row with food logged, ending today (or yesterday, so the streak survives until tonight). */
    static int currentStreak(List<Day> days, LocalDate today) {
        Map<LocalDate, Boolean> logged = days.stream().collect(Collectors.toMap(Day::date, Day::logged));
        LocalDate cursor = Boolean.TRUE.equals(logged.get(today)) ? today : today.minusDays(1);
        int streak = 0;
        while (Boolean.TRUE.equals(logged.get(cursor))) {
            streak++;
            cursor = cursor.minusDays(1);
        }
        return streak;
    }

    static int longestRun(List<Day> days, Predicate<Day> rule) {
        int best = 0;
        int run = 0;
        for (Day day : days) {
            run = rule.test(day) ? run + 1 : 0;
            best = Math.max(best, run);
        }
        return best;
    }

    static int count(List<Day> days, Predicate<Day> rule) {
        return (int) days.stream().filter(rule).count();
    }

    /** This week's challenges. Only days from Monday up to today count. */
    static List<GamificationResponse.Challenge> challenges(List<Day> days, LocalDate weekStart, LocalDate today) {
        List<Day> week = days.stream().filter(day -> !day.date().isBefore(weekStart) && !day.date().isAfter(today)).toList();
        int daysLeft = (int) (weekStart.plusDays(6).toEpochDay() - today.toEpochDay());
        List<GamificationResponse.Challenge> list = new ArrayList<>();
        list.add(dayChallenge("FIVE_A_DAY", count(week, Day::fiveADay), 5, daysLeft));
        list.add(dayChallenge("HYDRATION", count(week, Day::water), 5, daysLeft));
        list.add(dayChallenge("PROTEIN", count(week, Day::protein), 4, daysLeft));
        list.add(dayChallenge("FULL_LOG", count(week, Day::allMeals), 5, daysLeft));
        list.add(zeroWaste(week));
        return list;
    }

    /** "On N days this week": missed when the days left can no longer reach the goal. */
    static GamificationResponse.Challenge dayChallenge(String key, int progress, int goal, int daysLeftAfterToday) {
        String status = progress >= goal ? "COMPLETED" : progress + daysLeftAfterToday + 1 < goal ? "MISSED" : "ACTIVE";
        // Today can still count when it has not reached the rule yet, hence the + 1.
        return new GamificationResponse.Challenge(key, Math.min(progress, goal), goal, status, XP_CHALLENGE);
    }

    /** Use at least 3 fridge items this week and throw nothing away. One thrown-away item misses it. */
    static GamificationResponse.Challenge zeroWaste(List<Day> week) {
        int used = week.stream().mapToInt(Day::fridgeUsed).sum();
        int wasted = week.stream().mapToInt(Day::fridgeWasted).sum();
        String status = wasted > 0 ? "MISSED" : used >= 3 ? "COMPLETED" : "ACTIVE";
        return new GamificationResponse.Challenge("ZERO_WASTE", Math.min(used, 3), 3, status, XP_CHALLENGE);
    }

    /** Completed challenges in every week of the history, including this week. */
    static int completedChallengeWeeks(List<Day> days, LocalDate today) {
        Map<LocalDate, List<Day>> byWeek = new LinkedHashMap<>();
        for (Day day : days) {
            byWeek.computeIfAbsent(day.date().with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY)), key -> new ArrayList<>()).add(day);
        }
        int completed = 0;
        for (Map.Entry<LocalDate, List<Day>> week : byWeek.entrySet()) {
            LocalDate end = week.getKey().plusDays(6).isAfter(today) ? today : week.getKey().plusDays(6);
            completed += (int) challenges(week.getValue(), week.getKey(), end).stream()
                    .filter(challenge -> "COMPLETED".equals(challenge.status())).count();
        }
        return completed;
    }

    static boolean zeroWasteWeek(List<Day> days) {
        Map<LocalDate, List<Day>> byWeek = days.stream()
                .collect(Collectors.groupingBy(day -> day.date().with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY))));
        return byWeek.values().stream().anyMatch(week -> "COMPLETED".equals(zeroWaste(week).status()));
    }

    /** Progress and goal for every badge, in display order. */
    static Map<String, int[]> badgeProgress(List<Day> days, int completedChallenges) {
        Map<String, int[]> map = new LinkedHashMap<>();
        map.put("FIRST_LOG", new int[] {count(days, Day::logged), 1});
        map.put("STREAK_7", new int[] {longestRun(days, Day::logged), 7});
        map.put("STREAK_30", new int[] {longestRun(days, Day::logged), 30});
        map.put("EARLY_BIRD", new int[] {count(days, Day::breakfast), 10});
        map.put("HYDRATED_7", new int[] {longestRun(days, Day::water), 7});
        map.put("PROTEIN_10", new int[] {count(days, Day::protein), 10});
        map.put("ON_TARGET_10", new int[] {count(days, Day::onTarget), 10});
        map.put("FIVE_A_DAY_7", new int[] {count(days, Day::fiveADay), 7});
        map.put("FIBER_5", new int[] {count(days, Day::fiber), 5});
        map.put("ZERO_WASTE_WEEK", new int[] {zeroWasteWeek(days) ? 1 : 0, 1});
        map.put("FRIDGE_HERO", new int[] {days.stream().mapToInt(Day::fridgeUsed).sum(), 25});
        map.put("CHALLENGER", new int[] {completedChallenges, 5});
        return map;
    }
}
