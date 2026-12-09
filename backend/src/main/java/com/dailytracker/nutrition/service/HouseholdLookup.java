package com.dailytracker.nutrition.service;

import java.util.Set;
import java.util.UUID;

/**
 * Who owns the shared data of a user. Outside a household that is the user; inside one it is the household owner,
 * so every member reads and writes the same fridge, shopping list and meal plan.
 */
public interface HouseholdLookup {

    /** The user id the shared fridge, shopping list and meal plan are stored under. */
    UUID dataOwner(UUID userId);

    /** The user and everyone in the same household (just the user when not in one). */
    Set<UUID> members(UUID userId);

    /** For tests and for users without a household: everyone keeps their own data. */
    HouseholdLookup SOLO = new HouseholdLookup() {
        @Override
        public UUID dataOwner(UUID userId) {
            return userId;
        }

        @Override
        public Set<UUID> members(UUID userId) {
            return Set.of(userId);
        }
    };
}
