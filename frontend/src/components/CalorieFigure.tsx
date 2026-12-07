import { AnimatedNumber } from "./AnimatedNumber";

/**
 * Calories eaten against the day's target, set like the energy line of a printed nutrition label:
 * a large serif figure over a heavy ruled scale with quarter ticks. Replaces the donut chart.
 */
export function CalorieFigure({ consumed, target, caption }: { consumed: number; target: number; caption: string }) {
  const percent = target > 0 ? Math.min(100, (consumed / target) * 100) : 0;
  const over = target > 0 && consumed > target;
  return (
    <div className="mt-5">
      <p className="flex items-baseline gap-2">
        <AnimatedNumber value={consumed} className="num text-[3.5rem] leading-none text-ink-900" />
        <span className="text-sm text-ink-600">{caption}</span>
      </p>
      <div
        className="relative mt-4 h-3 border-y-2 border-ink-900 bg-ink-100"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={target}
        aria-valuenow={consumed}
        aria-label={caption}
      >
        <div className={`h-full origin-left animate-grow transition-[width] duration-500 ${over ? "bg-red-700" : "bg-brand-500"}`} style={{ width: `${percent}%` }} />
        {[25, 50, 75].map((tick) => (
          <span key={tick} className="absolute -bottom-2 top-0 w-px bg-ink-900/50" style={{ left: `${tick}%` }} aria-hidden="true" />
        ))}
      </div>
      <div className="mt-2 flex justify-between font-mono text-xs text-ink-500" aria-hidden="true">
        <span>0</span>
        <span>{Math.round(percent)}%</span>
        <span>{target.toLocaleString()}</span>
      </div>
    </div>
  );
}
