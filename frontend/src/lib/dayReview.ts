import type { AvatarMood } from "../components/Avatar";
import type { MealType, NutrientTotals } from "../types/food";
import type { TargetsResponse } from "../types/nutrition";

/** Breakfast, lunch and dinner: once all three are logged, the day gets its review. Snacks are optional. */
export const MAIN_MEALS: MealType[] = ["BREAKFAST", "LUNCH", "DINNER"];

export type Verdict = "great" | "good" | "eatMore" | "over";
export type Win = "calories" | "protein" | "fiber";
export type Tip = "eatMore" | "protein" | "fiber" | "aBitMore" | "overTomorrow";
/** What the buddy says before the day is complete. */
export type Nudge = "breakfast" | "lunch" | "dinner" | "eveningLow" | "onTrack";

export interface DayReview {
  /** All main meals are logged, so the day can be judged. */
  complete: boolean;
  verdict: Verdict | null;
  nudge: Nudge | null;
  /** The next main meal still to log, or null when all are logged. */
  nextMeal: MealType | null;
  wins: Win[];
  tips: Tip[];
  /** Calories eaten as a share of the target, in whole percent. */
  percent: number;
  mood: AvatarMood;
}

/** Above this share of the protein or fibre target, that nutrient counts as a win. */
const PROTEIN_OK = 0.9;
const FIBER_OK = 0.8;

/**
 * Judges the day once breakfast, lunch and dinner are logged. Clearly too little food gets "eat more", never
 * praise, so the app does not reward under-eating; going over gets a calm tip for tomorrow, never blame.
 */
export function reviewDay(
  totals: NutrientTotals,
  targets: Pick<TargetsResponse, "calories" | "proteinGrams" | "fiberGrams">,
  loggedMeals: Iterable<MealType>,
  hour: number,
): DayReview {
  const logged = new Set(loggedMeals);
  const nextMeal = MAIN_MEALS.find((meal) => !logged.has(meal)) ?? null;
  const ratio = targets.calories > 0 ? totals.calories / targets.calories : 0;
  const percent = Math.round(ratio * 100);
  const proteinOk = targets.proteinGrams > 0 && totals.proteinGrams >= targets.proteinGrams * PROTEIN_OK;
  const fiberOk = targets.fiberGrams > 0 && totals.fiberGrams >= targets.fiberGrams * FIBER_OK;
  const base = { nextMeal, percent, wins: [] as Win[], tips: [] as Tip[] };

  if (nextMeal !== null) {
    // Late in the evening with little eaten: say so even before dinner is logged.
    if (hour >= 20 && ratio < 0.5) {
      return { ...base, complete: false, verdict: null, nudge: "eveningLow", mood: "hungry", tips: ["eatMore"] };
    }
    const nudge: Nudge = ratio >= 0.6 && nextMeal === "DINNER" ? "onTrack" : (nextMeal.toLowerCase() as Nudge);
    return { ...base, complete: false, verdict: null, nudge, mood: ratio > 0 ? "happy" : "default" };
  }

  const wins: Win[] = [];
  const tips: Tip[] = [];
  if (ratio < 0.75) {
    tips.push("eatMore");
    if (!proteinOk) tips.push("protein");
    return { ...base, complete: true, verdict: "eatMore", nudge: null, wins, tips, mood: "hungry" };
  }
  if (ratio > 1.2) {
    tips.push("overTomorrow");
    if (!fiberOk) tips.push("fiber");
    if (proteinOk) wins.push("protein");
    return { ...base, complete: true, verdict: "over", nudge: null, wins, tips, mood: "concerned" };
  }
  const inRange = ratio >= 0.85 && ratio <= 1.15;
  if (inRange) wins.push("calories");
  if (proteinOk) wins.push("protein");
  if (fiberOk) wins.push("fiber");
  if (!proteinOk) tips.push("protein");
  if (!fiberOk) tips.push("fiber");
  if (ratio < 0.85) tips.push("aBitMore");
  if (ratio > 1.15) tips.push("overTomorrow");
  const great = wins.length === 3;
  return { ...base, complete: true, verdict: great ? "great" : "good", nudge: null, wins, tips, mood: great ? "proud" : "happy" };
}
