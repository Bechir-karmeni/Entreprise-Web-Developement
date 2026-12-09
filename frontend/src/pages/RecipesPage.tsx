import { useEffect, useState } from "react";
import { AllergyWarning } from "../components/AllergyWarning";
import { costPerServing } from "../lib/recipeCost";
import { formatEuro } from "../lib/money";
import { PageSkeleton } from "../components/PageSkeleton";
import { Link } from "react-router-dom";
import { AppShell } from "../components/AppShell";
import { ApiError } from "../api/http";
import { profileApi } from "../api/profileApi";
import { recipeApi } from "../api/recipeApi";
import OnlineRecipesSection from "../components/OnlineRecipesSection";
import PromptRecommendations from "../components/PromptRecommendations";
import { FridgeIcon } from "../components/icons";
import { fitsGoal, type Goal } from "../lib/recipeFit";
import { logRecipePortions } from "../lib/recipeTracking";
import { useI18n } from "../i18n/useI18n";
import type { Recipe } from "../types/recipe";

type Filter = "ALL" | "MINE" | "HIGH_PROTEIN" | "QUICK" | "VEGETARIAN" | "ALLERGEN_FREE" | "PERSONALISED";

interface Notice {
  tone: "ok" | "error";
  text: string;
}

function errorText(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
}

function matchesFilter(recipe: Recipe, filter: Filter, goal: Goal | null): boolean {
  switch (filter) {
    case "HIGH_PROTEIN":
      return recipe.tags.includes("HIGH_PROTEIN");
    case "VEGETARIAN":
      return recipe.tags.includes("VEGETARIAN");
    case "QUICK":
      return recipe.prepMinutes <= 21;
    case "ALLERGEN_FREE":
      // Only a recipe whose ingredients all have allergen data, and none of them lists an allergen.
      return recipe.allergensKnown && recipe.allergens.length === 0;
    case "MINE":
      return recipe.own;
    case "PERSONALISED":
      return goal !== null && fitsGoal(recipe, goal);
    default:
      return true;
  }
}

export default function RecipesPage() {
  const { t } = useI18n();
  const [recipes, setRecipes] = useState<Recipe[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("ALL");
  const [trackingId, setTrackingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  // The profile goal drives the "Personalised" filter. Null when there is no profile.
  const [goal, setGoal] = useState<Goal | null>(null);

  useEffect(() => {
    recipeApi
      .list()
      .then(setRecipes)
      .catch((error: unknown) => setLoadError(errorText(error, t.common.genericError)));
    profileApi
      .get()
      .then((profile) => setGoal(profile.goal))
      .catch(() => setGoal(null));
  }, [t.common.genericError]);

  async function trackOnePortion(recipe: Recipe) {
    setTrackingId(recipe.id);
    setNotice(null);
    try {
      await logRecipePortions(recipe, 1);
      setNotice({ tone: "ok", text: t.recipes.trackedDone.replace("{name}", recipe.name) });
    } catch (error) {
      setNotice({ tone: "error", text: errorText(error, t.common.genericError) });
    } finally {
      setTrackingId(null);
    }
  }

  const filters: { key: Filter; label: string }[] = [
    { key: "ALL", label: t.recipes.filterAll },
    { key: "MINE", label: t.recipeEditor.filterMine },
    { key: "HIGH_PROTEIN", label: t.recipes.filterHighProtein },
    { key: "QUICK", label: t.recipes.filterQuick },
    { key: "VEGETARIAN", label: t.recipes.filterVegetarian },
    { key: "PERSONALISED", label: t.recipes.filterPersonalised },
    { key: "ALLERGEN_FREE", label: t.recipes.filterAllergenFree },
  ];

  const list = recipes ?? [];
  const visible = list.filter((recipe) => matchesFilter(recipe, filter, goal));

  return (
    <AppShell
      title={t.recipes.title}
      subtitle={t.recipes.subtitle}
      actions={
        <Link to="/recipes/new" className="btn-primary">
          {t.recipeEditor.newButton}
        </Link>
      }
    >
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label={t.recipes.filterLabel}>
        {filters.map((option) => {
          const active = filter === option.key;
          return (
            <button
              key={option.key}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(option.key)}
              className={`rounded-sm px-3 py-1.5 text-sm font-medium ${
                active ? "bg-ink-900 text-white" : "bg-white text-ink-700 border border-line-strong hover:bg-ink-100"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {notice && (
        <p
          role={notice.tone === "error" ? "alert" : "status"}
          className={`mb-4 rounded-lg p-3 text-sm ${
            notice.tone === "error" ? "bg-red-50 text-red-700" : "bg-ink-100 text-brand-800"
          }`}
        >
          {notice.text}
        </p>
      )}

      {loadError && (
        <p role="alert" className="alert-error">
          {loadError}
        </p>
      )}

      {recipes === null && !loadError && <PageSkeleton variant="grid" />}

      {recipes !== null && (
        <>
          {visible.length === 0 ? (
            <div className="card p-6 text-sm text-ink-500">
              <p>{filter === "PERSONALISED" && goal === null ? t.recipes.personalisedNoProfile : filter === "MINE" ? t.recipeEditor.noneYet : t.recipes.empty}</p>
              {filter === "MINE" && (
                <Link to="/recipes/new" className="btn-primary mt-3 inline-flex">
                  {t.recipeEditor.newButton}
                </Link>
              )}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {visible.map((recipe) => (
                <RecipeCard
                  key={recipe.id}
                  recipe={recipe}
                  busy={trackingId === recipe.id}
                  onTrack={() => trackOnePortion(recipe)}
                />
              ))}
            </div>
          )}

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <CollectionsCard recipes={list} goal={goal} onSelect={setFilter} />
            <PromptRecommendations />
          </div>
          <Link to="/fridge" className="card-interactive mt-6 flex items-center gap-4 p-5">
            <FridgeIcon className="h-8 w-8 shrink-0 text-ink-700" />
            <span className="min-w-0 flex-1">
              <span className="block font-serif text-lg">{t.fridgePage.recipesLinkTitle}</span>
              <span className="block text-sm text-ink-600">{t.fridgePage.recipesLinkText}</span>
            </span>
            <span className="link text-sm">{t.fridgePage.open}</span>
          </Link>
        </>
      )}
      <div className="mt-8">
        <OnlineRecipesSection />
      </div>
    </AppShell>
  );
}

function RecipeCard({ recipe, busy, onTrack }: { recipe: Recipe; busy: boolean; onTrack: () => void }) {
  const { t, language } = useI18n();
  const cost = costPerServing(recipe);
  const tagLabels = t.recipes.tags as Record<string, string>;
  return (
    <article className="card flex flex-col p-5 transition-colors duration-150 hover:border-ink-900/60 focus-within:border-ink-900/60">
      <div className="flex flex-wrap gap-1.5">
        {recipe.own && <span className="rounded-sm bg-ink-900 px-2 py-0.5 text-xs font-medium text-white">{t.recipeEditor.yourRecipe}</span>}
        {recipe.tags.map((tag) => (
          <span key={tag} className="rounded-sm border border-line-strong px-2 py-0.5 text-xs font-medium text-brand-800">
            {tagLabels[tag] ?? tag}
          </span>
        ))}
      </div>
      <h3 className="font-serif mt-3 font-normal text-lg">{recipe.name}</h3>
      <AllergyWarning allergens={recipe.allergens} known={recipe.allergensKnown} className="mt-1 self-start" />
      <p className="mt-1 text-sm text-ink-500">{recipe.description}</p>
      {cost !== null && (
        <p className="mt-1 text-xs text-ink-600" title={t.budget.estimateHint}>
          {t.budget.perServing.replace("{amount}", formatEuro(cost, language === "de" ? "de-DE" : "en-GB"))}
        </p>
      )}

      <dl className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-ink-50 p-3 text-center text-sm">
        <div>
          <dt className="text-xs text-ink-500">{t.recipes.timeLabel}</dt>
          <dd className="font-semibold">{t.recipes.prepMinutes.replace("{minutes}", String(recipe.prepMinutes))}</dd>
        </div>
        <div>
          <dt className="text-xs text-ink-500">{t.recipes.kcalLabel}</dt>
          <dd className="font-semibold">{recipe.perServing.calories}</dd>
        </div>
        <div>
          <dt className="text-xs text-ink-500">{t.recipes.macrosLabel}</dt>
          <dd className="font-semibold">
            {`${recipe.perServing.proteinGrams} / ${recipe.perServing.carbsGrams} / ${recipe.perServing.fatGrams}`}
          </dd>
        </div>
      </dl>

      <div className="mt-4 flex gap-2">
        <Link
          to={`/recipes/${recipe.id}`}
          className="btn-primary flex-1 text-center"
        >
          {t.recipes.viewRecipe}
        </Link>
        <button
          type="button"
          onClick={onTrack}
          disabled={busy}
          className="btn-secondary"
        >
          {t.recipes.track}
        </button>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <SoonChip label={t.recipes.plan} />
        <SoonChip label={t.recipes.favorite} />
      </div>
    </article>
  );
}

/** Placeholder for a feature that is not built yet: renders nothing, so the UI only shows what works. */
function SoonChip(_props: { label: string }) {
  return null;
}

/** Recipes grouped by time and tags. Showing a collection applies the same filter as the buttons above. */
function CollectionsCard({
  recipes,
  goal,
  onSelect,
}: {
  recipes: Recipe[];
  goal: Goal | null;
  onSelect: (filter: Filter) => void;
}) {
  const { t } = useI18n();
  const collections: { key: Filter; label: string }[] = [
    { key: "QUICK", label: t.recipes.filterQuick },
    { key: "HIGH_PROTEIN", label: t.recipes.filterHighProtein },
    { key: "VEGETARIAN", label: t.recipes.filterVegetarian },
  ];
  return (
    <section className="card p-5">
      <h2 className="font-serif font-normal text-lg">{t.recipes.collectionsTitle}</h2>
      <p className="mt-1 text-xs text-ink-500">{t.recipes.collectionsText}</p>
      <ul className="mt-4 divide-y divide-ink-100">
        {collections.map((collection) => {
          const count = recipes.filter((recipe) => matchesFilter(recipe, collection.key, goal)).length;
          return (
            <li key={collection.key} className="flex items-center justify-between gap-3 py-2 text-sm">
              <span className="font-medium text-ink-700">{collection.label}</span>
              <span className="flex items-center gap-3">
                <span className="text-xs text-ink-500">{t.recipes.collectionCount.replace("{count}", String(count))}</span>
                <button
                  type="button"
                  onClick={() => onSelect(collection.key)}
                  disabled={count === 0}
                  className="btn-secondary btn-sm"
                >
                  {t.recipes.collectionShow}
                </button>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
