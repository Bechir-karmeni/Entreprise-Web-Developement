import { createContext, useContext } from "react";
import type { MealType } from "../types/food";

/** Opens the "Log meal" dialog from anywhere inside the app shell, optionally for one meal. */
export const LogMealContext = createContext<(meal?: MealType) => void>(() => {});

export function useLogMeal() {
  return useContext(LogMealContext);
}
