import type { NutrientTotals } from "../types/food";
import type { TargetsResponse } from "../types/nutrition";

/** What the avatar says after something was logged. Each key has an EN/DE message in t.reactions. */
export type ReactionKey =
  | "firstLog"
  | "logged"
  | "proteinBoost"
  | "fiberBoost"
  | "proteinGoal"
  | "targetReached"
  | "overNow"
  | "water"
  | "waterGoal";

export interface Reaction {
  key: ReactionKey;
  /** Values for the message, for example {kcal: 320}. */
  values: Record<string, number>;
  /** Happy reactions make the avatar hop; the calm "over" one does not. */
  cheer: boolean;
}

/** Event the water card sends after adding water, so the avatar can react. */
export const WATER_ADDED = "nutriday:water-added";
export interface WaterAddedDetail {
  amountMl: number;
  totalMl: number;
  goalMl: number;
}

export function notifyWaterAdded(detail: WaterAddedDetail) {
  window.dispatchEvent(new CustomEvent<WaterAddedDetail>(WATER_ADDED, { detail }));
}

/**
 * Picks one message for a change in today's totals: the most meaningful thing that just happened.
 * Returns null when nothing was added (an entry was removed or only edited down).
 */
export function foodReaction(
  before: NutrientTotals,
  after: NutrientTotals,
  targets: Pick<TargetsResponse, "calories" | "proteinGrams">,
): Reaction | null {
  const kcal = after.calories - before.calories;
  if (kcal <= 0) return null;
  const protein = Math.round(after.proteinGrams - before.proteinGrams);
  const fiber = Math.round(after.fiberGrams - before.fiberGrams);
  const target = targets.calories;
  const values = { kcal, protein, fiber, percent: target > 0 ? Math.round((after.calories / target) * 100) : 0 };

  if (target > 0 && before.calories <= target * 1.1 && after.calories > target * 1.1) {
    return { key: "overNow", values, cheer: false };
  }
  if (target > 0 && before.calories < target * 0.95 && after.calories >= target * 0.95) {
    return { key: "targetReached", values, cheer: true };
  }
  if (targets.proteinGrams > 0 && before.proteinGrams < targets.proteinGrams && after.proteinGrams >= targets.proteinGrams) {
    return { key: "proteinGoal", values, cheer: true };
  }
  if (before.calories === 0) return { key: "firstLog", values, cheer: true };
  if (protein >= 20) return { key: "proteinBoost", values, cheer: true };
  if (fiber >= 6) return { key: "fiberBoost", values, cheer: true };
  return { key: "logged", values, cheer: true };
}

export function waterReaction(detail: WaterAddedDetail): Reaction {
  const reached = detail.goalMl > 0 && detail.totalMl >= detail.goalMl && detail.totalMl - detail.amountMl < detail.goalMl;
  return { key: reached ? "waterGoal" : "water", values: { ml: detail.amountMl, liters: Math.round(detail.totalMl / 100) / 10 }, cheer: true };
}
