package com.dailytracker.nutrition.dto;

/** A product found by barcode, with the barcode it was found by. */
public record RecentScanResponse(FoodResponse food, String barcode) {
}
