package com.dailytracker.nutrition.service;

import com.dailytracker.nutrition.ai.AnalysisCooldown;
import com.dailytracker.nutrition.dto.WeeklyReport;
import com.dailytracker.nutrition.entity.User;
import com.dailytracker.nutrition.entity.UserPreference;
import com.dailytracker.nutrition.exception.ResourceNotFoundException;
import com.dailytracker.nutrition.repository.UserPreferenceRepository;
import com.dailytracker.nutrition.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.DayOfWeek;
import java.time.Duration;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * The weekly email report (opt-in). Every Monday at 8:00 (Berlin time) each user who turned it on gets the
 * previous week (Monday to Sunday). The settings page can show a preview of the last 7 days and send one now.
 */
@Service
public class WeeklyReportService {

    private static final Logger log = LoggerFactory.getLogger(WeeklyReportService.class);
    static final Duration TEST_GAP = Duration.ofMinutes(2);

    private final GamificationService gamification;
    private final UserRepository users;
    private final UserPreferenceRepository preferences;
    private final EmailSender email;
    private final AnalysisCooldown cooldown;
    private final Clock clock;

    public WeeklyReportService(GamificationService gamification, UserRepository users, UserPreferenceRepository preferences,
                               EmailSender email, AnalysisCooldown cooldown, Clock clock) {
        this.gamification = gamification;
        this.users = users;
        this.preferences = preferences;
        this.email = email;
        this.cooldown = cooldown;
        this.clock = clock;
    }

    /** The last 7 days including today, for the preview on the settings page. */
    @Transactional(readOnly = true)
    public WeeklyReport preview(UUID userId) {
        LocalDate today = LocalDate.now(clock);
        return build(userId, today.minusDays(6), today, language(userId));
    }

    /** Sends the last 7 days to the signed-in user now (for trying the feature). One every two minutes. */
    @Transactional(readOnly = true)
    public void sendTest(UUID userId) {
        cooldown.requireAllowed(userId, "weekly-report", TEST_GAP, "Please wait two minutes before sending another report.");
        User user = users.findById(userId).orElseThrow(() -> new ResourceNotFoundException("User not found."));
        String language = language(userId);
        email.sendWeeklyReport(user.getEmail(), user.getFirstName(), language, preview(userId));
    }

    /** Monday 8:00 in Berlin: the previous Monday-to-Sunday week for everyone who opted in. */
    @Scheduled(cron = "0 0 8 * * MON", zone = "Europe/Berlin")
    @Transactional(readOnly = true)
    public void sendWeekly() {
        LocalDate lastMonday = LocalDate.now(clock).minusWeeks(1).with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        int sent = 0;
        for (UserPreference preference : preferences.findByWeeklyReportTrue()) {
            try {
                User user = users.findById(preference.getUserId()).orElse(null);
                if (user == null || !user.isEmailVerified()) {
                    continue;
                }
                email.sendWeeklyReport(user.getEmail(), user.getFirstName(), preference.getLanguage(),
                        build(user.getId(), lastMonday, lastMonday.plusDays(6), preference.getLanguage()));
                sent++;
            } catch (RuntimeException failure) {
                // One failing address must not stop the others.
                log.warn("Weekly report for user {} failed: {}", preference.getUserId(), failure.getMessage());
            }
        }
        log.info("Weekly reports sent: {}", sent);
    }

    WeeklyReport build(UUID userId, LocalDate from, LocalDate to, String language) {
        List<GamificationService.Day> days = gamification.daysFor(userId, from, to);
        return summarize(days, from, to, gamification.calorieTarget(userId),
                gamification.badgesEarnedBetween(userId, from, to), "de".equals(language));
    }

    static WeeklyReport summarize(List<GamificationService.Day> days, LocalDate from, LocalDate to, int calorieTarget,
                                  List<String> badges, boolean german) {
        List<GamificationService.Day> logged = days.stream().filter(GamificationService.Day::logged).toList();
        int average = (int) Math.round(logged.stream().mapToInt(GamificationService.Day::calories).average().orElse(0));
        int proteinDays = GamificationService.count(days, GamificationService.Day::protein);
        int waterDays = GamificationService.count(days, GamificationService.Day::water);
        int fiveADay = GamificationService.count(days, GamificationService.Day::fiveADay);
        int onTarget = GamificationService.count(days, GamificationService.Day::onTarget);
        int used = days.stream().mapToInt(GamificationService.Day::fridgeUsed).sum();
        int wasted = days.stream().mapToInt(GamificationService.Day::fridgeWasted).sum();
        int xp = days.stream().mapToInt(GamificationService::dayXp).sum();
        List<String> badgeNames = badges.stream().map(key -> badgeName(key, german)).toList();
        return new WeeklyReport(from, to, logged.size(), average, calorieTarget, onTarget, proteinDays, waterDays, fiveADay,
                xp, badgeNames, used, wasted, tip(logged.size(), waterDays, proteinDays, fiveADay, wasted, german));
    }

    /** Display names of the badges, as on the achievements page. */
    private static final Map<String, String[]> BADGE_NAMES = Map.ofEntries(
            Map.entry("FIRST_LOG", new String[] {"First bite", "Erster Bissen"}),
            Map.entry("STREAK_7", new String[] {"On a roll", "Am Ball"}),
            Map.entry("STREAK_30", new String[] {"Habit formed", "Gewohnheit"}),
            Map.entry("EARLY_BIRD", new String[] {"Early bird", "Frühaufsteher"}),
            Map.entry("HYDRATED_7", new String[] {"Well watered", "Gut gewässert"}),
            Map.entry("PROTEIN_10", new String[] {"Protein pro", "Eiweiß-Profi"}),
            Map.entry("ON_TARGET_10", new String[] {"Bullseye", "Volltreffer"}),
            Map.entry("FIVE_A_DAY_7", new String[] {"Garden plate", "Gartenteller"}),
            Map.entry("FIBER_5", new String[] {"Fiber fan", "Ballaststoff-Fan"}),
            Map.entry("ZERO_WASTE_WEEK", new String[] {"Zero waste", "Null Verschwendung"}),
            Map.entry("FRIDGE_HERO", new String[] {"Fridge hero", "Kühlschrank-Held"}),
            Map.entry("CHALLENGER", new String[] {"Challenger", "Herausforderer"}));

    static String badgeName(String key, boolean german) {
        String[] names = BADGE_NAMES.get(key);
        return names == null ? key : names[german ? 1 : 0];
    }

    /** One tip for the area that most needs attention. It never suggests eating less. */
    static String tip(int daysLogged, int waterDays, int proteinDays, int fiveADayDays, int wasted, boolean german) {
        if (daysLogged < 4) {
            return german ? "Erfasse jeden Tag mindestens eine Mahlzeit. Auch ein schneller Eintrag zählt."
                    : "Log at least one meal every day. Even a quick entry counts.";
        }
        if (waterDays < 4) {
            return german ? "Stell dir morgens ein Glas Wasser hin und tippe es in der App an. Ziel: 4 Tage mit Wasserziel."
                    : "Put a glass of water out each morning and tap it in the app. Aim for 4 days with your water goal.";
        }
        if (proteinDays < 3) {
            return german ? "Plane zu jeder Hauptmahlzeit eine Eiweißquelle ein: Joghurt, Eier, Hülsenfrüchte, Fisch oder Tofu."
                    : "Add a protein source to each main meal: yogurt, eggs, beans, fish or tofu.";
        }
        if (fiveADayDays < 3) {
            return german ? "Eine Handvoll Gemüse zum Mittag- und Abendessen bringt dich schnell Richtung 5 am Tag."
                    : "A handful of vegetables at lunch and dinner gets you close to 5 a day.";
        }
        if (wasted > 0) {
            return german ? "Schau montags in deinen Kühlschrank und plane die bald ablaufenden Lebensmittel zuerst ein."
                    : "Check your fridge on Monday and plan the items that expire soon first.";
        }
        return german ? "Starke Woche! Behalte deine Routine bei und probiere ein neues Rezept aus."
                : "Strong week! Keep your routine and try one new recipe.";
    }

    private String language(UUID userId) {
        return preferences.findById(userId).map(UserPreference::getLanguage).orElse("en");
    }
}
