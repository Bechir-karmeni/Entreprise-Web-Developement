import { useEffect, useState } from "react";
import { foodApi } from "../api/foodApi";
import { useI18n } from "../i18n/useI18n";
import { GradeBadge } from "./GradeBadge";
import type { FoodItem } from "../types/food";

/** For a food graded B to E: up to three foods of the same kind with a better grade, each one tap to swap in. */
export function SwapSuggestions({ food, onSwap }: { food: FoodItem; onSwap: (swap: FoodItem) => void }) {
  const { t } = useI18n();
  const [swaps, setSwaps] = useState<FoodItem[]>([]);
  const worthAsking = Boolean(food.grade) && food.grade !== "A";

  useEffect(() => {
    let active = true;
    setSwaps([]);
    if (!worthAsking) return;
    foodApi
      .swaps(food.id)
      .then((found) => {
        if (active) setSwaps(found);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [food.id, worthAsking]);

  if (swaps.length === 0) return null;
  return (
    <section className="mt-4 rounded-xl border border-line-strong bg-white p-3" aria-label={t.grade.swapsTitle}>
      <p className="text-xs font-medium text-ink-600">{t.grade.swapsTitle}</p>
      <ul className="mt-2 space-y-1.5">
        {swaps.map((swap) => (
          <li key={swap.id} className="flex items-center gap-2 text-sm">
            <GradeBadge grade={swap.grade} />
            <span className="min-w-0 flex-1 truncate">{swap.name}</span>
            <span className="font-mono text-xs text-ink-500">{Math.round((swap.calories * 100) / swap.servingSize)} kcal/100</span>
            <button type="button" onClick={() => onSwap(swap)} className="btn-secondary btn-sm min-h-9">
              {t.grade.swap}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
