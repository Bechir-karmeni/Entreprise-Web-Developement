import { useEffect, useState } from "react";
import { AppShell } from "../components/AppShell";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import { saveTheme, useTheme, type Theme } from "../lib/themeStore";
import { HouseholdSection } from "../components/HouseholdSection";
import { useToast } from "../components/Toaster";
import { ApiError } from "../api/http";
import { preferencesApi } from "../api/preferencesApi";
import { reportApi, type WeeklyReport } from "../api/reportApi";
import { useAuth } from "../auth/useAuth";
import { useI18n } from "../i18n/useI18n";
import { setMyAllergens, useMyAllergens } from "../lib/allergyStore";
import { ALLERGEN_OPTIONS } from "../lib/foodLog";

/** Settings (Form pattern): language, allergies for warnings, the weekly email report and the household. */
export default function SettingsPage() {
  const { t } = useI18n();
  const s = t.settings;
  const toast = useToast();
  const { user } = useAuth();
  const allergens = useMyAllergens();
  const [weekly, setWeekly] = useState<boolean | null>(null);
  const [report, setReport] = useState<WeeklyReport | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    preferencesApi
      .get()
      .then((preferences) => setWeekly(preferences.weeklyReport))
      .catch(() => setWeekly(false));
    reportApi
      .preview()
      .then(setReport)
      .catch(() => setReport(null));
  }, []);

  async function toggleAllergen(key: string) {
    const next = allergens.includes(key) ? allergens.filter((value) => value !== key) : [...allergens, key];
    setMyAllergens(next);
    try {
      await preferencesApi.update({ allergens: next });
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : t.common.genericError);
    }
  }

  async function setWeeklyReport(on: boolean) {
    setWeekly(on);
    try {
      await preferencesApi.update({ weeklyReport: on });
      toast({ message: on ? s.weeklyOn : s.weeklyOff });
    } catch (failure) {
      setWeekly(!on);
      setError(failure instanceof ApiError ? failure.message : t.common.genericError);
    }
  }

  async function sendNow() {
    setSending(true);
    setError(null);
    try {
      await reportApi.send();
      toast({ message: s.sent.replace("{email}", user?.email ?? "") });
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : t.common.genericError);
    } finally {
      setSending(false);
    }
  }

  return (
    <AppShell title={s.title} subtitle={s.subtitle}>
      {error && (
        <p role="alert" className="alert-error">
          {error}
        </p>
      )}

      <section className="card p-6">
        <p className="eyebrow">{s.languageLabel}</p>
        <h2 className="mt-1 font-serif text-xl font-normal">{s.languageTitle}</h2>
        <div className="mt-4">
          <LanguageSwitcher />
        </div>
      </section>

      <ThemeSection />

      <section className="card p-6">
        <p className="eyebrow">{s.allergiesLabel}</p>
        <h2 className="mt-1 font-serif text-xl font-normal">{s.allergiesTitle}</h2>
        <p className="mt-1 max-w-2xl text-sm text-ink-600">{s.allergiesText}</p>
        <fieldset className="mt-4">
          <legend className="sr-only">{s.allergiesTitle}</legend>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {ALLERGEN_OPTIONS.map((key) => {
              const on = allergens.includes(key);
              return (
                <label
                  key={key}
                  className={`flex min-h-11 cursor-pointer items-center gap-3 rounded border px-3 text-sm transition-colors ${
                    on ? "border-red-700/60 bg-white text-red-900" : "border-ink-900/20 hover:border-ink-900/50"
                  }`}
                >
                  <input type="checkbox" checked={on} onChange={() => toggleAllergen(key)} className="h-4 w-4 accent-red-700" />
                  {s.allergenNames[key as keyof typeof s.allergenNames] ?? key}
                </label>
              );
            })}
          </div>
        </fieldset>
        <p className="hint">{s.allergiesNote}</p>
      </section>

      <section className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <p className="eyebrow">{s.weeklyLabel}</p>
            <h2 className="mt-1 font-serif text-xl font-normal">{s.weeklyTitle}</h2>
            <p className="mt-1 text-sm text-ink-600">{s.weeklyText.replace("{email}", user?.email ?? "")}</p>
          </div>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium">
            <span>{weekly ? s.on : s.off}</span>
            <button
              type="button"
              role="switch"
              aria-checked={weekly === true}
              aria-label={s.weeklyTitle}
              disabled={weekly === null}
              onClick={() => setWeeklyReport(!weekly)}
              className={`relative h-7 w-12 rounded-full border-2 border-ink-900 transition-colors ${weekly ? "bg-ink-900" : "bg-white"}`}
            >
              <span className={`absolute top-0.5 h-5 w-5 rounded-full transition-all ${weekly ? "left-[1.35rem] bg-white" : "left-0.5 bg-ink-900"}`} />
            </button>
          </label>
        </div>

        {report && (
          <div className="mt-5 border-t-2 border-ink-900 pt-4">
            <p className="eyebrow">{s.previewLabel}</p>
            <dl className="mt-3 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
              {[
                [s.rows.logged, `${report.daysLogged} / 7`],
                [s.rows.average, `${report.averageCalories.toLocaleString()} kcal`],
                [s.rows.water, String(report.waterDays)],
                [s.rows.xp, `+${report.xpEarned}`],
                [s.rows.protein, String(report.proteinDays)],
                [s.rows.fiveADay, String(report.fiveADayDays)],
                [s.rows.onTarget, String(report.daysOnTarget)],
                [s.rows.fridge, `${report.fridgeUsed} / ${report.fridgeWasted}`],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs text-ink-500">{label}</dt>
                  <dd className="num text-xl">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="alert-warning mt-4">
              <strong>{s.tip}</strong> {report.tip}
            </p>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button type="button" className="btn-secondary" onClick={sendNow} disabled={sending}>
            {sending ? t.common.loading : s.sendNow}
          </button>
          <span className="text-xs text-ink-500">{s.schedule}</span>
        </div>
      </section>

      <HouseholdSection />
    </AppShell>
  );
}

/** Light, dark, or follow the device. The change shows at once and is saved on the account. */
function ThemeSection() {
  const { t } = useI18n();
  const theme = useTheme();
  const toast = useToast();
  const options: Theme[] = ["light", "dark", "system"];
  return (
    <section className="card p-6">
      <p className="eyebrow">{t.theme.label}</p>
      <h2 className="mt-1 font-serif text-xl font-normal">{t.theme.title}</h2>
      <div className="mt-4 flex flex-wrap gap-2" role="radiogroup" aria-label={t.theme.title}>
        {options.map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={theme === option}
            onClick={() => saveTheme(option).catch(() => toast({ message: t.common.genericError }))}
            className={`min-h-11 rounded-sm border px-4 text-sm ${
              theme === option ? "border-ink-900 bg-ink-900 text-white" : "border-line-strong hover:bg-ink-100"
            }`}
          >
            {t.theme.options[option]}
          </button>
        ))}
      </div>
    </section>
  );
}
