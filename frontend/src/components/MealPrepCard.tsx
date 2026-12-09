import { useState } from "react";
import { Link } from "react-router-dom";
import { ApiError } from "../api/http";
import { recipeApi } from "../api/recipeApi";
import { useI18n } from "../i18n/useI18n";
import { MEAL_ORDER, localDateIso } from "../lib/foodLog";
import type { MealType } from "../types/food";
import type { MealPrepResult, Recipe } from "../types/recipe";

/** Cook once, eat several days: plans one portion a day and can stock the fridge and shopping list. */
export function MealPrepCard({ recipe }: { recipe: Recipe }) {
  const { t, language } = useI18n();
  const m = t.mealPrep;
  const [portions, setPortions] = useState(4);
  const [startDate, setStartDate] = useState(() => localDateIso(new Date()));
  const [meal, setMeal] = useState<MealType>("LUNCH");
  const [addToShopping, setAddToShopping] = useState(true);
  const [addToFridge, setAddToFridge] = useState(true);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<MealPrepResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const dayName = (iso: string) =>
    new Date(`${iso}T00:00:00`).toLocaleDateString(language === "de" ? "de-DE" : "en-GB", { weekday: "short", day: "numeric", month: "short" });

  async function prepare() {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      setResult(await recipeApi.mealPrep({ recipeId: recipe.id, portions, startDate, mealType: meal, addToShopping, addToFridge }));
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : t.common.genericError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card p-5">
      <h2 className="font-serif text-lg font-normal">{m.title}</h2>
      <p className="mt-1 text-sm text-ink-600">{m.text}</p>

      <div className="mt-4 flex items-center justify-between gap-2">
        <span className="text-sm" id="prep-portions-label">{m.portions}</span>
        <div className="flex items-center gap-2" role="group" aria-labelledby="prep-portions-label">
          <button type="button" aria-label={t.recipeDetail.fewer} disabled={portions <= 2} onClick={() => setPortions((n) => n - 1)}
            className="h-11 w-11 rounded-full border border-ink-300 disabled:opacity-40">−</button>
          <span className="w-6 text-center font-mono">{portions}</span>
          <button type="button" aria-label={t.recipeDetail.more} disabled={portions >= 6} onClick={() => setPortions((n) => n + 1)}
            className="h-11 w-11 rounded-full border border-ink-300 disabled:opacity-40">+</button>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="prep-start" className="label">{m.start}</label>
          <input id="prep-start" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} className="input mt-1" />
        </div>
        <div>
          <label htmlFor="prep-meal" className="label">{m.meal}</label>
          <select id="prep-meal" value={meal} onChange={(event) => setMeal(event.target.value as MealType)} className="input mt-1">
            {MEAL_ORDER.map((type) => (
              <option key={type} value={type}>{t.today.meals[type]}</option>
            ))}
          </select>
        </div>
      </div>
      <label className="mt-3 flex min-h-11 items-center gap-2 text-sm">
        <input type="checkbox" checked={addToShopping} onChange={(event) => setAddToShopping(event.target.checked)} />
        {m.addShopping}
      </label>
      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input type="checkbox" checked={addToFridge} onChange={(event) => setAddToFridge(event.target.checked)} />
        {m.addFridge}
      </label>
      <button type="button" onClick={prepare} disabled={busy} className="btn-primary mt-3 w-full">
        {m.plan.replace("{count}", String(portions))}
      </button>

      {error && <p role="alert" className="alert-error mt-3">{error}</p>}
      {result && (
        <div role="status" className="mt-3 space-y-2 rounded-lg border border-line-strong bg-ink-50 p-3 text-sm">
          <p>{m.planned.replace("{days}", result.plannedDays.map(dayName).join(", "))}</p>
          {result.fridgeItem && result.useBy && (
            <p>{m.fridge.replace("{date}", dayName(result.useBy))}</p>
          )}
          {addToShopping && <p>{m.shopping.replace("{count}", String(result.shoppingItems))}</p>}
          {result.freezeSome && <p className="font-medium">{m.freeze}</p>}
          <Link to="/meal-planner" className="link">{m.openPlanner}</Link>
        </div>
      )}
    </section>
  );
}
