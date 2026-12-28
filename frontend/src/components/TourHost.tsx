import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { preferencesApi } from "../api/preferencesApi";
import { useAuth } from "../auth/useAuth";
import { useI18n } from "../i18n/useI18n";
import { useMyAvatar } from "../lib/avatarStore";
import { Avatar } from "./Avatar";

const STEPS = ["buddy", "log", "water", "palette"] as const;
type Step = (typeof STEPS)[number];

/** Per login: null = not loaded, true = done or skipped. */
let doneFor: { user: string; done: boolean } | null = null;

/** The visible element for a tour step (the log button exists twice: header and phone tab bar). */
function target(step: Step): HTMLElement | null {
  const all = Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${step}"]`));
  return all.find((element) => element.getClientRects().length > 0 && element.offsetWidth > 0) ?? null;
}

/**
 * First-visit tour on the dashboard: the avatar points at four things, one at a time, with the rest of the
 * page dimmed. Skip or Done saves that it was seen, so it never comes back for this account.
 */
export function TourHost({ ready }: { ready: boolean }) {
  const { t } = useI18n();
  const tour = t.tour;
  const { user } = useAuth();
  const { config, custom } = useMyAvatar();
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!user || !ready || !custom) return;
    if (doneFor?.user === user.id) {
      if (!doneFor.done) setOpen(true);
      return;
    }
    preferencesApi
      .get()
      .then((preferences) => {
        doneFor = { user: user.id, done: preferences.tourDone === true };
        if (!doneFor.done) setOpen(true);
      })
      .catch(() => undefined);
  }, [user, ready, custom]);

  // Steps whose element is not on screen (for example on a phone) are left out.
  const steps = open ? STEPS.filter((step) => target(step) !== null) : [];
  const step = steps[Math.min(index, steps.length - 1)];

  const measure = useCallback(() => {
    const element = step ? target(step) : null;
    setRect(element ? element.getBoundingClientRect() : null);
  }, [step]);

  useLayoutEffect(() => {
    if (!open || !step) return;
    target(step)?.scrollIntoView({ block: "center", behavior: "smooth" });
    const timer = window.setTimeout(measure, 350);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    nextRef.current?.focus();
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [open, step, measure]);

  const finish = useCallback(() => {
    setOpen(false);
    if (user) doneFor = { user: user.id, done: true };
    preferencesApi.update({ tourDone: true }).catch(() => undefined);
  }, [user]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") finish();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, finish]);

  if (!open || !step || steps.length === 0) return null;
  const last = index >= steps.length - 1;
  const pad = 8;
  const below = rect ? rect.bottom + 220 < window.innerHeight : true;
  const cardTop = rect ? (below ? rect.bottom + pad + 12 : Math.max(12, rect.top - pad - 12 - 200)) : window.innerHeight / 2 - 100;
  const cardLeft = rect ? Math.min(Math.max(12, rect.left), window.innerWidth - 340) : window.innerWidth / 2 - 160;

  return createPortal(
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      {/* The highlight: a clear box around the element, with everything else dimmed by its huge shadow. */}
      {rect && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed rounded-card ring-2 ring-brand-500 transition-all duration-300"
          style={{
            top: rect.top - pad,
            left: rect.left - pad,
            width: rect.width + pad * 2,
            height: rect.height + pad * 2,
            boxShadow: "0 0 0 9999px rgb(0 0 0 / 0.55)",
          }}
        />
      )}
      <div
        className="card fixed w-[min(20rem,calc(100vw-1.5rem))] animate-slide-in p-4 shadow-xl"
        style={{ top: cardTop, left: cardLeft }}
      >
        <div className="flex items-start gap-3">
          <Avatar config={config} mood="happy" size={48} className="shrink-0 animate-hop" key={step} />
          <div className="min-w-0">
            <p className="eyebrow">{tour.progress.replace("{step}", String(index + 1)).replace("{total}", String(steps.length))}</p>
            <h2 id="tour-title" className="mt-1 font-serif text-lg leading-snug">{tour.steps[step].title}</h2>
            <p className="mt-1 text-sm text-ink-700">{tour.steps[step].text}</p>
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between gap-2">
          <button type="button" className="btn-ghost btn-sm" onClick={finish}>
            {tour.skip}
          </button>
          <div className="flex gap-2">
            {index > 0 && (
              <button type="button" className="btn-secondary btn-sm" onClick={() => setIndex((value) => value - 1)}>
                {tour.back}
              </button>
            )}
            <button ref={nextRef} type="button" className="btn-primary btn-sm" onClick={() => (last ? finish() : setIndex((value) => value + 1))}>
              {last ? tour.done : tour.next}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
