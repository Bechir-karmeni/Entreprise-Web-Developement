import { useEffect, useState } from "react";
import { feelingApi, type MealFeeling } from "../api/feelingApi";
import { useI18n } from "../i18n/useI18n";
import type { MealType } from "../types/food";

const SCALE = [1, 2, 3, 4, 5] as const;
/** Fired after a rating is saved, so the insights card can reload. */
export const FEELING_SAVED = "nutriday:feeling-saved";

/** Two quick 1-5 ratings under a logged meal: how full it kept you and how much energy you had. Saves on tap. */
export function MealFeelingRating({ date, meal, initial }: { date: string; meal: MealType; initial: MealFeeling | null }) {
  const { t } = useI18n();
  const f = t.feelings;
  const [fullness, setFullness] = useState(initial?.fullness ?? 0);
  const [energy, setEnergy] = useState(initial?.energy ?? 0);
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");

  useEffect(() => {
    setFullness(initial?.fullness ?? 0);
    setEnergy(initial?.energy ?? 0);
    setStatus("idle");
  }, [initial, date, meal]);

  async function rate(nextFullness: number, nextEnergy: number) {
    setFullness(nextFullness);
    setEnergy(nextEnergy);
    // Both ratings are needed; until the second is picked, the first is only kept on screen.
    if (nextFullness === 0 || nextEnergy === 0) return;
    try {
      await feelingApi.save({ date, mealType: meal, fullness: nextFullness, energy: nextEnergy, note: null });
      setStatus("saved");
      window.dispatchEvent(new Event(FEELING_SAVED));
    } catch {
      setStatus("error");
    }
  }

  const row = (label: string, value: number, low: string, high: string, onPick: (n: number) => void) => (
    <div className="flex flex-wrap items-center gap-2">
      <span className="w-16 text-xs text-ink-600">{label}</span>
      <div className="flex gap-1" role="radiogroup" aria-label={`${label}: 1 ${low}, 5 ${high}`}>
        {SCALE.map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${label} ${n}`}
            onClick={() => onPick(n)}
            className={`h-9 w-9 rounded-sm border font-mono text-sm md:h-8 md:w-8 ${
              value === n ? "border-ink-900 bg-ink-900 text-white" : n <= value ? "border-ink-900/40 bg-ink-100" : "border-line-strong hover:bg-ink-50"
            }`}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="mt-3 space-y-1.5 border-t border-line pt-3">
      <p className="text-xs font-medium text-ink-600">{f.question}</p>
      {row(f.fullness, fullness, f.low, f.high, (n) => rate(n, energy))}
      {row(f.energy, energy, f.low, f.high, (n) => rate(fullness, n))}
      <p className="min-h-4 text-xs text-ink-500" role="status">
        {status === "saved" ? f.saved : status === "error" ? t.common.genericError : fullness > 0 && energy === 0 ? f.oneMore : ""}
      </p>
    </div>
  );
}
