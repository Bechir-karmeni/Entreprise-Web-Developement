import type { FoodItem } from "../types/food";

export interface LabelIngredient {
  food: FoodItem;
  /** Amount for the whole recipe, in the food's serving unit. */
  grams: number;
}

export interface RecipeLabel {
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  fiberGrams: number;
  allergens: string[];
  allergensKnown: boolean;
}

const round1 = (value: number) => Math.round(value * 10) / 10;

/** Nutrition of one serving, worked out the same way as the server: each food scaled from its serving size. */
export function recipeLabel(ingredients: LabelIngredient[], servings: number): RecipeLabel {
  const per = Math.max(1, servings);
  let calories = 0;
  let protein = 0;
  let carbs = 0;
  let fat = 0;
  let fiber = 0;
  const allergens = new Set<string>();
  let allergensKnown = true;
  for (const { food, grams } of ingredients) {
    const factor = food.servingSize > 0 && grams > 0 ? grams / food.servingSize : 0;
    calories += food.calories * factor;
    protein += food.proteinGrams * factor;
    carbs += food.carbsGrams * factor;
    fat += food.fatGrams * factor;
    fiber += food.fiberGrams * factor;
    food.allergens.forEach((allergen) => allergens.add(allergen));
    allergensKnown &&= food.allergensKnown;
  }
  return {
    calories: Math.round(calories / per),
    proteinGrams: round1(protein / per),
    carbsGrams: round1(carbs / per),
    fatGrams: round1(fat / per),
    fiberGrams: round1(fiber / per),
    allergens: [...allergens].sort(),
    allergensKnown,
  };
}

/** Share of energy from each macro (protein and carbs 4 kcal/g, fat 9 kcal/g), in whole percent. */
export function energySplit(label: RecipeLabel): { protein: number; carbs: number; fat: number } {
  const p = label.proteinGrams * 4;
  const c = label.carbsGrams * 4;
  const f = label.fatGrams * 9;
  const total = p + c + f;
  if (total <= 0) return { protein: 0, carbs: 0, fat: 0 };
  return { protein: Math.round((p / total) * 100), carbs: Math.round((c / total) * 100), fat: Math.round((f / total) * 100) };
}
