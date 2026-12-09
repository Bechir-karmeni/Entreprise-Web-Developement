import { authedRequest } from "./authedRequest";
import type { MealType } from "../types/food";

/** How a meal felt: 1 = very low, 5 = very high. */
export interface MealFeeling {
  date: string;
  mealType: MealType;
  fullness: number;
  energy: number;
  note: string | null;
}

export interface FoodFeeling {
  name: string;
  averageFullness: number;
  meals: number;
}

export interface FeelingInsights {
  ratedMeals: number;
  averageFullness: number | null;
  averageEnergy: number | null;
  fullnessByMeal: Record<string, number>;
  mostFilling: FoodFeeling[];
  leastFilling: FoodFeeling[];
}

export const feelingApi = {
  save: (input: MealFeeling) => authedRequest<MealFeeling>("/feelings", { method: "PUT", body: input }),
  range: (from: string, to: string) => authedRequest<MealFeeling[]>(`/feelings?from=${from}&to=${to}`),
  insights: () => authedRequest<FeelingInsights>("/feelings/insights"),
};
