import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { gamificationApi } from "../api/gamificationApi";
import { useI18n } from "../i18n/useI18n";
import { ChallengeCard, levelProgress } from "../pages/AchievementsPage";
import type { GamificationOverview } from "../types/gamification";
import { BadgeSeal } from "./BadgeSeal";
import { useToast } from "./Toaster";
import { FlameIcon } from "./icons";

/** Dashboard summary of the game: level, XP bar, streak, the challenge closest to done, and the latest badge. */
export function LevelCard() {
  const { t } = useI18n();
  const g = t.gamification;
  const toast = useToast();
  const [data, setData] = useState<GamificationOverview | null>(null);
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
      .catch(() => setData(null));
  }, [g, toast]);

  if (!data) return null;
  const level = data.level;
  const next = data.challenges
    .filter((challenge) => challenge.status === "ACTIVE")
    .sort((a, b) => b.progress / b.goal - a.progress / a.goal)[0];
  const latest = data.badges.filter((badge) => badge.earned).sort((a, b) => (b.earnedOn ?? "").localeCompare(a.earnedOn ?? ""))[0];

  return (
    <section className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow">{g.levelLabel.replace("{number}", String(level.number))}</p>
          <h2 className="mt-1 font-serif text-xl font-normal">{g.levels[level.name as keyof typeof g.levels] ?? level.name}</h2>
        </div>
        <span className="flex items-center gap-1 font-mono text-xs text-ink-700" title={g.streak}>
          <FlameIcon className={`h-4 w-4 ${data.currentStreak > 0 ? "text-brand-500" : "text-ink-300"}`} />
          {g.days.replace("{count}", String(data.currentStreak))}
        </span>
      </div>
      <div className="meter mt-3" aria-hidden="true">
        <div className="meter-fill bg-brand-500" style={{ width: `${levelProgress(level)}%` }} />
      </div>
      <p className="mt-1.5 flex justify-between font-mono text-xs text-ink-600">
        <span>{level.xp} XP</span>
        <span>+{data.xpToday} {g.todayShort}</span>
      </p>
      {next && (
        <ul className="mt-4">
          <ChallengeCard challenge={next} compact />
        </ul>
      )}
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3">
        {latest ? (
          <span className="flex items-center gap-2 text-sm">
            <BadgeSeal badgeKey={latest.key} earned size="sm" />
            {g.badges[latest.key as keyof typeof g.badges]?.name}
          </span>
        ) : (
          <span className="text-sm text-ink-600">{g.noBadgeYet}</span>
        )}
        <Link to="/achievements" className="link text-sm">
          {g.open}
        </Link>
      </div>
    </section>
  );
}
