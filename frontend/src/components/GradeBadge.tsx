import { useI18n } from "../i18n/useI18n";

const TONE: Record<string, string> = {
  A: "bg-fiber text-white",
  B: "bg-fiber/70 text-white",
  C: "bg-carbs text-ink-900",
  D: "bg-protein/80 text-white",
  E: "bg-brand-700 text-white",
};

/** Simplified A-E food grade per 100 g or ml. Not the official Nutri-Score, and the tooltip says so. */
export function GradeBadge({ grade, className = "" }: { grade?: string | null; className?: string }) {
  const { t } = useI18n();
  if (!grade) return null;
  const label = t.grade.label.replace("{grade}", grade);
  return (
    <span
      title={t.grade.hint}
      aria-label={`${label}. ${t.grade.hint}`}
      className={`inline-flex h-5 min-w-5 items-center justify-center rounded-sm px-1 font-mono text-xs font-semibold ${TONE[grade] ?? "bg-ink-200"} ${className}`}
    >
      {grade}
    </span>
  );
}
