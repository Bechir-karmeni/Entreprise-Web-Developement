import { useI18n } from "../i18n/useI18n";

/**
 * Where today's calories came from: one bar split into protein, carbohydrates and fat (4 / 4 / 9 kcal per gram),
 * in the food colours. Each part shows its grams and share on hover, focus or tap.
 */
export function MacroPlate({ protein, carbs, fat }: { protein: number; carbs: number; fat: number }) {
  const { t } = useI18n();
  const parts = [
    { key: "protein", label: t.today.protein, grams: protein, kcal: protein * 4, bar: "bg-protein", dot: "bg-protein" },
    { key: "carbs", label: t.today.carbs, grams: carbs, kcal: carbs * 4, bar: "bg-carbs", dot: "bg-carbs" },
    { key: "fat", label: t.today.fat, grams: fat, kcal: fat * 9, bar: "bg-fat", dot: "bg-fat" },
  ];
  const total = parts.reduce((sum, part) => sum + part.kcal, 0);

  return (
    <div className="mt-5">
      <p className="eyebrow">{t.today.energySplit}</p>
      {total === 0 ? (
        <div className="mt-2 h-4 rounded-sm border border-dashed border-line-strong" aria-label={t.today.energySplitEmpty} />
      ) : (
        <div className="mt-2 flex h-4 gap-0.5" role="list" aria-label={t.today.energySplit}>
          {parts.map((part) => {
            const share = Math.round((part.kcal / total) * 100);
            const text = `${part.label}: ${Math.round(part.grams * 10) / 10} g · ${Math.round(part.kcal)} kcal · ${share}%`;
            return (
              <span
                key={part.key}
                role="listitem"
                tabIndex={0}
                aria-label={text}
                className={`group relative h-full origin-left animate-grow cursor-default rounded-sm outline-none transition-[filter] hover:brightness-110 focus-visible:ring-2 focus-visible:ring-ink-900 ${part.bar}`}
                style={{ width: `${(part.kcal / total) * 100}%`, minWidth: part.kcal > 0 ? "6px" : 0 }}
              >
                <span className="tip">{text}</span>
              </span>
            );
          })}
        </div>
      )}
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-600">
        {parts.map((part) => (
          <li key={part.key} className="flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-sm ${part.dot}`} aria-hidden="true" />
            {part.label} <span className="font-mono">{total > 0 ? Math.round((part.kcal / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
