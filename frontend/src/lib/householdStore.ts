import { useEffect, useState } from "react";
import { householdApi, type Household } from "../api/socialApi";
import { useAuth } from "../auth/useAuth";

/** Shared in memory so the chip on several pages does not refetch; settings updates it after changes. */
let current: Household | null | undefined;
let loadedFor: string | null = null;
const listeners = new Set<(value: Household | null) => void>();

export function setHousehold(value: Household | null) {
  current = value;
  listeners.forEach((listener) => listener(value));
}

/** The user's household, or null when they are not in one (undefined while loading). */
export function useHousehold(): Household | null | undefined {
  const { user } = useAuth();
  const [value, setValue] = useState<Household | null | undefined>(loadedFor === user?.id ? current : undefined);
  useEffect(() => {
    listeners.add(setValue);
    // Load again after a different user signs in on the same tab.
    if (user && loadedFor !== user.id) {
      loadedFor = user.id;
      current = undefined;
      householdApi
        .get()
        .then((loaded) => setHousehold(loaded ?? null))
        .catch(() => setHousehold(null));
    }
    return () => {
      listeners.delete(setValue);
    };
  }, [user]);
  return value;
}
