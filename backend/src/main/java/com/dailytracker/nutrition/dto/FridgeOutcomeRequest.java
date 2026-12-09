package com.dailytracker.nutrition.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/** Removes an item and records whether it was eaten (USED) or thrown away (WASTED). */
public record FridgeOutcomeRequest(@NotBlank @Pattern(regexp = "USED|WASTED", message = "Choose USED or WASTED.") String outcome) {
}
