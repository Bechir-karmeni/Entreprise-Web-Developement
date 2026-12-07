import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CheckCircleIcon, CloseIcon } from "./icons";
import { useI18n } from "../i18n/useI18n";

interface ToastInput {
  message: string;
  /** Optional action, for example "Undo". */
  actionLabel?: string;
  onAction?: () => void | Promise<void>;
}

interface Toast extends ToastInput {
  id: number;
}

const ToastContext = createContext<(toast: ToastInput) => void>(() => {});

/** Shows a short confirmation after an action. Use it for things that just happened, not for errors in forms. */
export function useToast() {
  return useContext(ToastContext);
}

const DURATION_MS = 5000;

/** Holds the toasts. One at a time: a new one replaces the old, so the queue never piles up. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const nextId = useRef(1);

  const show = useCallback((input: ToastInput) => {
    setToast({ ...input, id: nextId.current++ });
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {createPortal(
        <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex justify-center px-4 md:bottom-6">
          {toast && <ToastView key={toast.id} toast={toast} onDone={() => setToast(null)} />}
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  );
}

function ToastView({ toast, onDone }: { toast: Toast; onDone: () => void }) {
  const { t } = useI18n();
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = window.setTimeout(onDone, DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [paused, onDone]);

  return (
    <div
      role="status"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="pointer-events-auto flex w-full max-w-md animate-toast-in items-center gap-3 rounded border border-ink-900 bg-ink-900 py-2 pl-4 pr-2 text-sm text-white shadow-overlay"
    >
      <CheckCircleIcon className="h-4 w-4 shrink-0 text-fiber-soft" />
      <span className="min-w-0 flex-1">{toast.message}</span>
      {toast.actionLabel && toast.onAction && (
        <button
          type="button"
          onClick={async () => {
            onDone();
            await toast.onAction?.();
          }}
          className="min-h-11 shrink-0 rounded px-3 font-medium text-brand-200 underline underline-offset-4 hover:text-white"
        >
          {toast.actionLabel}
        </button>
      )}
      <button type="button" onClick={onDone} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded text-white/70 hover:text-white" aria-label={t.common.dismiss}>
        <CloseIcon className="h-4 w-4" />
      </button>
    </div>
  );
}
