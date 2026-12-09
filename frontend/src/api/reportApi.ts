import { authedRequest } from "./authedRequest";

export interface WeeklyReport {
  from: string;
  to: string;
  daysLogged: number;
  averageCalories: number;
  calorieTarget: number;
  daysOnTarget: number;
  proteinDays: number;
  waterDays: number;
  fiveADayDays: number;
  xpEarned: number;
  badgesEarned: string[];
  fridgeUsed: number;
  fridgeWasted: number;
  tip: string;
}

export const reportApi = {
  /** The last 7 days as the weekly email shows them. */
  preview: () => authedRequest<WeeklyReport>("/reports/weekly"),
  /** Sends the report to the user's own address now. */
  send: () => authedRequest<void>("/reports/weekly/send", { method: "POST" }),
};
