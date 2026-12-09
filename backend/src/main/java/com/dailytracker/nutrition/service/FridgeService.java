package com.dailytracker.nutrition.service;

import com.dailytracker.nutrition.dto.FridgeItemResponse;
import com.dailytracker.nutrition.dto.FridgeStatsResponse;
import com.dailytracker.nutrition.entity.FridgeItem;
import com.dailytracker.nutrition.entity.FridgeOutcome;
import com.dailytracker.nutrition.exception.InvalidRequestException;
import com.dailytracker.nutrition.exception.ResourceNotFoundException;
import com.dailytracker.nutrition.repository.FridgeItemRepository;
import com.dailytracker.nutrition.repository.FridgeOutcomeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

/**
 * The anti-food-waste fridge. Items have an optional expiry date and are listed by urgency (expired first,
 * then by date, items without a date last). Removing an item as "used" or "thrown away" feeds the 30-day
 * waste score. Names are stored lowercase and each name appears once per user.
 */
@Service
public class FridgeService {

    private static final int MAX_NAME = 100;
    /** Items with this many days left or fewer count as "use soon". */
    static final int SOON_DAYS = 2;
    static final int STATS_DAYS = 30;

    private final FridgeItemRepository items;
    private final FridgeOutcomeRepository outcomes;
    private final Clock clock;
    private final HouseholdLookup households;

    public FridgeService(FridgeItemRepository items, FridgeOutcomeRepository outcomes, Clock clock, HouseholdLookup households) {
        this.households = households;
        this.items = items;
        this.outcomes = outcomes;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<FridgeItemResponse> list(UUID userId) {
        LocalDate today = LocalDate.now(clock);
        return items.findByUserIdOrderByNameAsc(households.dataOwner(userId)).stream()
                .map(item -> toResponse(item, today))
                .sorted(BY_URGENCY)
                .toList();
    }

    /** Item names, most urgent first. Used for recipe matching. */
    @Transactional(readOnly = true)
    public List<String> names(UUID userId) {
        return list(userId).stream().map(FridgeItemResponse::name).toList();
    }

    /** Names of items that are expired or have at most two days left, most urgent first. */
    @Transactional(readOnly = true)
    public List<FridgeItemResponse> useSoon(UUID userId) {
        return list(userId).stream()
                .filter(item -> item.daysLeft() != null && item.daysLeft() <= SOON_DAYS)
                .toList();
    }

    /** Adds an item. Adding a name that is already there returns it, with the new date if one was given. */
    @Transactional
    public FridgeItemResponse add(UUID userId, String name, LocalDate expiresOn) {
        String normalized = name == null ? "" : name.trim().toLowerCase(Locale.ROOT);
        if (normalized.isEmpty()) {
            throw new InvalidRequestException("Type an item name.");
        }
        if (normalized.length() > MAX_NAME) {
            throw new InvalidRequestException("An item name can be at most 100 characters.");
        }
        LocalDate today = LocalDate.now(clock);
        checkDate(expiresOn, today);
        FridgeItem item = items.findByUserIdAndName(households.dataOwner(userId), normalized)
                .map(existing -> {
                    if (expiresOn != null) {
                        existing.setExpiresOn(expiresOn);
                    }
                    return existing;
                })
                .orElseGet(() -> items.save(new FridgeItem(households.dataOwner(userId), normalized, expiresOn, today)));
        return toResponse(item, today);
    }

    @Transactional
    public FridgeItemResponse setExpiry(UUID userId, UUID id, LocalDate expiresOn) {
        LocalDate today = LocalDate.now(clock);
        checkDate(expiresOn, today);
        FridgeItem item = find(userId, id);
        item.setExpiresOn(expiresOn);
        return toResponse(item, today);
    }

    /** Removes the item and records whether it was eaten or thrown away. */
    @Transactional
    public void finish(UUID userId, UUID id, String outcome) {
        FridgeItem item = find(userId, id);
        FridgeOutcome.Kind kind = FridgeOutcome.Kind.valueOf(outcome);
        outcomes.save(new FridgeOutcome(userId, item.getName(), kind, LocalDate.now(clock)));
        items.delete(item);
    }

    /** Removes the item without recording anything (for example a typo). */
    @Transactional
    public void remove(UUID userId, UUID id) {
        items.delete(find(userId, id));
    }

    @Transactional(readOnly = true)
    public FridgeStatsResponse stats(UUID userId) {
        LocalDate from = LocalDate.now(clock).minusDays(STATS_DAYS - 1L);
        long used = outcomes.countByUserIdAndOutcomeAndRecordedOnGreaterThanEqual(userId, FridgeOutcome.Kind.USED, from);
        long wasted = outcomes.countByUserIdAndOutcomeAndRecordedOnGreaterThanEqual(userId, FridgeOutcome.Kind.WASTED, from);
        List<FridgeItemResponse> current = list(userId);
        int soon = (int) current.stream().filter(item -> item.daysLeft() != null && item.daysLeft() >= 0 && item.daysLeft() <= SOON_DAYS).count();
        int expired = (int) current.stream().filter(item -> item.daysLeft() != null && item.daysLeft() < 0).count();
        return new FridgeStatsResponse(used, wasted, usedPercent(used, wasted), soon, expired);
    }

    static Integer usedPercent(long used, long wasted) {
        long total = used + wasted;
        return total == 0 ? null : (int) Math.round(used * 100.0 / total);
    }

    private FridgeItem find(UUID userId, UUID id) {
        return items.findByIdAndUserId(id, households.dataOwner(userId))
                .orElseThrow(() -> new ResourceNotFoundException("Fridge item not found."));
    }

    /** A date more than a year in the past or five years ahead is almost certainly a typo. */
    private static void checkDate(LocalDate expiresOn, LocalDate today) {
        if (expiresOn != null && (expiresOn.isBefore(today.minusYears(1)) || expiresOn.isAfter(today.plusYears(5)))) {
            throw new InvalidRequestException("Check the expiry date.");
        }
    }

    static FridgeItemResponse toResponse(FridgeItem item, LocalDate today) {
        Integer daysLeft = item.getExpiresOn() == null ? null : (int) ChronoUnit.DAYS.between(today, item.getExpiresOn());
        return new FridgeItemResponse(item.getId(), item.getName(), item.getExpiresOn(), item.getAddedOn(), daysLeft, status(daysLeft));
    }

    static String status(Integer daysLeft) {
        if (daysLeft == null) return "NO_DATE";
        if (daysLeft < 0) return "EXPIRED";
        if (daysLeft == 0) return "TODAY";
        if (daysLeft <= SOON_DAYS) return "SOON";
        return "FRESH";
    }

    /** Expired first, then fewest days left; items without a date last; ties by name. */
    static final Comparator<FridgeItemResponse> BY_URGENCY = Comparator
            .comparing((FridgeItemResponse item) -> item.daysLeft() == null ? Integer.MAX_VALUE : item.daysLeft())
            .thenComparing(FridgeItemResponse::name);
}
