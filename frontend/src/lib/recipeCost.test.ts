import { describe, expect, it } from "vitest";
import { costPerServing } from "./recipeCost";
import type { FoodItem } from "../types/food";
import type { Recipe } from "../types/recipe";

function food(name: string, category: string, servingUnit: "g" | "ml" | "piece" = "g"): FoodItem {
  return {
    id: name, name, brand: null, source: "COMMON", category, servingSize: 100, servingUnit, calories: 0, proteinGrams: 0,
    carbsGrams: 0, fatGrams: 0, fiberGrams: 0, ingredients: null, allergens: [], allergensKnown: true,
  } as unknown as FoodItem;
}

function recipe(servings: number, ingredients: [FoodItem | null, number][]): Recipe {
  return {
    id: "r", name: "R", description: "", servings, prepMinutes: 10, tags: [], steps: [], allergens: [], allergensKnown: true, own: false,
    perServing: { calories: 0, proteinGrams: 0, carbsGrams: 0, fatGrams: 0, fiberGrams: 0 },
    ingredients: ingredients.map(([f, grams]) => ({ foodId: f?.id ?? "x", foodName: f?.name ?? "x", grams, barcode: null, food: f })),
  };
}

describe("costPerServing", () => {
  it("prices by weight and kind, divided by servings", () => {
    // 200 g rice at 2.20 €/kg = 44 ct, 400 g chickpeas at 3 €/kg = 120 ct, for 2 servings.
    expect(costPerServing(recipe(2, [[food("Rice", "GRAIN"), 200], [food("Chickpeas", "LEGUME"), 400]]))).toBe(82);
  });

  it("makes salmon dearer than lentils and prices pieces per piece", () => {
    const salmon = costPerServing(recipe(1, [[food("Salmon, cooked", "FISH"), 150]]))!;
    const lentils = costPerServing(recipe(1, [[food("Lentils", "LEGUME"), 150]]))!;
    expect(salmon).toBeGreaterThan(lentils * 5);
    expect(costPerServing(recipe(1, [[food("Banana", "FRUIT", "piece"), 2]]))).toBe(80);
  });

  it("is unknown when an ingredient has no food data", () => {
    expect(costPerServing(recipe(1, [[null, 100]]))).toBeNull();
  });
});
