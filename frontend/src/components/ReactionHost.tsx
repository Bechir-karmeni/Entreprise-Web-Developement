import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { gamificationApi } from "../api/gamificationApi";
import { useAuth } from "../auth/useAuth";
import { useI18n } from "../i18n/useI18n";
import { useMyAvatar } from "../lib/avatarStore";
import { WATER_ADDED, foodReaction, waterReaction, type Reaction, type WaterAddedDetail } from "../lib/reactions";
import { useTodayMood } from "../lib/todayMoodStore";
import type { NutrientTotals } from "../types/food";
import { Avatar } from "./Avatar";
import { CloseIcon } from "./icons";

interface Shown extends Reaction {
  id: number;
  xp?: number;
  badges?: string[];
}

/** Last known XP and level for this login, so the next change can be shown as "+10 XP" or a level-up. */
let progressFor: { user: string; xp: number; level: number } | null = null;

/**
 * The avatar reacts to what the user just did: after food or water is logged it pops up for a few seconds
 * with a short message and the XP earned; reaching a new level opens a small celebration.
 */
export function ReactionHost() {
  const { t } = useI18n();
  const r = t.reactions;
  const { user } = useAuth();
  const { config } = useMyAvatar();
  const today = useTodayMood();
  const [shown, setShown] = useState<Shown | null>(null);
  const [levelUp, setLevelUp] = useState<{ number: number; name: string } | null>(null);
  const before = useRef<{ key: string; totals: NutrientTotals } | null>(null);
  const counter = useRef(0);

  // Learn the starting XP once per login, without showing anything.
  useEffect(() => {
    if (!user || progressFor?.user === user.id) return;
    gamificationApi
      .overview()
      .then((overview) => {
        progressFor = { user: user.id, xp: overview.level.xp, level: overview.level.number };
      })
      .catch(() => undefined);
  }, [user]);

  async function show(reaction: Reaction) {
    const id = ++counter.current;
    setShown({ ...reaction, id });
    if (!user) return;
    try {
      const overview = await gamificationApi.overview();
      const previous = progressFor?.user === user.id ? progressFor : null;
      progressFor = { user: user.id, xp: overview.level.xp, level: overview.level.number };
      const xp = previous ? overview.level.xp - previous.xp : 0;
      setShown((current) =>
        current && current.id === id ? { ...current, xp: xp > 0 ? xp : undefined, badges: overview.newlyEarned } : current,
      );
      if (previous && overview.level.number > previous.level) {
        setLevelUp({ number: overview.level.number, name: overview.level.name });
      }
    } catch {
      // The message still shows without XP.
    }
  }

  // Food: compare today's totals with the last ones seen.
  useEffect(() => {
    if (!today || !user) return;
    const key = `${user.id}|${today.targets.calories}`;
    const previous = before.current;
    before.current = { key, totals: today.totals };
    if (!previous || previous.key !== key) return;
    const reaction = foodReaction(previous.totals, today.totals, today.targets);
    if (reaction) void show(reaction);
    // Only a change in the totals matters here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [today?.totals.calories, today?.totals.proteinGrams, user?.id]);

  // Water.
  useEffect(() => {
    function onWater(event: Event) {
      void show(waterReaction((event as CustomEvent<WaterAddedDetail>).detail));
    }
    window.addEventListener(WATER_ADDED, onWater);
    return () => window.removeEventListener(WATER_ADDED, onWater);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // Hide after a few seconds; a new reaction restarts the timer.
  useEffect(() => {
    if (!shown) return;
    const timer = window.setTimeout(() => setShown(null), 5000);
    return () => window.clearTimeout(timer);
  }, [shown?.id, shown]);

  const fill = (text: string, values: Record<string, number>) =>
    Object.entries(values).reduce((result, [name, value]) => result.replace(`{${name}}`, value.toLocaleString()), text.replace("{name}", user?.firstName ?? ""));
  const badgeNames = t.gamification.badges as Record<string, { name: string }>;
  const levelNames = t.gamification.levels as Record<string, string>;

  return (
    <>
      {shown && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 top-20 z-40 flex w-[min(22rem,calc(100vw-2rem))] animate-slide-in items-start gap-3 rounded-card border border-line-strong bg-white p-3 shadow-xl"
        >
          <span className="relative shrink-0">
            <Avatar key={shown.id} config={config} mood={shown.cheer ? "happy" : "concerned"} size={52} className={shown.cheer ? "animate-hop" : ""} />
            {shown.xp !== undefined && (
              <span key={`xp-${shown.id}`} className="absolute -top-3 left-1/2 -translate-x-1/2 animate-float-up whitespace-nowrap rounded-sm bg-fiber px-1.5 font-mono text-xs font-medium text-white">
                +{shown.xp} XP
              </span>
            )}
          </span>
          <div className="min-w-0 flex-1 pt-0.5">
            <p className="text-sm font-medium">{fill(r.messages[shown.key], shown.values)}</p>
            {shown.xp !== undefined && <p className="text-xs text-ink-600">{r.xp.replace("{xp}", String(shown.xp))}</p>}
            {shown.badges && shown.badges.length > 0 && (
              <p className="text-xs text-ink-700">{r.badge.replace("{names}", shown.badges.map((key) => badgeNames[key]?.name ?? key).join(", "))}</p>
            )}
          </div>
          <button type="button" className="icon-btn -m-1 h-9 w-9" onClick={() => setShown(null)} aria-label={r.close}>
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
      )}
      {levelUp && (
        <LevelUpCelebration
          title={r.levelUpTitle}
          text={r.levelUpText.replace("{level}", String(levelUp.number)).replace("{name}", levelNames[levelUp.name] ?? levelUp.name)}
          button={r.levelUpButton}
          avatar={<Avatar config={config} mood="proud" size={120} className="animate-hop" />}
          onClose={() => setLevelUp(null)}
        />
      )}
    </>
  );
}

const BURST = Array.from({ length: 14 }, (_, index) => {
  const angle = (index / 14) * Math.PI * 2;
  return { x: Math.cos(angle) * 110, y: Math.sin(angle) * 90, color: ["bg-protein", "bg-carbs", "bg-fiber", "bg-water", "bg-brand-500"][index % 5] };
});

function LevelUpCelebration({ title, text, button, avatar, onClose }: { title: string; text: string; button: string; avatar: React.ReactNode; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" || event.key === "Tab") {
        if (event.key === "Escape") onClose();
        else event.preventDefault();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, [onClose]);
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="level-up-title" className="card relative w-full max-w-sm animate-slide-in p-6 text-center" onClick={(event) => event.stopPropagation()}>
        <div className="relative mx-auto flex h-32 w-32 items-center justify-center">
          {BURST.map((dot, index) => (
            <span
              key={index}
              aria-hidden="true"
              className={`absolute h-2.5 w-2.5 animate-burst rounded-sm ${dot.color}`}
              style={{ "--bx": `${dot.x}px`, "--by": `${dot.y}px`, animationDelay: `${index * 15}ms` } as React.CSSProperties}
            />
          ))}
          {avatar}
        </div>
        <h2 id="level-up-title" className="mt-4 font-serif text-2xl">{title}</h2>
        <p className="mt-2 text-sm text-ink-700">{text}</p>
        <button ref={closeRef} type="button" className="btn-primary mt-5 w-full" onClick={onClose}>
          {button}
        </button>
      </div>
    </div>,
    document.body,
  );
}
