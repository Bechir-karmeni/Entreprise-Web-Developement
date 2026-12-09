import type { Recipe } from "../types/recipe";

/**
 * Rough German supermarket prices (2026, discounter level) in cents per kg or litre, by food kind.
 * Used only to compare recipes and keep a plan near a budget, never shown as an exact price.
 */
export const CENTS_PER_KG: Record<string, number> = {
  PROTEIN: 1100, // chicken breast, eggs, tofu
  FISH: 1600,
  DAIRY: 250, // milk, yoghurt
  GRAIN: 220, // rice, oats, bread
  LEGUME: 300, // cooked or canned beans and lentils
  VEGETABLE: 250,
  FRUIT: 280,
  FAT: 900, // oils
  NUTS_AND_SEEDS: 1200,
  OTHER: 600,
};

/** Price of one piece, for foods counted in pieces (an egg, an apple). */
export const CENTS_PER_PIECE: Record<string, number> = {
  PROTEIN: 30,
  FRUIT: 40,
  VEGETABLE: 50,
  GRAIN: 40,
  OTHER: 80,
};

/** Name words that are clearly cheaper or dearer than their kind's average. */
const NAME_FACTORS: [RegExp, number][] = [
  [/salmon|lachs|shrimp|garnel|prawn/i, 1.5],
  [/beef|rind|steak/i, 1.3],
  [/egg|\bei\b|tofu/i, 0.5],
  [/olive oil/i, 1.2],
  [/potato|kartoffel|carrot|möhre|cabbage|kohl|onion|zwiebel/i, 0.5],
  [/cheese|käse|parmesan|feta|mozzarella/i, 3],
];

/** Estimated cost of one serving in cents, or null when an ingredient has no food data to price it. */
export function costPerServing(recipe: Recipe): number | null {
  let total = 0;
  for (const ingredient of recipe.ingredients) {
    const food = ingredient.food;
    if (!food) return null;
    const factor = NAME_FACTORS.find(([pattern]) => pattern.test(food.name))?.[1] ?? 1;
    if (food.servingUnit === "piece") {
      total += ingredient.grams * (CENTS_PER_PIECE[food.category] ?? CENTS_PER_PIECE.OTHER) * factor;
    } else {
      total += (ingredient.grams / 1000) * (CENTS_PER_KG[food.category] ?? CENTS_PER_KG.OTHER) * factor;
    }
  }
  return Math.round(total / Math.max(1, recipe.servings));
}
