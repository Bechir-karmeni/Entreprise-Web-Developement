package com.dailytracker.nutrition.dto;

import java.util.List;
import java.util.UUID;

/** The user's household: its name, the invite code to share, and the members (first names only). */
public record HouseholdResponse(String name, String inviteCode, boolean owner, List<Member> members) {
    public record Member(UUID userId, String firstName, boolean owner, boolean you, String avatar) {
    }
}
