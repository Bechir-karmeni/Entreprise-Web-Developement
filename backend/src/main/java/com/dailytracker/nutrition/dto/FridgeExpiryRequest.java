package com.dailytracker.nutrition.dto;

import java.time.LocalDate;

/** Changes an item's expiry date. Null removes the date. */
public record FridgeExpiryRequest(LocalDate expiresOn) {
}
