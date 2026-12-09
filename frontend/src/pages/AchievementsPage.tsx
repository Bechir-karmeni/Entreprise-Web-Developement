import { useEffect, useRef, useState } from "react";
import { AppShell } from "../components/AppShell";
import { AnimatedNumber } from "../components/AnimatedNumber";
import { BadgeSeal } from "../components/BadgeSeal";
import { PageSkeleton } from "../components/PageSkeleton";
import { useToast } from "../components/Toaster";
import { FlameIcon } from "../components/icons";
import { ApiError } from "../api/http";
import { gamificationApi } from "../api/gamificationApi";
import { useI18n } from "../i18n/useI18n";
import type { Challenge, GamificationOverview } from "../types/gamification";

/** Analytics-style page for progress through the game: level and XP, this week's challenges, all badges. */
export default function AchievementsPage() {
  const { t } = useI18n();
  const g = t.gamification;
  const toast = useToast();
  const [data, setData] = useState<GamificationOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const celebrated = useRef(false);

  useEffect(() => {
    gamificationApi
      .overview()
      .then((result) => {
        setData(result);
        if (result.newlyEarned.length > 0 && !celebrated.current) {
          celebrated.current = true;
          toast({ message: g.newBadge.replace("{names}", result.newlyEarned.map((key) => g.badges[key as keyof typeof g.badges]?.name ?? key).join(", ")) });
        }
      })
      .catch((failure: unknown) => setError(failure instanceof ApiError ? failure.message : t.common.genericError));
  }, [g, t.common.genericError, toast]);

  return (
    <AppShell title={g.title} subtitle={g.subtitle}>
      {error && (
        <p role="alert" className="alert-error">
          {error}
        </p>
      )}
      {!data && !error && <PageSkeleton />}
      {data && (
        <>
          <div className="grid items-stretch gap-4 lg:grid-cols-12">
            <LevelCard data={data} className="lg:col-span-7" />
            <XpRulesCard className="lg:col-span-5" />
          </div>
          <ChallengesSection data={data} />
          <BadgesSection data={data} />
        </>
      )}
    </AppShell>
  );
}

export function levelProgress(level: GamificationOverview["level"]): number {
  if (level.nextLevelXp === null) return 100;
  return Math.round(((level.xp - level.levelStartXp) / (level.nextLevelXp - level.levelStartXp)) * 100);
}

function LevelCard({ data, className = "" }: { data: GamificationOverview; className?: string }) {
  const { t } = useI18n();
  const g = t.gamification;
  const { level } = data;
  const percent = levelProgress(level);
  const levelName = g.levels[level.name as keyof typeof g.levels] ?? level.name;
  const nextName = level.nextLevelXp === null ? null : g.levels[Object.keys(g.levels)[level.number] as keyof typeof g.levels];
  return (
    <section className={`card flex flex-col p-6 ${className}`}>
      <p className="eyebrow">{g.levelLabel.replace("{number}", String(level.number))}</p>
      <h2 className="mt-1 font-serif text-4xl font-normal">{levelName}</h2>
      <div className="mt-5 flex items-baseline justify-between gap-3 text-sm">
        <span className="num text-2xl">
          <AnimatedNumber value={level.xp} /> XP
        </span>
        <span className="font-mono text-xs text-ink-600">
          {level.nextLevelXp === null
            ? g.maxLevel
            : g.toNext.replace("{xp}", String(level.nextLevelXp - level.xp)).replace("{name}", nextName ?? "")}
        </span>
      </div>
      <div className="relative mt-2 h-3 border-y-2 border-ink-900 bg-ink-100" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label={g.levelLabel.replace("{number}", String(level.number))}>
        <div className="h-full origin-left animate-grow bg-brand-500" style={{ width: `${percent}%` }} />
      </div>
      <ol className="mt-6 grid grid-cols-4 gap-2" aria-label={g.pathLabel}>
        {Object.entries(g.levels).map(([key, name], index) => {
          const reached = index + 1 < level.number;
          const current = index + 1 === level.number;
          return (
            <li
              key={key}
              aria-current={current ? "step" : undefined}
              className={`rounded-sm border px-2 py-2 text-center ${
                current ? "border-2 border-brand-500 bg-white" : reached ? "border-ink-900/40 bg-white" : "border-dashed border-ink-300 text-ink-400"
              }`}
            >
              <span className="block font-mono text-xs">{index + 1}</span>
              <span className={`block truncate text-xs ${current ? "font-medium text-ink-900" : ""}`}>{name}</span>
            </li>
          );
        })}
      </ol>
      <dl className="mt-auto grid grid-cols-2 gap-4 border-t border-line pt-4 text-sm">
        <div>
          <dt className="text-xs text-ink-500">{g.today}</dt>
          <dd className="num text-xl">+{data.xpToday} XP</dd>
        </div>
        <div>
          <dt className="text-xs text-ink-500">{g.streak}</dt>
          <dd className="num flex items-center gap-1.5 text-xl">
            <FlameIcon className={`h-5 w-5 ${data.currentStreak > 0 ? "text-brand-500" : "text-ink-300"}`} />
            {g.days.replace("{count}", String(data.currentStreak))}
          </dd>
        </div>
      </dl>
    </section>
  );
}

function XpRulesCard({ className = "" }: { className?: string }) {
  const { t } = useI18n();
  const g = t.gamification;
  return (
    <section className={`card p-6 ${className}`}>
      <p className="eyebrow">{g.rulesLabel}</p>
      <h2 className="mt-1 font-serif text-xl font-normal">{g.rulesTitle}</h2>
      <ul className="mt-3 divide-y divide-line text-sm">
        {g.rules.map(([text, xp]) => (
          <li key={text} className="flex items-center justify-between gap-3 py-2">
            <span>{text}</span>
            <span className="font-mono text-xs text-brand-800">{xp}</span>
          </li>
        ))}
      </ul>
      <p className="hint">{g.rulesNote}</p>
    </section>
  );
}

function ChallengesSection({ data }: { data: GamificationOverview }) {
  const { t } = useI18n();
  const g = t.gamification;
  const range = `${new Date(`${data.weekStart}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" })} – ${new Date(`${data.weekEnd}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" })}`;
  const done = data.challenges.filter((challenge) => challenge.status === "COMPLETED").length;
  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="eyebrow">{g.weekLabel.replace("{range}", range)}</p>
          <h2 className="mt-1 font-serif text-xl font-normal">{g.challengesTitle}</h2>
        </div>
        <p className="font-mono text-xs text-ink-600">{g.challengesDone.replace("{done}", String(done)).replace("{total}", String(data.challenges.length))}</p>
      </div>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.challenges.map((challenge) => (
          <ChallengeCard key={challenge.key} challenge={challenge} />
        ))}
      </ul>
    </section>
  );
}

export function ChallengeCard({ challenge, compact = false }: { challenge: Challenge; compact?: boolean }) {
  const { t } = useI18n();
  const g = t.gamification;
  const info = g.challenges[challenge.key];
  const percent = Math.round((challenge.progress / challenge.goal) * 100);
  const tone =
    challenge.status === "COMPLETED" ? "border-l-fiber" : challenge.status === "MISSED" ? "border-l-ink-300" : "border-l-brand-500";
  return (
    <li className={`card border-l-4 ${tone} ${compact ? "p-4" : "p-5"} ${challenge.status === "MISSED" ? "opacity-70" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-serif text-lg font-normal">{info.name}</h3>
        <span
          className={`chip whitespace-nowrap ${
            challenge.status === "COMPLETED" ? "border-fiber/50 text-fiber" : challenge.status === "MISSED" ? "" : "border-brand-700/40 text-brand-800"
          }`}
        >
          {challenge.status === "COMPLETED" ? g.done : challenge.status === "MISSED" ? g.missed : `+${challenge.xpReward} XP`}
        </span>
      </div>
      {!compact && <p className="mt-1 text-sm text-ink-600">{info.text}</p>}
      <div className="meter mt-3" aria-hidden="true">
        <div className={`meter-fill ${challenge.status === "COMPLETED" ? "bg-fiber" : "bg-brand-500"}`} style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-1.5 font-mono text-xs text-ink-600">
        {challenge.progress} / {challenge.goal} {info.unit}
      </p>
    </li>
  );
}

function BadgesSection({ data }: { data: GamificationOverview }) {
  const { t } = useI18n();
  const g = t.gamification;
  const earned = data.badges.filter((badge) => badge.earned).length;
  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="eyebrow">{g.badgesLabel}</p>
          <h2 className="mt-1 font-serif text-xl font-normal">{g.badgesTitle}</h2>
        </div>
        <p className="font-mono text-xs text-ink-600">{g.badgesEarned.replace("{earned}", String(earned)).replace("{total}", String(data.badges.length))}</p>
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {data.badges.map((badge) => {
          const info = g.badges[badge.key as keyof typeof g.badges];
          return (
            <li key={badge.key} className={`card flex flex-col items-center p-4 text-center ${badge.earned ? "" : "bg-ink-50"}`}>
              <BadgeSeal badgeKey={badge.key} earned={badge.earned} fresh={data.newlyEarned.includes(badge.key)} />
              <p className={`mt-3 font-serif text-base leading-tight ${badge.earned ? "text-ink-900" : "text-ink-600"}`}>{info?.name ?? badge.key}</p>
              <p className="mt-1 text-xs text-ink-600">{info?.text}</p>
              <div className="mt-auto w-full pt-3">
                {badge.earned ? (
                  <p className="font-mono text-xs text-fiber">
                    {g.earnedOn.replace("{date}", new Date(`${badge.earnedOn}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" }))}
                  </p>
                ) : (
                  <>
                    <div className="meter" aria-hidden="true">
                      <div className="meter-fill bg-ink-400" style={{ width: `${Math.round((badge.progress / badge.goal) * 100)}%` }} />
                    </div>
                    <p className="mt-1 font-mono text-xs text-ink-500">
                      {badge.progress} / {badge.goal}
                    </p>
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
