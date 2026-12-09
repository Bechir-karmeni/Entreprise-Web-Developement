import { useEffect, useState } from "react";
import { householdApi, type Household } from "../api/socialApi";

/** Shared in memory so the chip on several pages does not refetch; settings updates it after changes. */
let current: Household | null | undefined;
const listeners = new Set<(value: Household | null) => void>();

export function setHousehold(value: Household | null) {
  current = value;
  listeners.forEach((listener) => listener(value));
}

/** The user's household, or null when they are not in one (undefined while loading). */
export function useHousehold(): Household | null | undefined {
  const [value, setValue] = useState<Household | null | undefined>(current);
  useEffect(() => {
    listeners.add(setValue);
    if (current === undefined) {
      householdApi
        .get()
        .then((loaded) => setHousehold(loaded ?? null))
        .catch(() => setHousehold(null));
    }
    return () => {
      listeners.delete(setValue);
    };
  }, []);
  return value;
}
