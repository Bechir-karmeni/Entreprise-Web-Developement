import { useRef, useState, type ReactNode } from "react";

interface SwipeAction {
  label: string;
  /** Tailwind background class for the revealed strip, e.g. "bg-fiber". */
  tone: string;
  run: () => void;
}

const THRESHOLD = 90;

/**
 * A list row that can be swiped on touch screens: the row follows the finger and reveals what will happen;
 * letting go past the threshold runs the action. Mouse and keyboard users keep the normal buttons in the row.
 * Vertical scrolling is left alone (touch-action: pan-y), and a swipe only starts when the finger moves sideways.
 */
export function SwipeRow({
  className = "",
  contentClassName = "",
  left,
  right,
  disabled = false,
  children,
}: {
  className?: string;
  /** Classes for the row's content (the part that moves). */
  contentClassName?: string;
  /** Swipe the row to the left. */
  left?: SwipeAction;
  /** Swipe the row to the right. */
  right?: SwipeAction;
  disabled?: boolean;
  children: ReactNode;
}) {
  const [dx, setDx] = useState(0);
  const start = useRef<{ x: number; y: number; id: number; horizontal: boolean | null } | null>(null);

  function onPointerDown(event: React.PointerEvent) {
    if (disabled || event.pointerType !== "touch") return;
    start.current = { x: event.clientX, y: event.clientY, id: event.pointerId, horizontal: null };
  }

  function onPointerMove(event: React.PointerEvent) {
    const s = start.current;
    if (!s || s.id !== event.pointerId) return;
    const moveX = event.clientX - s.x;
    const moveY = event.clientY - s.y;
    if (s.horizontal === null && Math.abs(moveX) + Math.abs(moveY) > 10) {
      s.horizontal = Math.abs(moveX) > Math.abs(moveY);
      if (s.horizontal) {
        try {
          (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
        } catch {
          // Capture is a nicety (keeps the drag when the finger leaves the row); the swipe works without it.
        }
      }
    }
    if (!s.horizontal) return;
    const allowed = (moveX < 0 && left) || (moveX > 0 && right) ? moveX : 0;
    setDx(Math.max(-160, Math.min(160, allowed)));
  }

  function onPointerEnd() {
    const s = start.current;
    start.current = null;
    if (!s?.horizontal) return;
    if (dx <= -THRESHOLD && left) left.run();
    else if (dx >= THRESHOLD && right) right.run();
    setDx(0);
  }

  const showing = dx < 0 ? left : dx > 0 ? right : undefined;
  const armed = Math.abs(dx) >= THRESHOLD;
  return (
    <li className={`relative overflow-hidden ${className}`}>
      {showing && (
        <div
          aria-hidden="true"
          className={`absolute inset-0 flex items-center px-6 text-sm font-medium text-white transition-opacity ${showing.tone} ${dx < 0 ? "justify-end" : "justify-start"} ${armed ? "opacity-100" : "opacity-70"}`}
        >
          {showing.label}
        </div>
      )}
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        style={{ transform: dx ? `translateX(${dx}px)` : undefined, touchAction: "pan-y" }}
        className={`relative bg-white ${contentClassName} ${dx === 0 ? "transition-transform duration-200" : ""}`}
      >
        {children}
      </div>
    </li>
  );
}
