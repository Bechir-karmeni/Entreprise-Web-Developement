package com.dailytracker.nutrition.dto;

import java.util.List;
import java.util.UUID;

/**
 * Friends and incoming requests. Outgoing requests are not listed, so the app never reveals whether an email
 * address has an account. Friends only see first names, levels, streaks and weekly XP, never food or weight.
 */
public record FriendsResponse(List<Request> incoming, List<Entry> leaderboard) {

    public record Request(UUID id, String firstName, String email) {
    }

    /** One row of this week's leaderboard. friendshipId is null for the user's own row. */
    public record Entry(UUID friendshipId, String firstName, boolean you, int weekXp, int streak, int level, String levelName,
                        String avatar) {
    }
}
