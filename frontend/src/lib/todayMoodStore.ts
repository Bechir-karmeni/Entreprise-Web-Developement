import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { foodApi } from "../api/foodApi";
import { nutritionApi } from "../api/nutritionApi";
import { useAuth } from "../auth/useAuth";
import { FOOD_LOG_CHANGED } from "./foodEvents";
import { localDateIso } from "./foodLog";
import { reviewDay, type DayReview } from "./dayReview";
import type { MealType, NutrientTotals } from "../types/food";
import type { TargetsResponse } from "../types/nutrition";

interface Today {
  user: string;
  date: string;
  totals: NutrientTotals;
  meals: MealType[];
  targets: TargetsResponse;
}

/** Today's totals and targets, shared by every avatar of the signed-in user. Kept in memory only. */
let today: Today | null = null;
let loading: string | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

async function load(userId: string) {
  const date = localDateIso(new Date());
  loading = `${userId}|${date}`;
  try {
    const [day, targets] = await Promise.all([foodApi.getDay(date), nutritionApi.getTargets()]);
    today = { user: userId, date, totals: day.totals, meals: day.entries.map((entry) => entry.mealType), targets };
  } catch {
    // No profile yet or offline: the avatar keeps its normal face.
    today = null;
  }
  emit();
}

let currentUser: string | null = null;
if (typeof window !== "undefined") {
  window.addEventListener(FOOD_LOG_CHANGED, () => {
    if (currentUser) void load(currentUser);
  });
}

/**
 * How the signed-in user's day is going, for their avatar's face: today's review (mood, reason, percent),
 * or null when there is nothing to judge yet (no profile). Reloads after food is logged, and the mood is
 * worked out again every few minutes because "behind" or "on pace" depends on the time of day.
 */
export function useTodayMood(): (DayReview & { totals: NutrientTotals; targets: TargetsResponse }) | null {
  const { user } = useAuth();
  const [minute, setMinute] = useState(() => Math.floor(Date.now() / 300000));
  useEffect(() => {
    const timer = window.setInterval(() => setMinute(Math.floor(Date.now() / 300000)), 60000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!user) return;
    currentUser = user.id;
    const key = `${user.id}|${localDateIso(new Date())}`;
    if (loading !== key) void load(user.id);
  }, [user, minute]);

  const snapshot = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => today,
  );

  return useMemo(() => {
    if (!snapshot || snapshot.user !== user?.id) return null;
    return { ...reviewDay(snapshot.totals, snapshot.targets, snapshot.meals, new Date().getHours()), totals: snapshot.totals, targets: snapshot.targets };
    // minute makes the time-of-day part fresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshot, user?.id, minute]);
}
