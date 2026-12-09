import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AppShell } from "../components/AppShell";
import { useToast } from "../components/Toaster";
import { PlusIcon } from "../components/icons";
import { recipeApi } from "../api/recipeApi";
import { shoppingApi } from "../api/shoppingApi";
import { useI18n } from "../i18n/useI18n";
import { inSeason, seasonalIngredients } from "../lib/seasonal";
import type { Recipe } from "../types/recipe";

/** Seasonal calendar (Calendar pattern, by month): regional produce in Germany and recipes that use it. */
export default function SeasonalPage() {
  const { t, language } = useI18n();
  const s = t.seasonal;
  const toast = useToast();
  const [month, setMonth] = useState(() => new Date().getMonth() + 1);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const produce = inSeason(month);
  const monthName = (m: number) => new Date(2026, m - 1, 1).toLocaleDateString(language === "de" ? "de-DE" : "en-GB", { month: "long" });

  useEffect(() => {
    recipeApi
      .list()
      .then(setRecipes)
      .catch(() => setRecipes([]));
  }, []);

  const matching = useMemo(
    () =>
      recipes
        .map((recipe) => ({ recipe, uses: seasonalIngredients(recipe.ingredients.map((ingredient) => ingredient.foodName), month) }))
        .filter((match) => match.uses.length > 0)
        .sort((a, b) => b.uses.length - a.uses.length),
    [recipes, month],
  );

  async function addToList(name: string) {
    try {
      await shoppingApi.add({ name, quantity: "", category: "PRODUCE" });
      toast({ message: s.added.replace("{name}", name) });
    } catch {
      toast({ message: t.common.genericError });
    }
  }

  return (
    <AppShell title={s.title} subtitle={s.subtitle}>
      <div className="flex gap-1 overflow-x-auto pb-1" role="group" aria-label={s.monthLabel}>
        {Array.from({ length: 12 }, (_, index) => index + 1).map((m) => (
          <button key={m} type="button" aria-pressed={month === m} onClick={() => setMonth(m)}
            className={`btn-sm shrink-0 rounded border px-3 text-sm ${month === m ? "border-ink-900 bg-ink-900 text-white" : "border-ink-900/20 hover:border-ink-900/60"}`}>
            {monthName(m).slice(0, 3)}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {(["VEGETABLE", "FRUIT"] as const).map((kind) => {
          const items = produce.filter((item) => item.kind === kind);
          return (
            <section key={kind} className="card">
              <div className="flex items-end justify-between border-b border-line px-6 pb-3 pt-5">
                <div>
                  <p className="eyebrow">{monthName(month)}</p>
                  <h2 className="mt-1 font-serif text-xl font-normal">{kind === "VEGETABLE" ? s.vegetables : s.fruit}</h2>
                </div>
                <span className="font-mono text-xs text-ink-600">{items.length}</span>
              </div>
              {items.length === 0 ? (
                <p className="px-6 py-5 text-sm text-ink-600">{s.noFruit}</p>
              ) : (
                <ul className="divide-y divide-line">
                  {items.map((item) => {
                    const name = language === "de" ? item.de : item.en;
                    return (
                      <li key={item.key} className="flex items-center justify-between gap-3 px-6 py-2.5">
                        <span className="flex items-center gap-2">
                          <span className={`h-2 w-2 rounded-sm ${kind === "VEGETABLE" ? "bg-fiber" : "bg-protein"}`} aria-hidden="true" />
                          {name}
                          {item.isNew && <span className="chip-brand">{s.isNew}</span>}
                        </span>
                        <button type="button" className="btn-ghost btn-sm" onClick={() => addToList(name)} aria-label={`${s.addToList}: ${name}`}>
                          <PlusIcon className="h-4 w-4" />
                          <span className="max-sm:sr-only">{s.addToList}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      <section className="card p-6">
        <p className="eyebrow">{s.recipesLabel}</p>
        <h2 className="mt-1 font-serif text-xl font-normal">{s.recipesTitle.replace("{month}", monthName(month))}</h2>
        {matching.length === 0 ? (
          <p className="mt-2 text-sm text-ink-600">{s.noRecipes}</p>
        ) : (
          <ul className="mt-4 grid gap-3 md:grid-cols-2">
            {matching.map(({ recipe, uses }) => (
              <li key={recipe.id}>
                <Link to={`/recipes/${recipe.id}`} className="flex h-full flex-col rounded border border-ink-900/20 bg-white p-4 transition-colors hover:border-ink-900">
                  <span className="font-serif text-lg">{recipe.name}</span>
                  <span className="mt-2 flex flex-wrap gap-1">
                    {uses.map((item) => (
                      <span key={item.key} className="chip">{language === "de" ? item.de : item.en}</span>
                    ))}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <p className="hint">{s.note}</p>
      </section>
    </AppShell>
  );
}
