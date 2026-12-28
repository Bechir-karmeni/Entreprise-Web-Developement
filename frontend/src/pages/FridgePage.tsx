import { useCallback, useEffect, useState, type FormEvent } from "react";
import { SwipeRow } from "../components/SwipeRow";
import { HouseholdChip } from "../components/HouseholdChip";
import { Link } from "react-router-dom";
import { AppShell } from "../components/AppShell";
import { AnimatedNumber } from "../components/AnimatedNumber";
import { PageSkeleton } from "../components/PageSkeleton";
import PantryScanner from "../components/PantryScanner";
import { useToast } from "../components/Toaster";
import { CheckIcon, CloseIcon, TrashIcon } from "../components/icons";
import { ApiError } from "../api/http";
import { fridgeApi, recommendationApi } from "../api/recommendationApi";
import { useI18n } from "../i18n/useI18n";
import { addDays, suggestShelfDays } from "../lib/shelfLife";
import type { FridgeItem, FridgeRecommendation, FridgeStats, FridgeStatus } from "../types/recommendation";

const GROUPS: FridgeStatus[] = ["EXPIRED", "TODAY", "SOON", "FRESH", "NO_DATE"];

const STATUS_TONE: Record<FridgeStatus, string> = {
  EXPIRED: "border-red-700/40 text-red-800",
  TODAY: "border-brand-700/50 text-brand-800",
  SOON: "border-brand-700/40 text-brand-800",
  FRESH: "border-fiber/40 text-fiber",
  NO_DATE: "border-line-strong text-ink-600",
};

const STATUS_BAR: Record<FridgeStatus, string> = {
  EXPIRED: "bg-red-700",
  TODAY: "bg-brand-500",
  SOON: "bg-brand-400",
  FRESH: "bg-fiber",
  NO_DATE: "bg-ink-200",
};

function errorText(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
}

function capitalize(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/**
 * Anti-food-waste fridge (List / Index page): add what you bought with an expiry date, see what needs using
 * first, mark items as used or thrown away for the 30-day waste score, and find recipes that use the
 * soon-to-expire items.
 */
export default function FridgePage() {
  const { t } = useI18n();
  const f = t.fridgePage;
  const toast = useToast();
  const [items, setItems] = useState<FridgeItem[] | null>(null);
  const [stats, setStats] = useState<FridgeStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const [list, numbers] = await Promise.all([fridgeApi.list(), fridgeApi.stats()]);
      setItems(list);
      setStats(numbers);
      setError(null);
    } catch (failure) {
      setError(errorText(failure, t.common.genericError));
      setItems((current) => current ?? []);
    }
  }, [t.common.genericError]);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function finish(item: FridgeItem, outcome: "USED" | "WASTED") {
    setBusyId(item.id);
    try {
      await fridgeApi.finish(item.id, outcome);
      toast({ message: (outcome === "USED" ? f.usedToast : f.wastedToast).replace("{name}", capitalize(item.name)) });
      await reload();
    } catch (failure) {
      setError(errorText(failure, t.common.genericError));
    } finally {
      setBusyId(null);
    }
  }

  async function remove(item: FridgeItem) {
    setBusyId(item.id);
    try {
      await fridgeApi.remove(item.id);
      await reload();
    } catch (failure) {
      setError(errorText(failure, t.common.genericError));
    } finally {
      setBusyId(null);
    }
  }

  async function changeDate(item: FridgeItem, value: string) {
    setBusyId(item.id);
    try {
      await fridgeApi.setExpiry(item.id, value || null);
      await reload();
    } catch (failure) {
      setError(errorText(failure, t.common.genericError));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <AppShell title={f.title} subtitle={f.subtitle}>
      <HouseholdChip />
      {error && (
        <p role="alert" className="alert-error">
          {error}
        </p>
      )}

      {items === null ? (
        <PageSkeleton />
      ) : (
        <>
          <div className="grid items-start gap-4 lg:grid-cols-12">
            <AddItemCard className="lg:col-span-8" onAdded={reload} />
            <WasteScoreCard stats={stats} className="lg:col-span-4" />
          </div>

          <section className="card" aria-labelledby="fridge-list-title">
            <div className="flex flex-wrap items-end justify-between gap-2 border-b border-line px-6 pb-3 pt-5">
              <div>
                <p className="eyebrow">{f.listLabel}</p>
                <h2 id="fridge-list-title" className="mt-1 font-serif text-xl font-normal">
                  {f.listTitle}
                </h2>
              </div>
              <p className="font-mono text-xs text-ink-600">{f.itemCount.replace("{count}", String(items.length))}</p>
            </div>

            {items.length === 0 ? (
              <p className="px-6 py-8 text-sm text-ink-600">{f.empty}</p>
            ) : (
              GROUPS.map((status) => {
                const group = items.filter((item) => item.status === status);
                if (group.length === 0) return null;
                return (
                  <div key={status}>
                    <p className="eyebrow border-b border-line bg-ink-50 px-6 py-2">
                      {f.groups[status]} · {group.length}
                    </p>
                    <ul className="divide-y divide-line">
                      {group.map((item) => (
                        <ItemRow
                          key={item.id}
                          item={item}
                          busy={busyId === item.id}
                          onUsed={() => finish(item, "USED")}
                          onWasted={() => finish(item, "WASTED")}
                          onRemove={() => remove(item)}
                          onDate={(value) => changeDate(item, value)}
                        />
                      ))}
                    </ul>
                  </div>
                );
              })
            )}
          </section>

          <UseFirstRecipes disabled={items.length === 0} hasUrgent={items.some((item) => item.daysLeft !== null && item.daysLeft <= 2)} />

          <PantryScanner onAdded={reload} />
        </>
      )}
    </AppShell>
  );
}

function AddItemCard({ className = "", onAdded }: { className?: string; onAdded: () => Promise<void> }) {
  const { t } = useI18n();
  const f = t.fridgePage;
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [dateTouched, setDateTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const suggestion = suggestShelfDays(name);

  // Until the user picks a date, the typical shelf life of the typed food fills it in.
  useEffect(() => {
    if (!dateTouched) setDate(suggestion === null ? "" : addDays(suggestion));
  }, [suggestion, dateTouched]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await fridgeApi.add(name.trim(), date || undefined);
      setName("");
      setDate("");
      setDateTouched(false);
      await onAdded();
    } catch (failure) {
      setError(errorText(failure, t.common.genericError));
    } finally {
      setSaving(false);
    }
  }

  const quick = [
    { label: f.quickToday, days: 0 },
    { label: f.quick3, days: 3 },
    { label: f.quickWeek, days: 7 },
  ];

  return (
    <section className={`card p-6 ${className}`}>
      <p className="eyebrow">{f.addLabel}</p>
      <h2 className="mt-1 font-serif text-xl font-normal">{f.addTitle}</h2>
      <form onSubmit={submit} className="mt-4 grid gap-4 sm:grid-cols-[1fr_auto]">
        <div>
          <label htmlFor="fridge-name" className="label">
            {f.nameLabel}
          </label>
          <input
            id="fridge-name"
            className="input"
            value={name}
            maxLength={100}
            placeholder={f.namePlaceholder}
            onChange={(event) => setName(event.target.value)}
            data-search
          />
        </div>
        <div>
          <label htmlFor="fridge-date" className="label">
            {f.dateLabel}
          </label>
          <input
            id="fridge-date"
            type="date"
            className="input sm:w-48"
            value={date}
            onChange={(event) => {
              setDate(event.target.value);
              setDateTouched(true);
            }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
          {quick.map((option) => (
            <button
              key={option.days}
              type="button"
              className="btn-secondary btn-sm"
              aria-pressed={date === addDays(option.days)}
              onClick={() => {
                setDate(addDays(option.days));
                setDateTouched(true);
              }}
            >
              {option.label}
            </button>
          ))}
          {suggestion !== null && !dateTouched && name.trim() && (
            <span className="text-xs text-ink-600">{f.suggested.replace("{days}", String(suggestion))}</span>
          )}
          <button type="submit" className="btn-primary ml-auto" disabled={!name.trim() || saving}>
            {saving ? t.common.loading : f.add}
          </button>
        </div>
      </form>
      {error && (
        <p role="alert" className="alert-error mt-3">
          {error}
        </p>
      )}
      <p className="hint">{f.dateHint}</p>
    </section>
  );
}

function WasteScoreCard({ stats, className = "" }: { stats: FridgeStats | null; className?: string }) {
  const { t } = useI18n();
  const f = t.fridgePage;
  const total = stats ? stats.used + stats.wasted : 0;
  return (
    <section className={`card p-6 ${className}`}>
      <p className="eyebrow">{f.scoreLabel}</p>
      <h2 className="mt-1 font-serif text-xl font-normal">{f.scoreTitle}</h2>
      {stats && stats.usedPercent !== null ? (
        <>
          <p className="mt-3 flex items-baseline gap-2">
            <span className="num text-5xl">
              <AnimatedNumber value={stats.usedPercent} />%
            </span>
            <span className="text-sm text-ink-600">{f.scoreEaten}</span>
          </p>
          <div className="mt-3 flex h-3 overflow-hidden rounded-sm" aria-hidden="true">
            <div className="h-full origin-left animate-grow bg-fiber" style={{ width: `${(stats.used / total) * 100}%` }} />
            <div className="h-full bg-red-700/70" style={{ width: `${(stats.wasted / total) * 100}%` }} />
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
            <div>
              <dt className="text-xs text-ink-500">{f.used}</dt>
              <dd className="num text-xl">{stats.used}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-500">{f.wasted}</dt>
              <dd className="num text-xl">{stats.wasted}</dd>
            </div>
          </dl>
        </>
      ) : (
        <p className="mt-3 text-sm text-ink-600">{f.scoreEmpty}</p>
      )}
      {stats && (stats.useSoon > 0 || stats.expired > 0) && (
        <p className="mt-4 border-t border-line pt-3 text-sm text-brand-800">
          {f.attention.replace("{soon}", String(stats.useSoon)).replace("{expired}", String(stats.expired))}
        </p>
      )}
    </section>
  );
}

function ItemRow({
  item,
  busy,
  onUsed,
  onWasted,
  onRemove,
  onDate,
}: {
  item: FridgeItem;
  busy: boolean;
  onUsed: () => void;
  onWasted: () => void;
  onRemove: () => void;
  onDate: (value: string) => void;
}) {
  const { t } = useI18n();
  const f = t.fridgePage;
  const when =
    item.daysLeft === null
      ? f.noDate
      : item.daysLeft < 0
        ? f.expiredAgo.replace("{days}", String(-item.daysLeft))
        : item.daysLeft === 0
          ? f.expiresToday
          : item.daysLeft === 1
            ? f.expiresTomorrow
            : f.expiresIn.replace("{days}", String(item.daysLeft));
  const dateId = `date-${item.id}`;

  return (
    <SwipeRow
      disabled={busy}
      right={{ label: f.swipeUsed, tone: "bg-fiber", run: onUsed }}
      left={{ label: f.swipeWasted, tone: "bg-protein", run: onWasted }}
      contentClassName="group flex flex-wrap items-center gap-x-4 gap-y-2 px-6 py-3 transition-colors hover:bg-ink-50"
    >
      <span className={`absolute inset-y-0 left-0 w-1 ${STATUS_BAR[item.status]}`} aria-hidden="true" />
      <div className="min-w-0 flex-1 basis-48">
        <p className="font-medium">{capitalize(item.name)}</p>
        <p className="text-xs text-ink-600">
          <span className={`chip mr-2 ${STATUS_TONE[item.status]}`}>{f.groups[item.status]}</span>
          {when}
        </p>
      </div>
      <label htmlFor={dateId} className="sr-only">
        {f.dateLabel}: {item.name}
      </label>
      <input
        id={dateId}
        type="date"
        className="input w-40 md:min-h-9"
        value={item.expiresOn ?? ""}
        disabled={busy}
        onChange={(event) => onDate(event.target.value)}
      />
      <div className="flex items-center gap-1">
        <button type="button" className="btn-secondary btn-sm" disabled={busy} onClick={onUsed}>
          <CheckIcon className="h-4 w-4 text-fiber" />
          {f.markUsed}
        </button>
        <button type="button" className="btn-ghost btn-sm" disabled={busy} onClick={onWasted}>
          <TrashIcon className="h-4 w-4" />
          {f.markWasted}
        </button>
        <button type="button" className="icon-btn h-9 w-9 max-md:h-11 max-md:w-11" disabled={busy} onClick={onRemove} aria-label={`${f.removeNoCount}: ${item.name}`} title={f.removeNoCount}>
          <CloseIcon className="h-4 w-4" />
        </button>
      </div>
    </SwipeRow>
  );
}

function UseFirstRecipes({ disabled, hasUrgent }: { disabled: boolean; hasUrgent: boolean }) {
  const { t } = useI18n();
  const f = t.fridgePage;
  const old = t.fridge;
  const [result, setResult] = useState<FridgeRecommendation | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function find() {
    setBusy(true);
    setError(null);
    try {
      setResult(await recommendationApi.fromFridge());
    } catch (failure) {
      setResult(null);
      setError(errorText(failure, t.common.genericError));
    } finally {
      setBusy(false);
    }
  }

  const none = result !== null && result.ownRecipes.length === 0 && result.onlineRecipes.length === 0;

  return (
    <section className="card p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow">{f.recipesLabel}</p>
          <h2 className="mt-1 font-serif text-xl font-normal">{f.recipesTitle}</h2>
          <p className="mt-1 text-sm text-ink-600">{hasUrgent ? f.recipesTextUrgent : f.recipesText}</p>
        </div>
        <button type="button" className="btn-primary" onClick={find} disabled={disabled || busy}>
          {busy ? t.common.loading : f.findRecipes}
        </button>
      </div>

      {error && (
        <p role="alert" className="alert-error mt-4">
          {error}
        </p>
      )}
      {none && <p className="mt-4 text-sm text-ink-600">{old.none}</p>}

      {result && result.ownRecipes.length > 0 && (
        <ul className="mt-5 grid gap-3 md:grid-cols-2">
          {result.ownRecipes.map((match) => (
            <li key={match.recipe.id}>
              <Link
                to={`/recipes/${match.recipe.id}`}
                className="flex h-full flex-col rounded border border-ink-900/20 bg-white p-4 transition-colors hover:border-ink-900"
              >
                <span className="font-serif text-lg">{match.recipe.name}</span>
                <span className="mt-1 font-mono text-xs text-ink-600">
                  {old.matchedOwn.replace("{matched}", String(match.matchedIngredients)).replace("{total}", String(match.totalIngredients))}
                  {" · "}
                  {match.recipe.perServing.calories} kcal
                </span>
                {match.useSoon.length > 0 && (
                  <span className="mt-2 flex flex-wrap gap-1">
                    {match.useSoon.map((name) => (
                      <span key={name} className="chip-brand">
                        {f.usesSoon.replace("{name}", name)}
                      </span>
                    ))}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}

      {result && result.onlineRecipes.length > 0 && (
        <div className="mt-5">
          <p className="eyebrow">{old.onlineTitle}</p>
          <ul className="mt-2 divide-y divide-line text-sm">
            {result.onlineRecipes.map((match) => (
              <li key={match.recipe.id} className="flex items-center justify-between gap-3 py-2">
                <Link to={`/recipes/online/${match.recipe.id}`} className="link">
                  {match.recipe.name}
                </Link>
                <span className="whitespace-nowrap font-mono text-xs text-ink-600">
                  {old.matchedOnline.replace("{matched}", String(match.matchedItems))}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
