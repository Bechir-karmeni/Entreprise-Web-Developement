import { authedRequest } from "./authedRequest";
import type { MealPrepResult, Recipe, RecipeInput } from "../types/recipe";
import type { MealType } from "../types/food";
import type { ShoppingItem } from "../types/shopping";

export const recipeApi = {
  list: () => authedRequest<Recipe[]>("/recipes"),
  get: (id: string) => authedRequest<Recipe>(`/recipes/${id}`),
  /** Adds the chosen ingredients (all when foodIds is omitted) to the shopping list. */
  addToShopping: (id: string, input: { portions: number; foodIds?: string[] }) =>
    authedRequest<ShoppingItem[]>(`/recipes/${id}/shopping`, { method: "POST", body: input }),
  create: (input: RecipeInput) => authedRequest<Recipe>("/recipes", { method: "POST", body: input }),
  update: (id: string, input: RecipeInput) => authedRequest<Recipe>(`/recipes/${id}`, { method: "PUT", body: input }),
  remove: (id: string) => authedRequest<void>(`/recipes/${id}`, { method: "DELETE" }),
  /** Plans one portion a day from startDate, and can stock the fridge and the shopping list. */
  mealPrep: (input: { recipeId: string; portions: number; startDate: string; mealType: MealType; addToShopping: boolean; addToFridge: boolean }) =>
    authedRequest<MealPrepResult>("/meal-prep", { method: "POST", body: input }),
};
