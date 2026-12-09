import { useEffect, useState } from "react";
import { feelingApi, type FeelingInsights } from "../api/feelingApi";
import { useI18n } from "../i18n/useI18n";
import { useFoodLogChanged } from "../lib/foodEvents";
import { FEELING_SAVED } from "./MealFeelingRating";

const MIN_RATED = 4;

/** What 30 days of meal ratings show: the foods that keep you full, and the ones that do not. */
export function FeelingInsightsCard({ refreshKey = 0 }: { refreshKey?: number }) {
  const { t } = useI18n();
  const f = t.feelings;
  const [insights, setInsights] = useState<FeelingInsights | null>(null);
  const [reload, setReload] = useState(0);
  useFoodLogChanged(() => setReload((n) => n + 1));

  useEffect(() => {
    const onSaved = () => setReload((n) => n + 1);
    window.addEventListener(FEELING_SAVED, onSaved);
    return () => window.removeEventListener(FEELING_SAVED, onSaved);
  }, []);

  useEffect(() => {
    feelingApi.insights().then(setInsights).catch(() => setInsights(null));
  }, [refreshKey, reload]);

  if (!insights) return null;
  const ready = insights.ratedMeals >= MIN_RATED;
  return (
    <section className="card p-5">
      <p className="eyebrow">{f.eyebrow}</p>
      <h2 className="font-serif text-lg font-normal">{f.insightsTitle}</h2>
      {!ready ? (
        <p className="mt-2 text-sm text-ink-600">
          {f.notEnough.replace("{count}", String(insights.ratedMeals)).replace("{needed}", String(MIN_RATED))}
        </p>
      ) : (
        <>
          <p className="mt-2 text-sm text-ink-600">
            {f.averages
              .replace("{count}", String(insights.ratedMeals))
              .replace("{fullness}", String(insights.averageFullness ?? "–"))
              .replace("{energy}", String(insights.averageEnergy ?? "–"))}
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <FoodList title={f.mostFilling} empty={f.noneYet} items={insights.mostFilling} tone="bg-fiber" />
            <FoodList title={f.leastFilling} empty={f.noneYet} items={insights.leastFilling} tone="bg-protein" />
          </div>
          {insights.leastFilling.length > 0 && <p className="mt-3 text-sm">{f.tip}</p>}
        </>
      )}
    </section>
  );
}

function FoodList({ title, empty, items, tone }: { title: string; empty: string; items: FeelingInsights["mostFilling"]; tone: string }) {
  return (
    <div>
      <h3 className="text-sm font-medium">{title}</h3>
      {items.length === 0 ? (
        <p className="mt-1 text-sm text-ink-500">{empty}</p>
      ) : (
        <ul className="mt-1 divide-y divide-line rounded-lg border border-line-strong">
          {items.map((item) => (
            <li key={item.name} className="flex items-center gap-2 px-3 py-2 text-sm">
              <span className={`h-2 w-2 rounded-sm ${tone}`} aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate">{item.name}</span>
              <span className="font-mono text-xs text-ink-600">{item.averageFullness}/5 · {item.meals}×</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
