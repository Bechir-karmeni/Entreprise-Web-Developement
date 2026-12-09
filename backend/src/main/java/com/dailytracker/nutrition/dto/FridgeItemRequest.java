package com.dailytracker.nutrition.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

/** A new fridge item. The expiry date is optional. */
public record FridgeItemRequest(@NotBlank @Size(max = 100) String name, LocalDate expiresOn) {
}
