import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import { useI18n } from "../i18n/useI18n";
import { useMyAvatar } from "../lib/avatarStore";
import type { DayReview } from "../lib/dayReview";
import type { NutrientTotals } from "../types/food";
import type { TargetsResponse } from "../types/nutrition";
import { Avatar } from "./Avatar";

/** The end-of-day message: the avatar's reaction, what went well and what to try next. */
export function DayReviewDialog({
  review,
  totals,
  targets,
  onClose,
}: {
  review: DayReview;
  totals: NutrientTotals;
  targets: TargetsResponse;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const b = t.buddy;
  const { user } = useAuth();
  const { config } = useMyAvatar();
  const closeRef = useRef<HTMLButtonElement>(null);
  const verdict = review.verdict ?? "good";
  const fill = (text: string) =>
    text
      .replace("{name}", user?.firstName ?? "")
      .replace("{percent}", String(review.percent))
      .replace("{protein}", String(Math.round(totals.proteinGrams)))
      .replace("{proteinTarget}", String(targets.proteinGrams))
      .replace("{fiber}", String(Math.round(totals.fiberGrams)))
      .replace("{fiberTarget}", String(targets.fiberGrams));

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      // Keep focus inside the dialog.
      if (event.key === "Tab") {
        const focusable = document.querySelectorAll<HTMLElement>("[data-day-review] a, [data-day-review] button");
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink-900/40 p-4 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="day-review-title"
        data-day-review
        onClick={(event) => event.stopPropagation()}
        className="card w-full max-w-md animate-toast-in p-6"
      >
        <div className="flex items-center gap-4">
          <Avatar config={config} mood={review.mood} size={88} className="animate-hop" />
          <div>
            <p className="eyebrow">{b.reviewEyebrow}</p>
            <h2 id="day-review-title" className="mt-1 font-serif text-2xl font-normal leading-tight">
              {fill(b.headline[verdict])}
            </h2>
          </div>
        </div>
        <p className="mt-4 text-sm text-ink-700">{fill(b.body[verdict])}</p>

        {review.wins.length > 0 && (
          <ul className="mt-4 space-y-1.5 text-sm" aria-label={b.winsLabel}>
            {review.wins.map((win) => (
              <li key={win} className="flex gap-2">
                <span className="font-semibold text-fiber" aria-hidden="true">✓</span>
                {fill(b.wins[win])}
              </li>
            ))}
          </ul>
        )}
        {review.tips.length > 0 && (
          <ul className="mt-3 space-y-1.5 text-sm" aria-label={b.tipsLabel}>
            {review.tips.map((tip) => (
              <li key={tip} className="flex gap-2">
                <span className="font-semibold text-brand-700" aria-hidden="true">→</span>
                {fill(b.tips[tip])}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <Link to="/today" className="btn-secondary" onClick={onClose}>
            {b.seeToday}
          </Link>
          <button ref={closeRef} type="button" className="btn-primary" onClick={onClose}>
            {b.close}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
