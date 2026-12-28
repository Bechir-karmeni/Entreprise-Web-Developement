import { describe, expect, it } from "vitest";
import { expectedShare, progressMood, reviewDay } from "./dayReview";
import type { MealType, NutrientTotals } from "../types/food";

const TARGETS = { calories: 2000, proteinGrams: 100, fiberGrams: 30 };
const ALL: MealType[] = ["BREAKFAST", "LUNCH", "DINNER"];

function totals(calories: number, proteinGrams = 100, fiberGrams = 30): NutrientTotals {
  return { calories, proteinGrams, carbsGrams: 0, fatGrams: 0, fiberGrams };
}

describe("reviewDay", () => {
  it("praises a day on target with enough protein and fibre", () => {
    const review = reviewDay(totals(2000), TARGETS, ALL, 21);
    expect(review.verdict).toBe("great");
    expect(review.wins).toEqual(["calories", "protein", "fiber"]);
    expect(review.mood).toBe("proud");
  });

  it("asks for more food when far too little was eaten, even with good protein", () => {
    const review = reviewDay(totals(1200, 110, 35), TARGETS, ALL, 21);
    expect(review.verdict).toBe("eatMore");
    expect(review.tips[0]).toBe("eatMore");
    expect(review.wins).toEqual([]);
    expect(review.mood).toBe("hungry");
  });

  it("gives a calm tip, not praise, for a day well over the target", () => {
    const review = reviewDay(totals(2600, 100, 10), TARGETS, ALL, 21);
    expect(review.verdict).toBe("over");
    expect(review.tips).toEqual(["overTomorrow", "fiber"]);
  });

  it("calls a day good and names what to add when protein or fibre is short", () => {
    const review = reviewDay(totals(1900, 60, 30), TARGETS, ALL, 21);
    expect(review.verdict).toBe("good");
    expect(review.wins).toEqual(["calories", "fiber"]);
    expect(review.tips).toEqual(["protein"]);
  });

  it("does not judge before dinner, and points to the next meal", () => {
    const review = reviewDay(totals(500), TARGETS, ["BREAKFAST"], 12);
    expect(review.complete).toBe(false);
    expect(review.verdict).toBeNull();
    expect(review.nextMeal).toBe("LUNCH");
    expect(review.nudge).toBe("lunch");
  });

  it("speaks up late in the evening when very little has been eaten", () => {
    const review = reviewDay(totals(600), TARGETS, ["BREAKFAST", "LUNCH"], 21);
    expect(review.nudge).toBe("eveningLow");
    expect(review.mood).toBe("hungry");
  });

  it("does not call a day on track when the target is already passed", () => {
    expect(reviewDay(totals(2400), TARGETS, ["BREAKFAST", "LUNCH"], 15).nudge).toBe("ahead");
  });

  it("asks for the meal that fits the time, not a skipped breakfast", () => {
    expect(reviewDay(totals(650), TARGETS, ["LUNCH"], 13).nextMeal).toBe("DINNER");
    expect(reviewDay(totals(0), TARGETS, [], 13).nextMeal).toBe("LUNCH");
    expect(reviewDay(totals(0), TARGETS, [], 8).nextMeal).toBe("BREAKFAST");
  });

  it("completes the day with lunch and dinner when breakfast was skipped", () => {
    expect(reviewDay(totals(2000), TARGETS, ["LUNCH", "DINNER"], 20).complete).toBe(true);
    expect(reviewDay(totals(900), TARGETS, ["DINNER"], 20).complete).toBe(false);
  });

  it("snacks do not complete the day", () => {
    expect(reviewDay(totals(2000), TARGETS, ["BREAKFAST", "LUNCH", "SNACK"], 18).complete).toBe(false);
  });
});

describe("progressMood", () => {
  it("is sleepy in the morning before anything is logged, hungry later on", () => {
    expect(progressMood(0, 8, false)).toEqual({ mood: "sleepy", reason: "sleepy" });
    expect(progressMood(0, 13, false)).toEqual({ mood: "hungry", reason: "behind" });
  });

  it("compares what was eaten with what is usual by this hour", () => {
    // 14:00: usually about 46 % eaten.
    expect(expectedShare(14)).toBeCloseTo(6 / 13);
    expect(progressMood(0.45, 14, true).mood).toBe("happy");
    expect(progressMood(0.25, 14, true)).toEqual({ mood: "default", reason: "waiting" });
    expect(progressMood(0.05, 14, true)).toEqual({ mood: "hungry", reason: "behind" });
  });

  it("is worried when the target is already passed before the day is complete", () => {
    expect(progressMood(1.2, 15, true)).toEqual({ mood: "concerned", reason: "ahead" });
  });

  it("feeds the review of an unfinished day", () => {
    const review = reviewDay(totals(200), TARGETS, ["BREAKFAST"], 16);
    expect(review.mood).toBe("hungry");
    expect(review.reason).toBe("behind");
  });
});
