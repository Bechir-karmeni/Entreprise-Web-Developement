import { describe, expect, it } from "vitest";
import { foodReaction, waterReaction } from "./reactions";
import type { NutrientTotals } from "../types/food";

const T = { calories: 2000, proteinGrams: 100 };
const t = (calories: number, proteinGrams = 0, fiberGrams = 0): NutrientTotals => ({ calories, proteinGrams, carbsGrams: 0, fatGrams: 0, fiberGrams });

describe("foodReaction", () => {
  it("ignores removed or reduced entries", () => {
    expect(foodReaction(t(800), t(500), T)).toBeNull();
  });

  it("greets the first log of the day", () => {
    expect(foodReaction(t(0), t(400, 10), T)?.key).toBe("firstLog");
  });

  it("celebrates protein and fibre", () => {
    expect(foodReaction(t(500, 20), t(800, 50), T)?.key).toBe("proteinBoost");
    expect(foodReaction(t(500, 20, 5), t(700, 25, 14), T)?.key).toBe("fiberBoost");
    expect(foodReaction(t(900, 90), t(1100, 105), T)?.key).toBe("proteinGoal");
  });

  it("marks the energy target and stays calm, without cheering, when the day goes over", () => {
    expect(foodReaction(t(1500, 100), t(1950, 100), T)?.key).toBe("targetReached");
    const over = foodReaction(t(2000, 100), t(2400, 100), T);
    expect(over?.key).toBe("overNow");
    expect(over?.cheer).toBe(false);
  });

  it("falls back to a plain thank-you with the calories", () => {
    const reaction = foodReaction(t(500, 20), t(650, 25), T);
    expect(reaction?.key).toBe("logged");
    expect(reaction?.values.kcal).toBe(150);
  });
});

describe("waterReaction", () => {
  it("cheers when the water goal is crossed, once", () => {
    expect(waterReaction({ amountMl: 250, totalMl: 2100, goalMl: 2000 }).key).toBe("waterGoal");
    expect(waterReaction({ amountMl: 250, totalMl: 2350, goalMl: 2000 }).key).toBe("water");
  });
});
