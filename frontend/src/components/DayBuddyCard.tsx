import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import { useI18n } from "../i18n/useI18n";
import { useMyAvatar } from "../lib/avatarStore";
import { MAIN_MEALS, reviewDay } from "../lib/dayReview";
import type { MealType, NutrientTotals } from "../types/food";
import type { TargetsResponse } from "../types/nutrition";
import { Avatar } from "./Avatar";
import { DayReviewDialog } from "./DayReviewDialog";
import { useLogMeal } from "./logMealContext";

/**
 * The dashboard's buddy: the user's avatar reacts to how the day is going and says what to do next.
 * Tapping the avatar makes it hop and share a quick tip; the meal chips open the log window for that meal.
 */
export function DayBuddyCard({
  totals,
  targets,
  loggedMeals,
}: {
  totals: NutrientTotals;
  targets: TargetsResponse;
  loggedMeals: MealType[];
}) {
  const { t } = useI18n();
  const b = t.buddy;
  const { user } = useAuth();
  const { config, custom } = useMyAvatar();
  const openLog = useLogMeal();
  const [hops, setHops] = useState(0);
  const [tipIndex, setTipIndex] = useState<number | null>(null);
  const [showReview, setShowReview] = useState(false);
  const review = useMemo(() => reviewDay(totals, targets, loggedMeals, new Date().getHours()), [totals, targets, loggedMeals]);
  const logged = new Set(loggedMeals);
  const left = Math.max(0, targets.calories - totals.calories);

  const fill = (text: string) =>
    text
      .replace("{name}", user?.firstName ?? "")
      .replace("{percent}", String(review.percent))
      .replace("{kcal}", left.toLocaleString());

  const headline =
    tipIndex !== null ? b.tapTitle : review.verdict ? fill(b.headline[review.verdict]) : fill(b.nudgeTitle[review.nudge ?? "onTrack"]);
  const message =
    tipIndex !== null ? b.funTips[tipIndex % b.funTips.length] : review.verdict ? fill(b.body[review.verdict]) : fill(b.nudge[review.nudge ?? "onTrack"]);

  function tap() {
    setHops((count) => count + 1);
    setTipIndex((index) => (index === null ? 0 : index + 1));
  }

  return (
    <section data-tour="buddy" className="card flex flex-col gap-5 p-5 sm:flex-row sm:items-center" aria-label={b.cardLabel}>
      <div className="flex flex-col items-center gap-2">
        <button
          type="button"
          onClick={tap}
          className="rounded-full transition-transform hover:scale-105"
          aria-label={b.tapLabel}
          title={b.tapLabel}
        >
          <span className="relative block h-[124px] w-[124px]">
            <ProgressRing percent={review.percent} mood={review.mood} />
            {/* The key restarts the hop animation on every tap. */}
            <Avatar key={hops} config={config} mood={review.mood} size={104} className={`absolute left-[10px] top-[10px] ${hops > 0 ? "animate-hop" : ""}`} />
          </span>
        </button>
        <p className="text-center text-xs" aria-live="polite">
          <span className="font-medium">{b.moodNames[review.mood]}</span>
          <span className="block max-w-[10rem] text-ink-600">{b.moodReasons[review.reason].replace("{percent}", String(review.percent))}</span>
        </p>
        <Link to="/avatar" className="text-xs text-ink-600 underline underline-offset-4 hover:text-ink-900">
          {custom ? b.editAvatar : b.createAvatar}
        </Link>
      </div>

      <div className="min-w-0 flex-1">
        {/* Speech bubble pointing at the avatar. */}
        <div className="relative rounded-lg border border-line-strong bg-canvas p-4" aria-live="polite">
          <span
            className="absolute -left-2 top-8 hidden h-4 w-4 rotate-45 border-b border-l border-line-strong bg-canvas sm:block"
            aria-hidden="true"
          />
          <span
            className="absolute -top-2 left-1/2 h-4 w-4 -translate-x-1/2 rotate-45 border-l border-t border-line-strong bg-canvas sm:hidden"
            aria-hidden="true"
          />
          <p className="font-serif text-xl leading-snug">{headline}</p>
          <p className="mt-1 text-sm text-ink-700">{message}</p>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {MAIN_MEALS.map((meal) => (
            <button
              key={meal}
              type="button"
              onClick={() => openLog(meal)}
              aria-pressed={logged.has(meal)}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-sm border px-3 text-sm md:min-h-9 ${
                logged.has(meal) ? "border-fiber/50 bg-fiber-soft text-ink-900" : "border-dashed border-ink-400 text-ink-700 hover:border-ink-900"
              }`}
              title={logged.has(meal) ? b.loggedHint : b.logHint}
            >
              <span aria-hidden="true">{logged.has(meal) ? "✓" : "+"}</span>
              {t.today.meals[meal]}
            </button>
          ))}
          <span className="ml-auto font-mono text-xs text-ink-600">
            {b.progress.replace("{done}", String(MAIN_MEALS.filter((meal) => logged.has(meal)).length))}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {review.complete ? (
            <button type="button" className="btn-primary" onClick={() => setShowReview(true)}>
              {b.reviewButton}
            </button>
          ) : (
            review.nextMeal && (
              <button type="button" className="btn-primary" onClick={() => openLog(review.nextMeal!)}>
                {b.logMeal.replace("{meal}", t.today.meals[review.nextMeal])}
              </button>
            )
          )}
        </div>
      </div>

      {showReview && <DayReviewDialog review={review} totals={totals} targets={targets} onClose={() => setShowReview(false)} />}
    </section>
  );
}

const RING_TONE: Record<string, string> = {
  happy: "rgb(var(--c-fiber))",
  proud: "rgb(var(--c-fiber))",
  hungry: "rgb(var(--c-carbs))",
  concerned: "rgb(var(--c-protein))",
  sleepy: "rgb(var(--c-ink-400))",
  default: "rgb(var(--c-ink-900))",
};

/** Today's energy as a ring around the avatar; its colour follows the mood. Decorative: the numbers are in text. */
function ProgressRing({ percent, mood }: { percent: number; mood: string }) {
  const radius = 58;
  const length = 2 * Math.PI * radius;
  const filled = Math.min(100, Math.max(0, percent)) / 100;
  return (
    <svg viewBox="0 0 124 124" className="absolute inset-0 -rotate-90" aria-hidden="true">
      <circle cx="62" cy="62" r={radius} fill="none" className="stroke-line" strokeWidth="5" />
      <circle
        cx="62"
        cy="62"
        r={radius}
        fill="none"
        style={{ stroke: RING_TONE[mood] ?? RING_TONE.default }}
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray={`${length * filled} ${length}`}
        className="transition-[stroke-dasharray] duration-700"
      />
    </svg>
  );
}
