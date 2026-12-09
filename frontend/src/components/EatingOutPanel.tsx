import { useState } from "react";
import { ApiError } from "../api/http";
import { foodApi } from "../api/foodApi";
import { useI18n } from "../i18n/useI18n";
import { PORTIONS, scaleDish, searchDishes, type Dish, type DishCategory } from "../lib/eatingOut";
import { notifyFoodLogChanged } from "../lib/foodEvents";
import { localDateIso } from "../lib/foodLog";
import type { MealType } from "../types/food";
import { SearchIcon } from "./icons";
import { useToast } from "./Toaster";

const CATEGORIES: (DishCategory | "ALL")[] = ["ALL", "FAST_FOOD", "ITALIAN", "ASIAN", "GERMAN", "OTHER", "BAKERY", "DRINKS"];

/** "Eating out" tab of the log window: common restaurant dishes with estimated values and three portion sizes. */
export function EatingOutPanel({ meal, onClose }: { meal: MealType; onClose: () => void }) {
  const { t, language } = useI18n();
  const e = t.eatingOut;
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<DishCategory | "ALL">("ALL");
  const [chosen, setChosen] = useState<Dish | null>(null);
  const [portion, setPortion] = useState<number>(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dishes = searchDishes(query, category);
  const name = (dish: Dish) => (language === "de" ? dish.de : dish.en);

  async function log() {
    if (!chosen) return;
    const values = scaleDish(chosen, portion);
    setSaving(true);
    setError(null);
    try {
      const size = PORTIONS.find((option) => option.factor === portion)?.key ?? "regular";
      await foodApi.addQuickEntry({
        mealType: meal,
        date: localDateIso(new Date()),
        name: `${name(chosen)} (${e.portions[size]})`.slice(0, 100),
        calories: values.kcal,
        proteinGrams: values.protein,
        carbsGrams: values.carbs,
        fatGrams: values.fat,
        fiberGrams: values.fiber,
      });
      notifyFoodLogChanged();
      onClose();
      toast({ message: e.logged.replace("{name}", name(chosen)) });
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : t.common.genericError);
    } finally {
      setSaving(false);
    }
  }

  const values = chosen ? scaleDish(chosen, portion) : null;

  return (
    <div className="grid min-h-0 flex-1 gap-0 overflow-hidden md:grid-cols-[1.4fr_1fr]">
      <div className="min-h-0 overflow-y-auto border-line p-5 md:border-r">
        <div className="flex min-h-11 items-center gap-2 rounded border border-ink-900/25 bg-white px-3 focus-within:border-ink-900">
          <SearchIcon className="h-4 w-4 text-ink-500" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={e.search}
            aria-label={e.search}
            className="min-w-0 flex-1 bg-transparent text-sm focus:outline-none"
          />
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label={e.categoryLabel}>
          {CATEGORIES.map((key) => (
            <button key={key} type="button" aria-pressed={category === key} onClick={() => setCategory(key)}
              className={`btn-sm rounded border px-2.5 text-xs ${category === key ? "border-ink-900 bg-ink-900 text-white" : "border-ink-900/20 hover:border-ink-900/60"}`}>
              {e.categories[key]}
            </button>
          ))}
        </div>
        <ul className="mt-4 divide-y divide-line">
          {dishes.map((dish) => (
            <li key={dish.key}>
              <button type="button" onClick={() => setChosen(dish)} aria-pressed={chosen?.key === dish.key}
                className={`flex min-h-11 w-full items-center justify-between gap-3 px-2 py-2 text-left text-sm transition-colors ${
                  chosen?.key === dish.key ? "bg-ink-100 font-medium" : "hover:bg-ink-50"
                }`}>
                <span>{name(dish)}</span>
                <span className="whitespace-nowrap font-mono text-xs text-ink-600">≈ {dish.kcal} kcal</span>
              </button>
            </li>
          ))}
          {dishes.length === 0 && <li className="py-4 text-sm text-ink-600">{e.none}</li>}
        </ul>
      </div>
      <div className="p-5">
        {chosen && values ? (
          <>
            <p className="eyebrow">{e.categories[chosen.category]}</p>
            <h3 className="mt-1 font-serif text-xl font-normal">{name(chosen)}</h3>
            <div className="segmented mt-4" role="group" aria-label={e.portionLabel}>
              {PORTIONS.map((option) => (
                <button key={option.key} type="button" aria-pressed={portion === option.factor} onClick={() => setPortion(option.factor)} className="segmented-item">
                  {e.portions[option.key]}
                </button>
              ))}
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3 border-t-2 border-ink-900 pt-3 text-sm">
              <div><dt className="text-xs text-ink-500">kcal</dt><dd className="num text-2xl">≈ {values.kcal}</dd></div>
              <div><dt className="text-xs text-protein">{t.today.protein}</dt><dd className="num text-xl">{values.protein} g</dd></div>
              <div><dt className="text-xs text-carbs">{t.today.carbs}</dt><dd className="num text-xl">{values.carbs} g</dd></div>
              <div><dt className="text-xs text-fat">{t.today.fat}</dt><dd className="num text-xl">{values.fat} g</dd></div>
            </dl>
            <p className="hint">{e.estimate}</p>
            {error && <p role="alert" className="alert-error mt-3">{error}</p>}
            <button type="button" className="btn-primary mt-4 w-full" onClick={log} disabled={saving}>
              {saving ? t.common.loading : e.log.replace("{meal}", t.today.meals[meal])}
            </button>
          </>
        ) : (
          <p className="text-sm text-ink-600">{e.pick}</p>
        )}
      </div>
    </div>
  );
}
