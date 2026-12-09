package com.dailytracker.nutrition.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record HouseholdJoinRequest(@NotBlank @Size(max = 12) String code) {
}
