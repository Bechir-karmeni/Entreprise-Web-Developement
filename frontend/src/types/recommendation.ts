import type { Recipe } from "./recipe";
import type { OnlineRecipe } from "./onlineRecipe";

export interface PromptRecommendation {
  /** Filters the prompt asked for, for example HIGH_PROTEIN or VEGETARIAN. */
  tags: string[];
  /** Words used to search by name. */
  keywords: string[];
  ownRecipes: Recipe[];
  onlineRecipes: OnlineRecipe[];
}

export interface OwnFridgeMatch {
  recipe: Recipe;
  matchedIngredients: number;
  totalIngredients: number;
  /** Matched fridge items that expire within two days (or already did). */
  useSoon: string[];
}

export interface OnlineFridgeMatch {
  recipe: OnlineRecipe;
  matchedItems: number;
}

export interface FridgeRecommendation {
  items: string[];
  ownRecipes: OwnFridgeMatch[];
  onlineRecipes: OnlineFridgeMatch[];
}

export type FridgeStatus = "EXPIRED" | "TODAY" | "SOON" | "FRESH" | "NO_DATE";

export interface FridgeItem {
  id: string;
  name: string;
  /** ISO date, or null when no expiry date was set. */
  expiresOn: string | null;
  addedOn: string;
  daysLeft: number | null;
  status: FridgeStatus;
}

export interface FridgeStats {
  used: number;
  wasted: number;
  /** Share of finished items that were eaten in the last 30 days; null when nothing was recorded. */
  usedPercent: number | null;
  useSoon: number;
  expired: number;
}
