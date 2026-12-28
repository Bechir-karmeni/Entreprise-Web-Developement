import { useEffect, useState } from "react";
import { PageSkeleton } from "../components/PageSkeleton";
import { Link, useNavigate } from "react-router-dom";
import { avatarSetupSkipped, useMyAvatar } from "../lib/avatarStore";
import { Avatar } from "../components/Avatar";
import { CalorieFigure } from "../components/CalorieFigure";
import { useLogMeal } from "../components/logMealContext";
import { ChatIcon, PlusIcon, SendIcon } from "../components/icons";
import { MacroPlate } from "../components/MacroPlate";
import { AnimatedNumber } from "../components/AnimatedNumber";
import { useAssistant } from "../components/assistantContext";
import { AppShell } from "../components/AppShell";
import { ApiError } from "../api/http";
import { foodApi, type DailyTotal } from "../api/foodApi";
import { nutritionApi } from "../api/nutritionApi";
import { profileApi } from "../api/profileApi";
import { ProfileForm } from "../components/ProfileForm";
import { WaterCard } from "../components/WaterCard";
import { UseSoonCard } from "../components/UseSoonCard";
import { LevelCard } from "../components/LevelCard";
import { DayBuddyCard } from "../components/DayBuddyCard";
import { TourHost } from "../components/TourHost";
import { useAuth } from "../auth/useAuth";
import { useFoodLogChanged } from "../lib/foodEvents";
import { useI18n } from "../i18n/useI18n";
import { MEAL_ORDER, localDateIso } from "../lib/foodLog";
import { MEAL_SHARE, bmi, bmiCategory, weeklyPaceKg, type BmiCategory } from "../lib/profile";
import type { DayLog, FoodLogEntry, NutrientTotals } from "../types/food";
import type { TargetsResponse } from "../types/nutrition";
import type { ProfileResponse } from "../types/profile";

type State =
  | { status: "loading" }
  | { status: "noProfile" }
  | { status: "error"; message?: string }
  | { status: "ready"; targets: TargetsResponse; day: DayLog | null; week: DailyTotal[]; profile: ProfileResponse | null };

const BMI_TONE: Record<BmiCategory, string> = {
  under: "bg-accent-50 text-accent-700",
  normal: "bg-ink-100 text-brand-800",
  over: "bg-accent-50 text-accent-700",
  obese: "bg-red-50 text-red-700",
};

export default function DashboardPage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [state, setState] = useState<State>({ status: "loading" });
  const [hour] = useState(() => new Date().getHours());
  const [today] = useState(() => new Date());
  const [reloadKey, setReloadKey] = useState(0);
  const [editing, setEditing] = useState(false);
  const navigate = useNavigate();
  const avatar = useMyAvatar();
  // New users build their avatar first (step 1), then set up their program (step 2).
  const needsAvatarFirst = state.status === "noProfile" && avatar.loaded && !avatar.custom && !avatarSetupSkipped();
  useEffect(() => {
    if (needsAvatarFirst) navigate("/avatar?welcome=1", { replace: true });
  }, [needsAvatarFirst, navigate]);
  useFoodLogChanged(() => setReloadKey((current) => current + 1));

  useEffect(() => {
    let cancelled = false;
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - 6);
    Promise.allSettled([
      nutritionApi.getTargets(),
      foodApi.getDay(localDateIso(now)),
      profileApi.get(),
      foodApi.range(localDateIso(weekStart), localDateIso(now)),
    ]).then(
      ([targetsResult, dayResult, profileResult, weekResult]) => {
        if (cancelled) return;
        if (targetsResult.status === "rejected") {
          const error = targetsResult.reason;
          if (error instanceof ApiError && error.status === 404) {
            setState({ status: "noProfile" });
          } else {
            setState({ status: "error", message: error instanceof ApiError ? error.message : undefined });
          }
          return;
        }
        setState({
          status: "ready",
          targets: targetsResult.value,
          day: dayResult.status === "fulfilled" ? dayResult.value : null,
          week: weekResult.status === "fulfilled" ? weekResult.value : [],
          profile: profileResult.status === "fulfilled" ? profileResult.value : null,
        });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const greeting = hour < 12 ? t.dashboard.greetingMorning : hour < 18 ? t.dashboard.greetingAfternoon : t.dashboard.greetingEvening;
  const name = user?.firstName ?? "";
  const consumed = state.status === "ready" ? (state.day?.totals.calories ?? 0) : 0;
  const topStat =
    state.status === "ready" ? `${consumed.toLocaleString()} / ${state.targets.calories.toLocaleString()} kcal` : undefined;

  return (
    <AppShell
      title={greeting.replace("{name}", name)}
      subtitle={
        state.status === "ready"
          ? t.dashboard.subtitle.replace("{percent}", String(Math.round((consumed / state.targets.calories) * 100)))
          : undefined
      }
      topStat={topStat}
      actions={
        <Link to="/food-tracking" className="btn-secondary">
          {t.dashboard.logFood}
        </Link>
      }
    >
      {state.status === "loading" && <PageSkeleton />}

      {state.status === "error" && (
        <p role="alert" className="alert-error">
          {state.message ?? t.common.genericError}
        </p>
      )}

      {state.status === "noProfile" && !needsAvatarFirst && avatar.custom && <p className="eyebrow">{t.avatar.step2}</p>}
      {state.status === "noProfile" && !needsAvatarFirst && (
        <ProfileForm onSaved={() => setReloadKey((current) => current + 1)} />
      )}

      {state.status === "ready" && !editing && avatar.loaded && !avatar.custom && (
        <section className="card flex flex-wrap items-center gap-4 border-brand-700/40 p-5">
          <Avatar config={avatar.config} size={56} className="rounded-full opacity-70" />
          <div className="min-w-0 flex-1">
            <p className="font-serif text-lg">{t.avatar.promptTitle}</p>
            <p className="text-sm text-ink-600">{t.avatar.promptText}</p>
          </div>
          <Link to="/avatar?welcome=1" className="btn-primary">{t.avatar.promptButton}</Link>
        </section>
      )}

      {state.status === "ready" && !editing && (
        <DayBuddyCard
          totals={state.day?.totals ?? { calories: 0, proteinGrams: 0, carbsGrams: 0, fatGrams: 0, fiberGrams: 0 }}
          targets={state.targets}
          loggedMeals={(state.day?.entries ?? []).map((entry) => entry.mealType)}
        />
      )}

      {state.status === "ready" && state.profile && editing && (
        <ProfileForm
          initial={state.profile}
          onCancel={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            setReloadKey((current) => current + 1);
          }}
        />
      )}

      {state.status === "ready" && state.profile && !editing && (
        <WeightStrip profile={state.profile} targets={state.targets} onEdit={() => setEditing(true)} />
      )}

      {state.status === "ready" && (
        <ReadyView targets={state.targets} day={state.day} week={state.week} today={today} />
      )}

      <p className="text-xs text-ink-500">{t.common.estimateNote}</p>
      <TourHost ready={state.status === "ready" && !editing} />
    </AppShell>
  );
}

/** Weight management strip: BMI, expected pace, the edit button, and safety notes from the calorie targets. */
function WeightStrip({ profile, targets, onEdit }: { profile: ProfileResponse; targets: TargetsResponse; onEdit: () => void }) {
  const { t } = useI18n();
  const p = t.program;
  const value = bmi(profile.heightCm, profile.weightKg);
  const category = bmiCategory(value);
  const pace = weeklyPaceKg(targets.tdee, targets.calories);
  const paceText =
    pace < 0 ? p.paceLoss.replace("{kg}", String(Math.abs(pace))) : pace > 0 ? p.paceGain.replace("{kg}", String(pace)) : p.paceStable;
  const bmiLabel = { under: p.bmiUnder, normal: p.bmiNormal, over: p.bmiOver, obese: p.bmiObese }[category];
  const showLowBmiWarning = category === "under" && profile.goal === "LOSE_WEIGHT";

  return (
    <section className="card space-y-3 p-5">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
        <p className="eyebrow">{t.dashboard.weightManagement}</p>
        <span className="flex items-center gap-2">
          <span className="text-ink-500">{p.bmi}</span>
          <span className="font-bold">{value}</span>
          <span className={`rounded-sm px-2.5 py-0.5 text-xs font-medium ${BMI_TONE[category]}`}>{bmiLabel}</span>
        </span>
        <p className="text-ink-600">{paceText}</p>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onEdit}
            className="btn-secondary btn-sm"
          >
            {t.profileSetup.edit}
          </button>
          <Link
            to="/summary"
            className="btn-secondary"
          >
            {t.dashboard.summary}
          </Link>
          <Link
            to="/generate-plan"
            className="btn-primary"
          >
            {t.dashboard.generatePlan}
          </Link>
        </div>
      </div>
      {(targets.minimumCaloriesApplied || showLowBmiWarning) && (
        <div className="space-y-2 rounded-xl bg-accent-50 p-4 text-sm text-accent-700">
          {targets.minimumCaloriesApplied && <p>{p.warnMinimum}</p>}
          {showLowBmiWarning && <p>{p.warnLowBmi}</p>}
        </div>
      )}
    </section>
  );
}

function ReadyView({
  targets,
  day,
  week,
  today,
}: {
  targets: TargetsResponse;
  day: DayLog | null;
  week: DailyTotal[];
  today: Date;
}) {
  const { t } = useI18n();
  const totals = day?.totals ?? { calories: 0, proteinGrams: 0, carbsGrams: 0, fatGrams: 0, fiberGrams: 0 };
  const entries = day?.entries ?? [];
  const dateText = today.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });

  return (
    <>
      <p className="eyebrow -mt-2">{dateText}</p>

      <div className="grid items-start gap-4 lg:grid-cols-12">
        <TodayCard targets={targets} totals={totals} className="lg:col-span-8" />
        <div className="space-y-4 lg:col-span-4">
          <UseSoonCard />
          <WaterCard date={localDateIso(today)} goalLiters={targets.waterLiters} />
          <LevelCard />
        </div>
      </div>

      <MealsStrip entries={entries} targets={targets} />

      <div className="grid items-stretch gap-4 lg:grid-cols-12">
        <WeekStrip week={week} target={targets.calories} today={today} todayCalories={totals.calories} className="lg:col-span-7" />
        <AskCard className="lg:col-span-5" />
      </div>
    </>
  );
}

/** The day as one nutrition label: calories, where they came from, and each nutrient against its target. */
function TodayCard({ targets, totals, className = "" }: { targets: TargetsResponse; totals: NutrientTotals; className?: string }) {
  const { t } = useI18n();
  const activeBurn = Math.max(0, targets.tdee - targets.bmr);
  const onTrack = totals.calories <= targets.calories;
  const remaining = Math.max(0, targets.calories - totals.calories);
  const nutrients = [
    { key: "protein", label: t.dashboard.protein, value: totals.proteinGrams, goal: targets.proteinGrams, bar: "bg-protein" },
    { key: "carbs", label: t.dashboard.carbs, value: totals.carbsGrams, goal: targets.carbsGrams, bar: "bg-carbs" },
    { key: "fat", label: t.dashboard.fat, value: totals.fatGrams, goal: targets.fatGrams, bar: "bg-fat" },
    { key: "fiber", label: t.dashboard.fiber, value: totals.fiberGrams, goal: targets.fiberGrams, bar: "bg-fiber" },
  ];

  return (
    <section className={`card p-6 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow">{t.dashboard.energyBudget}</p>
          <h2 className="mt-1 font-serif text-xl font-normal">{t.dashboard.caloricStatus}</h2>
        </div>
        <span className={onTrack ? "chip-brand" : "chip border-red-700/40 text-red-800"}>
          {onTrack ? t.dashboard.targetOnTrack : t.dashboard.overTarget}
        </span>
      </div>

      <div className="mt-2 grid gap-8 md:grid-cols-2">
        <div>
          <CalorieFigure consumed={totals.calories} target={targets.calories} caption={`/ ${targets.calories.toLocaleString()} kcal`} />
          <dl className="mt-5 grid grid-cols-3 border-t border-line pt-4 text-sm">
            <div>
              <dt className="text-xs text-ink-500">{t.dashboard.remaining}</dt>
              <dd className="num mt-0.5 text-xl">
                <AnimatedNumber value={remaining} />
              </dd>
            </div>
            <div title={t.dashboard.activeBurnNote}>
              <dt className="text-xs text-ink-500">{t.dashboard.activeBurn}</dt>
              <dd className="num mt-0.5 text-xl">{activeBurn.toLocaleString()}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-500">{t.dashboard.baseBmr}</dt>
              <dd className="num mt-0.5 text-xl">{Math.round(targets.bmr).toLocaleString()}</dd>
            </div>
          </dl>
        </div>

        <div>
          <MacroPlate protein={totals.proteinGrams} carbs={totals.carbsGrams} fat={totals.fatGrams} />
          <ul className="mt-5 space-y-3.5">
            {nutrients.map((nutrient) => {
              const percent = nutrient.goal > 0 ? Math.round((nutrient.value / nutrient.goal) * 100) : 0;
              const left = Math.max(0, Math.round((nutrient.goal - nutrient.value) * 10) / 10);
              const tip = left > 0 ? t.dashboard.leftForGoal.replace("{amount}", `${left} g`) : t.dashboard.goalReached;
              return (
                <li key={nutrient.key}>
                  <Link
                    to="/analytics"
                    aria-label={`${nutrient.label}: ${nutrient.value} / ${nutrient.goal} g. ${tip}. ${t.dashboard.openDetails}`}
                    className="group relative block rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
                  >
                  <span className="tip">{tip} · {t.dashboard.openDetails}</span>
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="flex items-center gap-2">
                      <span className={`h-2 w-2 rounded-sm ${nutrient.bar}`} aria-hidden="true" />
                      {nutrient.label}
                    </span>
                    <span className="font-mono text-xs text-ink-600">
                      <span className="text-ink-900">
                        <AnimatedNumber value={nutrient.value} decimals={nutrient.value % 1 === 0 ? 0 : 1} />
                      </span>{" "}
                      / {nutrient.goal} g · {percent}%
                    </span>
                  </div>
                  <div className="meter mt-1.5 transition-[height] group-hover:h-2.5" aria-hidden="true">
                    <div className={`meter-fill ${nutrient.bar}`} style={{ width: `${Math.min(100, percent)}%` }} />
                  </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** The four meals side by side: calories against each meal's share of the target, what was eaten, and "+". */
function MealsStrip({ entries, targets }: { entries: FoodLogEntry[]; targets: TargetsResponse }) {
  const { t } = useI18n();
  const openLog = useLogMeal();
  const recorded = MEAL_ORDER.filter((mealType) => entries.some((entry) => entry.mealType === mealType)).length;

  return (
    <section className="card">
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-line px-6 pb-3 pt-5">
        <div>
          <p className="eyebrow">{t.dashboard.journalLabel}</p>
          <h2 className="mt-1 font-serif text-xl font-normal">{t.dashboard.mealsTitle}</h2>
        </div>
        <p className="font-mono text-xs text-ink-600">{t.dashboard.recordedCount.replace("{done}", String(recorded))}</p>
      </div>
      <ul className="grid divide-y divide-line sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
        {MEAL_ORDER.map((mealType, index) => {
          const items = entries.filter((entry) => entry.mealType === mealType);
          const kcal = items.reduce((sum, entry) => sum + entry.calories, 0);
          const target = Math.round(targets.calories * MEAL_SHARE[mealType]);
          const percent = target > 0 ? Math.round((kcal / target) * 100) : 0;
          const names = items.slice(0, 2).map((entry) => entry.foodName);
          const extra = items.length - names.length;
          return (
            <li key={mealType} className={`group flex flex-col p-5 transition-colors hover:bg-ink-50 ${index % 2 === 1 ? "sm:border-l sm:border-line lg:border-l-0" : ""} ${index >= 2 ? "sm:border-t sm:border-line lg:border-t-0" : ""}`}>
              <div className="flex items-center justify-between gap-2">
                <p className="eyebrow">{t.food.meals[mealType]}</p>
                <button
                  type="button"
                  onClick={() => openLog(mealType)}
                  className="icon-btn h-9 w-9 border border-ink-900/20 transition-colors group-hover:border-ink-900 max-md:h-11 max-md:w-11"
                  aria-label={`${t.common.logMeal}: ${t.food.meals[mealType]}`}
                  title={`${t.common.logMeal}: ${t.food.meals[mealType]}`}
                >
                  <PlusIcon className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-2 flex items-baseline gap-1.5">
                <AnimatedNumber value={kcal} className="num text-3xl" />
                <span className="text-xs text-ink-500">{t.dashboard.ofMealTarget.replace("{target}", target.toLocaleString())}</span>
              </p>
              <div className="meter mt-2" title={`${percent}%`} aria-hidden="true">
                <div className={`meter-fill ${kcal > target * 1.15 ? "bg-red-700" : "bg-brand-500"}`} style={{ width: `${Math.min(100, percent)}%` }} />
              </div>
              <p className="mt-3 min-h-[2.5rem] text-sm text-ink-700">
                {items.length === 0 ? (
                  <span className="text-ink-500">{t.food.emptyMeal}</span>
                ) : (
                  <>
                    {names.join(", ")}
                    {extra > 0 && <span className="text-ink-500"> {t.dashboard.moreItems.replace("{count}", String(extra))}</span>}
                  </>
                )}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Calories for the last seven days against the target. Each day shows its value on hover, focus or tap. */
function WeekStrip({
  week,
  target,
  today,
  todayCalories,
  className = "",
}: {
  week: DailyTotal[];
  target: number;
  today: Date;
  todayCalories: number;
  className?: string;
}) {
  const { t } = useI18n();
  const byDate = new Map(week.map((day) => [day.date, day.totals.calories]));
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (6 - index));
    const iso = localDateIso(date);
    const isToday = index === 6;
    return { iso, isToday, label: date.toLocaleDateString(undefined, { weekday: "short" }), kcal: isToday ? todayCalories : (byDate.get(iso) ?? 0) };
  });
  const logged = days.filter((day) => day.kcal > 0);
  const average = logged.length > 0 ? Math.round(logged.reduce((sum, day) => sum + day.kcal, 0) / logged.length) : 0;
  const withinTarget = logged.filter((day) => day.kcal >= target * 0.9 && day.kcal <= target * 1.1).length;
  const scale = Math.max(target * 1.25, ...days.map((day) => day.kcal), 1);

  return (
    <section className={`card flex flex-col p-6 ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow">{t.dashboard.weekLabel}</p>
          <h2 className="mt-1 font-serif text-xl font-normal">{t.dashboard.weekTitle}</h2>
        </div>
        <Link to="/progress" className="link text-sm">
          {t.dashboard.openProgress}
        </Link>
      </div>
      <div className="relative mt-6 flex h-36 items-end gap-2 border-b border-ink-900 sm:gap-3">
        <div className="pointer-events-none absolute inset-x-0 border-t border-dashed border-ink-900/40" style={{ bottom: `${(target / scale) * 100}%` }} aria-hidden="true">
          <span className="absolute -top-5 right-0 font-mono text-xs text-ink-500">{target.toLocaleString()}</span>
        </div>
        {days.map((day) => {
          const inRange = day.kcal >= target * 0.9 && day.kcal <= target * 1.1;
          const tone = day.kcal === 0 ? "bg-ink-200" : day.kcal > target * 1.1 ? "bg-red-700" : inRange ? "bg-fiber" : "bg-brand-500";
          return (
            <Link
              key={day.iso}
              to={`/today?date=${day.iso}`}
              aria-label={`${day.label}: ${day.kcal.toLocaleString()} kcal. ${t.dashboard.openDay}`}
              className="group relative flex h-full flex-1 cursor-pointer items-end rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
            >
              <span className="tip">
                {day.label} · {day.kcal.toLocaleString()} kcal · {t.dashboard.openDay}
              </span>
              <div
                className={`w-full origin-bottom animate-rise rounded-t-sm transition-[filter] group-hover:brightness-110 ${tone} ${day.isToday ? "outline outline-2 outline-offset-2 outline-ink-900" : ""}`}
                style={{ height: `${Math.max(3, (day.kcal / scale) * 100)}%` }}
              />
            </Link>
          );
        })}
      </div>
      <div className="mt-2 flex gap-2 sm:gap-3" aria-hidden="true">
        {days.map((day) => (
          <span key={day.iso} className={`flex-1 text-center font-mono text-xs ${day.isToday ? "text-ink-900" : "text-ink-500"}`}>
            {day.label}
          </span>
        ))}
      </div>
      <dl className="mt-auto grid grid-cols-2 gap-4 border-t border-line pt-4 text-sm">
        <div>
          <dt className="text-xs text-ink-500">{t.dashboard.weekAverage}</dt>
          <dd className="num text-xl">{logged.length > 0 ? `${average.toLocaleString()} kcal` : "–"}</dd>
        </div>
        <div>
          <dt className="text-xs text-ink-500">{t.dashboard.weekWithin}</dt>
          <dd className="num text-xl">
            {withinTarget} / {logged.length}
          </dd>
        </div>
      </dl>
    </section>
  );
}

/** Starts a conversation with the assistant from the dashboard. */
function AskCard({ className = "" }: { className?: string }) {
  const { t } = useI18n();
  const ask = useAssistant();
  const [question, setQuestion] = useState("");
  return (
    <section className={`card flex flex-col bg-ink-900 p-6 text-white ${className}`}>
      <div className="flex items-center gap-2">
        <ChatIcon className="h-5 w-5 text-brand-200" />
        <h2 className="font-serif text-xl font-normal">{t.assistant.cardTitle}</h2>
      </div>
      <p className="mt-1 text-sm text-white/75">{t.assistant.cardText}</p>
      <ul className="mt-4 space-y-2">
        {t.assistant.suggestions.slice(0, 3).map((suggestion) => (
          <li key={suggestion}>
            <button
              type="button"
              onClick={() => ask(suggestion)}
              className="w-full rounded border border-white/20 px-3 py-2 text-left text-sm text-white/90 transition-colors hover:border-white hover:bg-white/5"
            >
              {suggestion}
            </button>
          </li>
        ))}
      </ul>
      <form
        className="mt-auto flex gap-2 pt-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (question.trim()) {
            ask(question.trim());
            setQuestion("");
          }
        }}
      >
        <label htmlFor="ask-dashboard" className="sr-only">
          {t.assistant.inputLabel}
        </label>
        <input
          id="ask-dashboard"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder={t.assistant.placeholder}
          maxLength={1000}
          className="min-h-11 min-w-0 flex-1 rounded border border-white/25 bg-transparent px-3 text-sm text-white placeholder:text-white/50 focus:border-white focus:outline-none"
        />
        <button type="submit" className="btn h-11 w-11 bg-white px-0 text-ink-900 hover:bg-ink-100" aria-label={t.assistant.send} disabled={!question.trim()}>
          <SendIcon className="h-5 w-5" />
        </button>
      </form>
    </section>
  );
}
