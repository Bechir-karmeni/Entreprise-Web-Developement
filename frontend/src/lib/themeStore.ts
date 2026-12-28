import { useEffect, useSyncExternalStore } from "react";
import { preferencesApi } from "../api/preferencesApi";
import { useAuth } from "../auth/useAuth";

export type Theme = "light" | "dark" | "system";

/** The chosen theme, loaded once per login from the server. "system" follows the device setting. */
let theme: Theme = "light";
let loadedFor: string | null = null;
const listeners = new Set<() => void>();
const media = typeof window !== "undefined" ? window.matchMedia?.("(prefers-color-scheme: dark)") : undefined;

/** Puts the dark class on <html> when the theme (or the device, for "system") is dark. */
function apply() {
  const dark = theme === "dark" || (theme === "system" && media?.matches === true);
  document.documentElement.classList.toggle("dark", dark);
}

media?.addEventListener?.("change", () => {
  if (theme === "system") apply();
});

function set(next: Theme) {
  theme = next;
  apply();
  listeners.forEach((listener) => listener());
}

/** Whether the page is dark right now, for the header toggle. */
export function isDark(): boolean {
  return document.documentElement.classList.contains("dark");
}

export function useTheme(): Theme {
  const { user } = useAuth();
  useEffect(() => {
    if (!user) {
      // Signed out: back to the paper look on the login pages.
      loadedFor = null;
      set("light");
      return;
    }
    if (loadedFor === user.id) return;
    loadedFor = user.id;
    preferencesApi
      .get()
      .then((preferences) => set(preferences.theme ?? "light"))
      .catch(() => {
        loadedFor = null;
      });
  }, [user]);
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => theme,
  );
}

/** Switches at once and saves the choice on the server; on failure the switch stays for this visit. */
export async function saveTheme(next: Theme): Promise<void> {
  set(next);
  await preferencesApi.update({ theme: next });
}
