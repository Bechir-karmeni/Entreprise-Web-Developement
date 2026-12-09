import type { ComponentType } from "react";
import {
  AppleIcon,
  BoltIcon,
  CheckCircleIcon,
  ChecklistIcon,
  DropIcon,
  FlameIcon,
  FridgeIcon,
  LeafIcon,
  MedalIcon,
  SunIcon,
  TrendIcon,
  UtensilsIcon,
} from "./icons";

const BADGE_ICONS: Record<string, ComponentType<{ className?: string }>> = {
  FIRST_LOG: UtensilsIcon,
  STREAK_7: FlameIcon,
  STREAK_30: BoltIcon,
  EARLY_BIRD: SunIcon,
  HYDRATED_7: DropIcon,
  PROTEIN_10: TrendIcon,
  ON_TARGET_10: CheckCircleIcon,
  FIVE_A_DAY_7: AppleIcon,
  FIBER_5: LeafIcon,
  ZERO_WASTE_WEEK: FridgeIcon,
  FRIDGE_HERO: ChecklistIcon,
  CHALLENGER: MedalIcon,
};

/**
 * A badge drawn as a round stamp, like a seal printed on a food label. Earned badges are inked;
 * badges still to earn are a dashed outline. "fresh" plays a short pop for a badge earned just now.
 */
export function BadgeSeal({ badgeKey, earned, fresh = false, size = "md" }: { badgeKey: string; earned: boolean; fresh?: boolean; size?: "sm" | "md" }) {
  const Icon = BADGE_ICONS[badgeKey] ?? MedalIcon;
  const box = size === "sm" ? "h-12 w-12" : "h-20 w-20";
  const icon = size === "sm" ? "h-5 w-5" : "h-8 w-8";
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full ${box} ${
        earned ? "border-2 border-ink-900 bg-white text-brand-700" : "border-2 border-dashed border-ink-300 text-ink-400"
      } ${fresh ? "animate-pop" : ""}`}
      aria-hidden="true"
    >
      {earned && <span className="absolute inset-1 rounded-full border border-ink-900/40" />}
      <Icon className={icon} />
    </span>
  );
}
