import { useEffect, useState } from "react";
import { AllergyWarning } from "../components/AllergyWarning";
import { Link, useNavigate, useParams } from "react-router-dom";
import { MealPrepCard } from "../components/MealPrepCard";
import { costPerServing } from "../lib/recipeCost";
import { formatEuro } from "../lib/money";
import { AppShell } from "../components/AppShell";
import { ApiError } from "../api/http";
import { recipeApi } from "../api/recipeApi";
import { logRecipePortions } from "../lib/recipeTracking";
import { useI18n } from "../i18n/useI18n";
import type { Recipe } from "../types/recipe";

const MAX_PORTIONS = 8;

interface Notice {
  tone: "ok" | "error";
  text: string;
}

export default function RecipeDetailPage() {
  const { t, language } = useI18n();
  const { id = "" } = useParams<{ id: string }>();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [portions, setPortions] = useState(1);
  const [tracking, setTracking] = useState(false);
  const [shopping, setShopping] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    setRecipe(null);
    setLoadError(null);
    recipeApi
      .get(id)
      .then((loaded) => {
        if (active) setRecipe(loaded);
      })
      .catch((error: unknown) => {
        if (active) setLoadError(error instanceof ApiError ? error.message : t.recipeDetail.notFound);
      });
    return () => {
      active = false;
    };
  }, [id, t.recipeDetail.notFound]);

  async function track() {
    if (!recipe) return;
    setTracking(true);
    setNotice(null);
    try {
      await logRecipePortions(recipe, portions);
      setNotice({ tone: "ok", text: t.recipes.trackedDone.replace("{name}", recipe.name) });
    } catch (error) {
      setNotice({ tone: "error", text: error instanceof ApiError ? error.message : t.common.genericError });
    } finally {
      setTracking(false);
    }
  }

  async function addToShopping(foodIds?: string[]) {
    if (!recipe) return;
    setShopping(true);
    setNotice(null);
    try {
      const added = await recipeApi.addToShopping(recipe.id, { portions, foodIds });
      setNotice({ tone: "ok", text: t.recipeDetail.addedToShopping.replace("{count}", String(added.length)) });
    } catch (error) {
      setNotice({ tone: "error", text: error instanceof ApiError ? error.message : t.common.genericError });
    } finally {
      setShopping(false);
    }
  }

  async function remove() {
    if (!recipe) return;
    try {
      await recipeApi.remove(recipe.id);
      navigate("/recipes");
    } catch (error) {
      setConfirmDelete(false);
      setNotice({ tone: "error", text: error instanceof ApiError ? error.message : t.common.genericError });
    }
  }

  const tagLabels = t.recipes.tags as Record<string, string>;
  const nutrition: [string, number][] = recipe
    ? [
        [t.recipes.nutrients.protein, recipe.perServing.proteinGrams],
        [t.recipes.nutrients.carbs, recipe.perServing.carbsGrams],
        [t.recipes.nutrients.fat, recipe.perServing.fatGrams],
        [t.recipes.nutrients.fiber, recipe.perServing.fiberGrams],
      ]
    : [];

  return (
    <AppShell
      title={recipe?.name ?? t.recipeDetail.title}
      subtitle={recipe?.description}
      actions={
        <>
          <SoonButton label={t.recipes.plan} />
          <SoonButton label={t.recipes.favorite} />
          {recipe?.own && (
            <Link to={`/recipes/${recipe.id}/edit`} className="btn-secondary">
              {t.recipeEditor.edit}
            </Link>
          )}
          {recipe && (
            <button
              type="button"
              onClick={track}
              disabled={tracking}
              className="btn-primary"
            >
              {t.recipeDetail.trackFor.replace("{count}", String(portions))}
            </button>
          )}
        </>
      }
    >
      <Link to="/recipes" className="text-sm font-medium text-brand-700 hover:underline">
        ← {t.recipeDetail.back}
      </Link>

      {notice && (
        <p
          role={notice.tone === "error" ? "alert" : "status"}
          className={`mt-4 rounded-lg p-3 text-sm ${
            notice.tone === "error" ? "bg-red-50 text-red-700" : "bg-ink-100 text-brand-800"
          }`}
        >
          {notice.text}
        </p>
      )}

      {loadError && (
        <p role="alert" className="alert-error mt-4">
          {loadError}
        </p>
      )}

      {!recipe && !loadError && <p className="mt-4 text-sm text-ink-600">{t.common.loading}</p>}

      {recipe && <AllergyWarning allergens={recipe.allergens} known={recipe.allergensKnown} className="mb-2" />}
      {recipe && (
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <section className="rounded-2xl bg-ink-900 p-6 text-white">
              <div className="flex flex-wrap gap-1.5">
                {recipe.own && (
                  <span className="rounded-sm bg-white px-2 py-0.5 text-xs font-medium text-ink-900">{t.recipeEditor.yourRecipe}</span>
                )}
                {recipe.tags.map((tag) => (
                  <span key={tag} className="rounded-sm border border-white/30 px-2 py-0.5 text-xs font-medium">
                    {tagLabels[tag] ?? tag}
                  </span>
                ))}
              </div>
              <dl className="mt-5 grid grid-cols-3 gap-3 text-sm">
                <div>
                  <dt className="text-brand-200">{t.recipes.timeLabel}</dt>
                  <dd className="text-lg font-semibold">{t.recipes.prepMinutes.replace("{minutes}", String(recipe.prepMinutes))}</dd>
                </div>
                <div>
                  <dt className="text-brand-200">{t.recipeDetail.servesLabel}</dt>
                  <dd className="text-lg font-semibold">{recipe.servings}</dd>
                </div>
                <div>
                  <dt className="text-brand-200">{t.recipes.kcalLabel}</dt>
                  <dd className="text-lg font-semibold">{recipe.perServing.calories}</dd>
                </div>
              </dl>
            </section>

            <section className="card p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-serif font-normal text-lg">{t.recipes.steps}</h2>
              </div>
              <ol className="mt-4 space-y-4">
                {recipe.steps.map((step, index) => (
                  <li key={index} className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-700 text-sm font-semibold text-white">
                      {index + 1}
                    </span>
                    <p className="pt-0.5 text-sm text-ink-700">{step}</p>
                  </li>
                ))}
              </ol>
            </section>

            <SoonCard title={t.recipeDetail.alternativesTitle} text={t.recipeDetail.alternativesText} />
          </div>

          <div className="space-y-4">
            <section className="card p-5">
              <h2 className="font-serif font-normal text-lg">{t.recipes.perServing}</h2>
              <p className="mt-2 num text-3xl font-normal">
                {recipe.perServing.calories}{" "}
                <span className="text-sm font-normal text-ink-500">{t.recipes.kcalLabel}</span>
              </p>
              <dl className="mt-4 space-y-2 text-sm">
                {nutrition.map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-3">
                    <dt className="text-ink-600">{label}</dt>
                    <dd className="font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
              {costPerServing(recipe) !== null && (
                <p className="mt-3 border-t border-line pt-3 text-sm text-ink-600" title={t.budget.estimateHint}>
                  {t.budget.perServing.replace("{amount}", formatEuro(costPerServing(recipe)!, language === "de" ? "de-DE" : "en-GB"))}
                </p>
              )}
            </section>

            <section className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif font-normal text-lg">{t.recipes.ingredients}</h2>
                <div className="flex items-center gap-2" role="group" aria-label={t.recipeDetail.portionsLabel}>
                  <button
                    type="button"
                    aria-label={t.recipeDetail.fewer}
                    disabled={portions <= 1}
                    onClick={() => setPortions((current) => Math.max(1, current - 1))}
                    className="h-7 w-7 rounded-full border border-ink-300 text-sm disabled:opacity-40"
                  >
                    −
                  </button>
                  <span className="min-w-[5rem] text-center text-sm font-semibold">
                    {t.recipeDetail.portionsCount.replace("{count}", String(portions))}
                  </span>
                  <button
                    type="button"
                    aria-label={t.recipeDetail.more}
                    disabled={portions >= MAX_PORTIONS}
                    onClick={() => setPortions((current) => Math.min(MAX_PORTIONS, current + 1))}
                    className="h-7 w-7 rounded-full border border-ink-300 text-sm disabled:opacity-40"
                  >
                    +
                  </button>
                </div>
              </div>
              <ul className="mt-3 divide-y divide-ink-100 text-sm">
                {recipe.ingredients.map((item, index) => (
                  <li key={`${item.foodId}-${index}`} className="flex items-center justify-between gap-3 py-2">
                    <span>{item.foodName}</span>
                    <span className="flex items-center gap-3">
                      <span className="whitespace-nowrap text-ink-500">
                        {t.recipes.grams.replace("{grams}", String(Math.round((item.grams / recipe.servings) * portions)))}
                      </span>
                      <button
                        type="button"
                        aria-label={`${t.recipeDetail.addOneToShopping}: ${item.foodName}`}
                        disabled={shopping}
                        onClick={() => addToShopping([item.foodId])}
                        className="rounded-sm border border-brand-700 px-2.5 py-0.5 text-xs font-medium text-brand-800 hover:bg-ink-100 disabled:opacity-50"
                      >
                        + {t.recipeDetail.addOneToShopping}
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => addToShopping()}
                disabled={shopping}
                className="btn-primary mt-3 w-full"
              >
                {t.recipeDetail.addAllToShopping}
              </button>
              <p className="mt-2 text-xs text-ink-500">
                {t.recipeDetail.totalKcal.replace("{kcal}", String(recipe.perServing.calories * portions))}
              </p>
            </section>

            <MealPrepCard recipe={recipe} />

            {recipe.own && (
              <section className="card p-5">
                <h2 className="font-serif text-lg font-normal">{t.recipeEditor.deleteTitle}</h2>
                {confirmDelete ? (
                  <div className="mt-2 space-y-2">
                    <p className="text-sm">{t.recipeEditor.deleteConfirm.replace("{name}", recipe.name)}</p>
                    <div className="flex gap-2">
                      <button type="button" onClick={remove} className="btn-primary bg-red-700 hover:bg-red-800">
                        {t.recipeEditor.deleteNamed.replace("{name}", recipe.name)}
                      </button>
                      <button type="button" onClick={() => setConfirmDelete(false)} className="btn-secondary">
                        {t.recipeEditor.keep}
                      </button>
                    </div>
                  </div>
                ) : (
                  <button type="button" onClick={() => setConfirmDelete(true)} className="btn-secondary mt-2">
                    {t.recipeEditor.delete}
                  </button>
                )}
              </section>
            )}

            <SoonCard title={t.recipeDetail.micronutrientsTitle} text={t.recipeDetail.micronutrientsText} />
          </div>
        </div>
      )}
    </AppShell>
  );
}

/** Placeholder for a feature that is not built yet: renders nothing, so the UI only shows what works. */
function SoonBadge() {
  return null;
}

/** Placeholder for a feature that is not built yet: renders nothing, so the UI only shows what works. */
function SoonButton(_props: { label: string }) {
  return null;
}

/** Placeholder for a feature that is not built yet: renders nothing, so the UI only shows what works. */
function SoonCard(_props: { title: string; text: string }) {
  return null;
}
