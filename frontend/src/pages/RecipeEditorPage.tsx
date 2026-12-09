import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AppShell } from "../components/AppShell";
import { AllergyWarning } from "../components/AllergyWarning";
import { GradeBadge } from "../components/GradeBadge";
import { useToast } from "../components/Toaster";
import { ApiError } from "../api/http";
import { foodApi } from "../api/foodApi";
import { recipeApi } from "../api/recipeApi";
import { useI18n } from "../i18n/useI18n";
import { energySplit, recipeLabel, type LabelIngredient } from "../lib/recipeLabel";
import type { FoodItem } from "../types/food";

const TAGS = ["VEGETARIAN", "QUICK", "HIGH_PROTEIN"] as const;
const MAX_INGREDIENTS = 25;

interface Row {
  food: FoodItem;
  amountText: string;
}

function amountOf(row: Row): number {
  const value = Number(row.amountText.replace(",", "."));
  return Number.isFinite(value) && value > 0 ? value : 0;
}

/** Form page: write or edit an own recipe. The nutrition label on the right updates with every change. */
export default function RecipeEditorPage() {
  const { t } = useI18n();
  const e = t.recipeEditor;
  const toast = useToast();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const editing = Boolean(id);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [servings, setServings] = useState(2);
  const [prepMinutes, setPrepMinutes] = useState(20);
  const [tags, setTags] = useState<string[]>([]);
  const [stepsText, setStepsText] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nameTouched, setNameTouched] = useState(false);

  useEffect(() => {
    if (!id) return;
    recipeApi
      .get(id)
      .then((recipe) => {
        if (!recipe.own) {
          navigate(`/recipes/${recipe.id}`, { replace: true });
          return;
        }
        setName(recipe.name);
        setDescription(recipe.description);
        setServings(recipe.servings);
        setPrepMinutes(recipe.prepMinutes);
        setTags(recipe.tags);
        setStepsText(recipe.steps.join("\n"));
        setRows(
          recipe.ingredients
            .filter((item) => item.food)
            .map((item) => ({ food: item.food as FoodItem, amountText: String(Math.round(item.grams * 10) / 10) })),
        );
      })
      .catch((failure: unknown) => setError(failure instanceof ApiError ? failure.message : t.recipeDetail.notFound))
      .finally(() => setLoading(false));
  }, [id, navigate, t.recipeDetail.notFound]);

  useEffect(() => {
    const text = query.trim();
    if (text.length < 2) {
      setResults([]);
      return;
    }
    let active = true;
    const handle = window.setTimeout(() => {
      Promise.all([foodApi.search(text, "CUSTOM"), foodApi.search(text, "COMMON")])
        .then(([custom, common]) => {
          if (active) setResults([...custom.content, ...common.content].slice(0, 8));
        })
        .catch(() => {
          if (active) setResults([]);
        });
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(handle);
    };
  }, [query]);

  const label = useMemo(
    () => recipeLabel(rows.map((row): LabelIngredient => ({ food: row.food, grams: amountOf(row) })), servings),
    [rows, servings],
  );
  const split = energySplit(label);
  const nameError = nameTouched && name.trim() === "" ? e.nameRequired : null;

  function addFood(food: FoodItem) {
    setRows((current) =>
      current.some((row) => row.food.id === food.id) || current.length >= MAX_INGREDIENTS
        ? current
        : [...current, { food, amountText: String(food.servingSize) }],
    );
    setQuery("");
    setResults([]);
  }

  function setAmount(foodId: string, amountText: string) {
    setRows((current) => current.map((row) => (row.food.id === foodId ? { ...row, amountText } : row)));
  }

  function toggleTag(tag: string) {
    setTags((current) => (current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag]));
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setNameTouched(true);
    if (name.trim() === "") return;
    if (rows.length === 0) {
      setError(e.needIngredient);
      return;
    }
    if (rows.some((row) => amountOf(row) <= 0 || amountOf(row) > 5000)) {
      setError(e.amountError);
      return;
    }
    setSaving(true);
    setError(null);
    const input = {
      name: name.trim(),
      description: description.trim(),
      servings,
      prepMinutes,
      tags,
      steps: stepsText.split("\n").map((step) => step.trim()).filter(Boolean),
      ingredients: rows.map((row) => ({ foodId: row.food.id, grams: amountOf(row) })),
    };
    try {
      const saved = id ? await recipeApi.update(id, input) : await recipeApi.create(input);
      toast({ message: e.saved.replace("{name}", saved.name) });
      navigate(`/recipes/${saved.id}`);
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : t.common.genericError);
    } finally {
      setSaving(false);
    }
  }

  const tagLabels = t.recipes.tags as Record<string, string>;

  return (
    <AppShell title={editing ? e.editTitle : e.newTitle} subtitle={e.subtitle}>
      <Link to={id ? `/recipes/${id}` : "/recipes"} className="link text-sm">
        ← {t.recipeDetail.back}
      </Link>

      {loading ? (
        <p className="mt-4 text-sm text-ink-600">{t.common.loading}</p>
      ) : (
        <form onSubmit={save} noValidate className="mt-4 grid gap-4 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <section className="card space-y-4 p-6">
              <div>
                <label htmlFor="recipe-name" className="label">{e.name}</label>
                <input
                  id="recipe-name"
                  value={name}
                  maxLength={150}
                  onChange={(event) => setName(event.target.value)}
                  onBlur={() => setNameTouched(true)}
                  aria-invalid={nameError !== null}
                  aria-describedby={nameError ? "recipe-name-error" : undefined}
                  className="input mt-1"
                />
                {nameError && <p id="recipe-name-error" className="mt-1 text-sm text-red-700">{nameError}</p>}
              </div>
              <div>
                <label htmlFor="recipe-description" className="label">{e.description}</label>
                <input
                  id="recipe-description"
                  value={description}
                  maxLength={500}
                  onChange={(event) => setDescription(event.target.value)}
                  className="input mt-1"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="recipe-servings" className="label">{e.servings}</label>
                  <input
                    id="recipe-servings"
                    type="number"
                    min={1}
                    max={12}
                    value={servings}
                    onChange={(event) => setServings(Math.min(12, Math.max(1, Number(event.target.value) || 1)))}
                    className="input mt-1"
                  />
                </div>
                <div>
                  <label htmlFor="recipe-minutes" className="label">{e.minutes}</label>
                  <input
                    id="recipe-minutes"
                    type="number"
                    min={1}
                    max={600}
                    value={prepMinutes}
                    onChange={(event) => setPrepMinutes(Math.min(600, Math.max(1, Number(event.target.value) || 1)))}
                    className="input mt-1"
                  />
                </div>
              </div>
              <fieldset>
                <legend className="label">{e.tags}</legend>
                <div className="mt-1 flex flex-wrap gap-2">
                  {TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      aria-pressed={tags.includes(tag)}
                      onClick={() => toggleTag(tag)}
                      className={`min-h-11 rounded-sm border px-3 text-sm ${
                        tags.includes(tag) ? "border-ink-900 bg-ink-900 text-white" : "border-line-strong hover:bg-ink-100"
                      }`}
                    >
                      {tagLabels[tag] ?? tag}
                    </button>
                  ))}
                </div>
              </fieldset>
            </section>

            <section className="card p-6">
              <h2 className="font-serif text-lg font-normal">{t.recipes.ingredients}</h2>
              <label htmlFor="recipe-food-search" className="label mt-3 block">{e.addIngredient}</label>
              <input
                id="recipe-food-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={e.searchHint}
                className="input mt-1"
                autoComplete="off"
              />
              {results.length > 0 && (
                <ul className="mt-2 divide-y divide-line rounded-lg border border-line-strong" aria-label={e.results}>
                  {results.map((food) => (
                    <li key={food.id}>
                      <button
                        type="button"
                        onClick={() => addFood(food)}
                        className="flex min-h-11 w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-ink-50"
                      >
                        <GradeBadge grade={food.grade} />
                        <span className="min-w-0 flex-1 truncate">{food.name}</span>
                        <span className="font-mono text-xs text-ink-500">
                          {food.calories} kcal / {food.servingSize} {food.servingUnit}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {rows.length === 0 ? (
                <p className="mt-4 rounded-lg border border-dashed border-line-strong p-4 text-sm text-ink-600">{e.noIngredients}</p>
              ) : (
                <ul className="mt-4 divide-y divide-line rounded-lg border border-line-strong">
                  {rows.map((row) => (
                    <li key={row.food.id} className="flex flex-wrap items-center gap-3 px-3 py-2">
                      <span className="flex min-w-0 flex-1 items-center gap-2 text-sm">
                        <GradeBadge grade={row.food.grade} />
                        <span className="truncate">{row.food.name}</span>
                      </span>
                      <label className="flex items-center gap-1 text-sm">
                        <span className="sr-only">{e.amountFor.replace("{name}", row.food.name)}</span>
                        <input
                          inputMode="decimal"
                          value={row.amountText}
                          onChange={(event) => setAmount(row.food.id, event.target.value)}
                          className="input w-24 text-right"
                        />
                        <span className="w-10 text-ink-600">{row.food.servingUnit}</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setRows((current) => current.filter((item) => item.food.id !== row.food.id))}
                        className="min-h-11 text-sm text-ink-600 underline underline-offset-4 hover:text-ink-900"
                      >
                        {e.remove}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="card p-6">
              <label htmlFor="recipe-steps" className="font-serif text-lg font-normal">{t.recipes.steps}</label>
              <p className="mt-1 text-sm text-ink-600">{e.stepsHint}</p>
              <textarea
                id="recipe-steps"
                rows={6}
                value={stepsText}
                onChange={(event) => setStepsText(event.target.value)}
                className="input mt-2"
              />
            </section>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-4 lg:self-start">
            <section className="card p-5" aria-live="polite">
              <p className="eyebrow">{e.labelEyebrow}</p>
              <h2 className="font-serif text-lg font-normal">{t.recipes.perServing}</h2>
              <p className="mt-2 border-b-4 border-ink-900 pb-2 num text-4xl">
                {label.calories} <span className="text-sm text-ink-600">kcal</span>
              </p>
              <dl className="divide-y divide-line text-sm">
                {(
                  [
                    [t.recipes.nutrients.protein, label.proteinGrams, split.protein, "bg-protein"],
                    [t.recipes.nutrients.carbs, label.carbsGrams, split.carbs, "bg-carbs"],
                    [t.recipes.nutrients.fat, label.fatGrams, split.fat, "bg-fat"],
                    [t.recipes.nutrients.fiber, label.fiberGrams, null, "bg-fiber"],
                  ] as const
                ).map(([nutrient, grams, share, tone]) => (
                  <div key={nutrient} className="flex items-center gap-2 py-2">
                    <span className={`h-2 w-2 rounded-sm ${tone}`} aria-hidden="true" />
                    <dt className="flex-1">{nutrient}</dt>
                    <dd className="font-mono">
                      {grams} g{share !== null && <span className="ml-2 text-ink-500">{share}%</span>}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="mt-2 text-xs text-ink-500">{e.labelNote.replace("{servings}", String(servings))}</p>
              <AllergyWarning allergens={label.allergens} known={label.allergensKnown || rows.length === 0} className="mt-3" />
            </section>

            {error && <p role="alert" className="alert-error">{error}</p>}
            <button type="submit" disabled={saving} className="btn-primary w-full">
              {saving ? t.common.loading : editing ? e.saveChanges : e.create}
            </button>
          </aside>
        </form>
      )}
    </AppShell>
  );
}
