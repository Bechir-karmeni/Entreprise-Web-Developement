import { useEffect, useSyncExternalStore } from "react";
import { preferencesApi } from "../api/preferencesApi";
import { useAuth } from "../auth/useAuth";

/**
 * The signed-in user's allergies, loaded once per login from the server and shared by every warning.
 * Kept in memory only. The settings page calls setMyAllergens after saving.
 */
let allergens: string[] = [];
let loadedFor: string | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function setMyAllergens(next: string[]) {
  allergens = next;
  emit();
}

export function useMyAllergens(): string[] {
  const { user } = useAuth();
  useEffect(() => {
    if (!user || loadedFor === user.id) return;
    loadedFor = user.id;
    preferencesApi
      .get()
      .then((preferences) => setMyAllergens(preferences.allergens ?? []))
      .catch(() => {
        loadedFor = null;
      });
  }, [user]);
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => allergens,
  );
}

/** The user's allergens that a food or recipe contains. Wheat counts as gluten and the other way round. */
export function matchingAllergens(contains: string[], mine: string[]): string[] {
  const expanded = new Set(mine);
  if (expanded.has("GLUTEN")) expanded.add("WHEAT");
  if (expanded.has("WHEAT")) expanded.add("GLUTEN");
  return contains.filter((allergen) => expanded.has(allergen));
}
