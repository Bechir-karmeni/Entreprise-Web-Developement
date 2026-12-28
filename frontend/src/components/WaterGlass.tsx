/**
 * A glass that fills with the day's water. Tapping it adds one serving.
 * The water level moves with a short transition; reduced motion turns it off through the global CSS rule.
 */
export function WaterGlass({ percent, onAdd, disabled, label }: { percent: number; onAdd: () => void; disabled: boolean; label: string }) {
  const level = Math.max(0, Math.min(100, percent));
  // Inner glass area: from y=10 (rim) to y=92 (base), so 82 units tall.
  const waterTop = 92 - (82 * level) / 100;
  return (
    <button
      type="button"
      onClick={onAdd}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="group relative shrink-0 rounded p-1 transition-transform duration-150 hover:-translate-y-0.5 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
    >
      <svg viewBox="0 0 64 100" className="h-24 w-16" aria-hidden="true">
        <defs>
          <clipPath id="glass-inside">
            <path d="M10 10 L54 10 L48 92 L16 92 Z" />
          </clipPath>
        </defs>
        <g clipPath="url(#glass-inside)">
          <rect x="0" y="0" width="64" height="100" className="fill-white" />
          <rect
            x="0"
            y={waterTop}
            width="64"
            height={100 - waterTop}
            className="fill-water/80 transition-[y,height] duration-700 ease-out"
          />
          <path
            d={`M0 ${waterTop} Q 16 ${waterTop - 3} 32 ${waterTop} T 64 ${waterTop}`}
            className="fill-none stroke-water-soft transition-all duration-700 ease-out"
            strokeWidth="1.5"
          />
        </g>
        <path d="M10 10 L54 10 L48 92 L16 92 Z" fill="none" className="stroke-ink-900" strokeWidth="2.5" strokeLinejoin="round" />
        <line x1="13" y1="30" x2="20" y2="30" className="stroke-ink-900" strokeOpacity="0.35" strokeWidth="1.5" />
        <line x1="14.5" y1="51" x2="20" y2="51" className="stroke-ink-900" strokeOpacity="0.35" strokeWidth="1.5" />
        <line x1="16" y1="72" x2="20" y2="72" className="stroke-ink-900" strokeOpacity="0.35" strokeWidth="1.5" />
      </svg>
      <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-ink-900 text-sm text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
        +
      </span>
    </button>
  );
}
