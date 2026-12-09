package com.dailytracker.nutrition.dto;

import java.time.LocalDate;
import java.util.UUID;

/**
 * A fridge item with how urgent it is. status: EXPIRED (date passed), TODAY, SOON (1 or 2 days left),
 * FRESH (more), NO_DATE. daysLeft is null when there is no date.
 */
public record FridgeItemResponse(UUID id, String name, LocalDate expiresOn, LocalDate addedOn, Integer daysLeft, String status) {
}
