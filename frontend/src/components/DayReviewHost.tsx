import { useCallback, useEffect, useState } from "react";
import { foodApi } from "../api/foodApi";
import { nutritionApi } from "../api/nutritionApi";
import { preferencesApi } from "../api/preferencesApi";
import { useAuth } from "../auth/useAuth";
import { useFoodLogChanged } from "../lib/foodEvents";
import { localDateIso } from "../lib/foodLog";
import { reviewDay, type DayReview } from "../lib/dayReview";
import type { NutrientTotals } from "../types/food";
import type { TargetsResponse } from "../types/nutrition";
import { DayReviewDialog } from "./DayReviewDialog";

interface Shown {
  review: DayReview;
  totals: NutrientTotals;
  targets: TargetsResponse;
}

/** Per login, the day the review was last opened, so page changes do not ask the server again. */
let shownFor: { user: string; day: string } | null = null;
/** The first page of a session checks once; after that only logging food triggers a check. */
let checkedOnLoad: string | null = null;

/**
 * Pops up the end-of-day review once per day, right after breakfast, lunch and dinner are all logged
 * (on whichever page that happens). The server remembers the day, so it also shows only once across devices.
 */
export function DayReviewHost() {
  const { user } = useAuth();
  const [shown, setShown] = useState<Shown | null>(null);

  const check = useCallback(async () => {
    if (!user) return;
    const today = localDateIso(new Date());
    if (shownFor?.user === user.id && shownFor.day === today) return;
    try {
      const [day, targets, preferences] = await Promise.all([foodApi.getDay(today), nutritionApi.getTargets(), preferencesApi.get()]);
      if (preferences.dayReviewShownOn === today) {
        shownFor = { user: user.id, day: today };
        return;
      }
      const review = reviewDay(day.totals, targets, day.entries.map((entry) => entry.mealType), new Date().getHours());
      if (!review.complete) return;
      shownFor = { user: user.id, day: today };
      setShown({ review, totals: day.totals, targets });
      await preferencesApi.update({ dayReviewShownOn: today });
    } catch {
      // No profile yet, or offline: the review simply does not appear.
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const key = `${user.id}|${localDateIso(new Date())}`;
    if (checkedOnLoad === key) return;
    checkedOnLoad = key;
    void check();
  }, [user, check]);
  useFoodLogChanged(() => void check());

  if (!shown) return null;
  return <DayReviewDialog review={shown.review} totals={shown.totals} targets={shown.targets} onClose={() => setShown(null)} />;
}
