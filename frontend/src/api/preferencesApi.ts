import { authedRequest } from "./authedRequest";
import type { Language } from "../i18n/I18nContext";

/** Settings kept on the server (nothing is stored in the browser). */
export interface Preferences {
  language: Language;
  /** Day (YYYY-MM-DD) on which the lunch tip was closed, or null. */
  lunchTipDismissedOn: string | null;
  /** Allergen names (for example MILK) the user wants warnings for. */
  allergens: string[];
  /** Weekly email report every Monday (opt-in). */
  weeklyReport: boolean;
}

export const preferencesApi = {
  get: () => authedRequest<Preferences>("/users/me/preferences"),
  update: (changes: Partial<Preferences>) =>
    authedRequest<Preferences>("/users/me/preferences", { method: "PATCH", body: changes }),
};
