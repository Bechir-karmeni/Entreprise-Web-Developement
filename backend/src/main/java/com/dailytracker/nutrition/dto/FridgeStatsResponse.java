package com.dailytracker.nutrition.dto;

/**
 * The waste score for the last 30 days: items eaten and thrown away, the share eaten (null when nothing was
 * recorded yet), and how many items in the fridge need using within two days.
 */
public record FridgeStatsResponse(long used, long wasted, Integer usedPercent, int useSoon, int expired) {
}
