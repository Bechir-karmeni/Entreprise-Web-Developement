import { describe, expect, it } from "vitest";
import { energySplit, recipeLabel } from "./recipeLabel";
import type { FoodItem } from "../types/food";

function food(rest: Partial<FoodItem>): FoodItem {
  return {
    id: "f", name: "Food", brand: null, source: "COMMON", category: "OTHER", servingSize: 100, servingUnit: "g",
    calories: 0, proteinGrams: 0, carbsGrams: 0, fatGrams: 0, fiberGrams: 0, ingredients: null,
    allergens: [], allergensKnown: true, ...rest,
  } as FoodItem;
}

describe("recipeLabel", () => {
  it("scales each food to the grams used and divides by servings", () => {
    const oats = food({ calories: 380, proteinGrams: 13, carbsGrams: 60, fatGrams: 7, fiberGrams: 10, allergens: ["GLUTEN"] });
    const milk = food({ servingSize: 250, servingUnit: "ml", calories: 160, proteinGrams: 8, carbsGrams: 12, fatGrams: 9, allergens: ["MILK"] });
    const label = recipeLabel([{ food: oats, grams: 80 }, { food: milk, grams: 500 }], 2);
    expect(label.calories).toBe(Math.round((304 + 320) / 2));
    expect(label.proteinGrams).toBe(Math.round(((10.4 + 16) / 2) * 10) / 10);
    expect(label.allergens).toEqual(["GLUTEN", "MILK"]);
    expect(label.allergensKnown).toBe(true);
  });

  it("marks allergens unknown when one food has no data, and handles an empty recipe", () => {
    expect(recipeLabel([{ food: food({ allergensKnown: false }), grams: 50 }], 1).allergensKnown).toBe(false);
    const empty = recipeLabel([], 0);
    expect(empty.calories).toBe(0);
    expect(energySplit(empty)).toEqual({ protein: 0, carbs: 0, fat: 0 });
  });

  it("splits energy between the macros", () => {
    const split = energySplit({ calories: 0, proteinGrams: 25, carbsGrams: 25, fatGrams: 0, fiberGrams: 0, allergens: [], allergensKnown: true });
    expect(split).toEqual({ protein: 50, carbs: 50, fat: 0 });
  });
});
