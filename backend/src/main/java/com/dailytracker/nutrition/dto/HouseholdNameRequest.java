package com.dailytracker.nutrition.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record HouseholdNameRequest(@NotBlank @Size(max = 60) String name) {
}
