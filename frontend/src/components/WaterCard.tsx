import { useEffect, useState } from "react";
import { waterApi } from "../api/waterApi";
import { ApiError } from "../api/http";
import { notifyWaterAdded } from "../lib/reactions";
import { useI18n } from "../i18n/useI18n";
import { MAX_DAILY_ML, WATER_PRESETS_ML, canAddWater, waterPercent } from "../lib/water";
import type { WaterDay } from "../types/water";
import { WaterGlass } from "./WaterGlass";
import { AnimatedNumber } from "./AnimatedNumber";
import { useToast } from "./Toaster";

/** Logs water for one day (ISO date) and compares it with the daily goal in litres. */
export function WaterCard({ date, goalLiters }: { date: string; goalLiters: number }) {
  const { t } = useI18n();
  const toast = useToast();
  const [day, setDay] = useState<WaterDay | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const goalMl = Math.round(goalLiters * 1000);
  const total = day?.totalMl ?? 0;
  const percent = waterPercent(total, goalMl);
  const lastEntry = day?.entries[day.entries.length - 1];

  useEffect(() => {
    let active = true;
    setDay(null);
    setError(null);
    waterApi
      .get(date)
      .then((loaded) => {
        if (active) setDay(loaded);
      })
      .catch((failure: unknown) => {
        if (active) setError(failure instanceof ApiError ? failure.message : t.water.loadError);
      });
    return () => {
      active = false;
    };
  }, [date, t.water.loadError]);

  async function add(amountMl: number) {
    setBusy(true);
    setError(null);
    try {
      const updated = await waterApi.add({ date, amountMl });
      setDay(updated);
      notifyWaterAdded({ amountMl, totalMl: updated.entries.reduce((sum, entry) => sum + entry.amountMl, 0), goalMl: Math.round(goalLiters * 1000) });
      const added = updated.entries[updated.entries.length - 1];
      toast({
        message: t.toast.water.replace("{amount}", amountMl.toLocaleString()),
        actionLabel: added ? t.toast.undo : undefined,
        onAction: added
          ? async () => {
              await waterApi.remove(added.id);
              setDay(await waterApi.get(date));
            }
          : undefined,
      });
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : t.common.genericError);
    } finally {
      setBusy(false);
    }
  }

  async function undoLast() {
    if (!lastEntry) return;
    setBusy(true);
    setError(null);
    try {
      await waterApi.remove(lastEntry.id);
      setDay(await waterApi.get(date));
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : t.common.genericError);
    } finally {
      setBusy(false);
    }
  }

  const limitReached = total >= MAX_DAILY_ML;

  return (
    <section data-tour="water" className="card p-5">
      <div className="flex items-start gap-4">
        <WaterGlass
          percent={percent}
          onAdd={() => add(WATER_PRESETS_ML[0])}
          disabled={!day || busy || !canAddWater(total, WATER_PRESETS_ML[0])}
          label={t.shell.tapToAdd.replace("{amount}", String(WATER_PRESETS_ML[0]))}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h3 className="eyebrow">{t.water.title}</h3>
            <button type="button" onClick={undoLast} disabled={!lastEntry || busy} className="btn-ghost btn-sm -mr-2 -mt-2">
              {t.water.undo}
            </button>
          </div>
          <p className="num text-3xl font-normal">
            <AnimatedNumber value={total / 1000} decimals={1} />{" "}
            <span className="font-sans text-sm text-ink-500">L / {goalLiters.toFixed(1)} L</span>
          </p>
          <p className="text-xs text-ink-500">{percent >= 100 ? t.water.goalReached : t.water.ofGoal.replace("{percent}", String(percent))}</p>
          <div className="meter mt-3" aria-hidden="true">
            <div className="meter-fill bg-water" style={{ width: `${percent}%` }} />
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {WATER_PRESETS_ML.map((amountMl) => (
          <button
            key={amountMl}
            type="button"
            onClick={() => add(amountMl)}
            disabled={!day || busy || !canAddWater(total, amountMl)}
            className="btn-secondary btn-sm"
          >
            {t.water.add.replace("{amount}", amountMl.toLocaleString())}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="alert-error mt-3 text-xs">
          {error}
        </p>
      )}

      {!day && !error && <p className="mt-3 text-xs text-ink-500">{t.common.loading}</p>}

      {day && (
        <p className="mt-3 text-xs text-ink-500">
          {limitReached
            ? t.water.limitReached
            : day.entries.length > 0
              ? t.water.drinks.replace("{count}", String(day.entries.length))
              : t.water.nothingLogged}
        </p>
      )}
      <p className="mt-1 text-xs text-ink-500">{t.water.limitNote}</p>
    </section>
  );
}
