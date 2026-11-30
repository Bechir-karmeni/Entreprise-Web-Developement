package com.dailytracker.nutrition.dto;

/**
 * Body of a successful sign-in. The tokens are not in the body: they are set as httpOnly cookies.
 */
public record SessionResponse(UserSummary user) {
}
