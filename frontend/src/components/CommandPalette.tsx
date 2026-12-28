import { useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { createPortal } from "react-dom";
import { useI18n } from "../i18n/useI18n";
import { CommandIcon } from "./icons";

export interface PaletteItem {
  id: string;
  label: string;
  group: string;
  icon?: ComponentType<{ className?: string }>;
  /** Extra words to match, for example the English and German names. */
  keywords?: string;
  run: () => void;
}

/**
 * Ctrl+K / Cmd+K: type to jump to a page, run an action, log a food by name or ask the assistant.
 * Arrow keys move, Enter runs, Escape closes. Focus returns to where it was.
 */
export function CommandPalette({
  items,
  onLogFood,
  onAsk,
  onClose,
}: {
  items: PaletteItem[];
  onLogFood: (query: string) => void;
  onAsk: (question: string) => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const c = t.palette;
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();
    return () => previous?.focus();
  }, []);

  const results = useMemo(() => {
    const text = query.trim().toLowerCase();
    const matching = text ? items.filter((item) => `${item.label} ${item.keywords ?? ""}`.toLowerCase().includes(text)) : items;
    const extra: PaletteItem[] =
      text.length >= 2
        ? [
            { id: "log-food", label: c.logFood.replace("{query}", query.trim()), group: c.groupFood, run: () => onLogFood(query.trim()) },
            { id: "ask", label: c.ask.replace("{query}", query.trim()), group: c.groupFood, run: () => onAsk(query.trim()) },
          ]
        : [];
    return [...matching, ...extra];
  }, [items, query, c, onLogFood, onAsk]);

  useEffect(() => setActive(0), [query]);

  function run(item: PaletteItem | undefined) {
    if (!item) return;
    onClose();
    item.run();
  }

  function onKey(event: React.KeyboardEvent) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => Math.min(results.length - 1, index + 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => Math.max(0, index - 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      run(results[active]);
    } else if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    } else if (event.key === "Tab") {
      // The input is the only stop; arrows move through the list.
      event.preventDefault();
    }
  }

  let lastGroup = "";
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-[12vh]" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={c.title}
        className="card w-full max-w-lg animate-slide-in overflow-hidden"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-line px-4">
          <CommandIcon className="h-5 w-5 text-ink-500" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onKey}
            placeholder={c.placeholder}
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={results[active] ? `palette-${results[active].id}` : undefined}
            aria-label={c.title}
            className="min-h-14 flex-1 bg-transparent text-base text-ink-900 outline-none placeholder:text-ink-400 focus-visible:ring-0 focus-visible:ring-offset-0"
          />
          <kbd className="kbd max-sm:hidden">Esc</kbd>
        </div>
        <ul id="palette-list" role="listbox" className="max-h-[50vh] overflow-y-auto py-2">
          {results.length === 0 && <li className="px-4 py-3 text-sm text-ink-600">{c.empty}</li>}
          {results.map((item, index) => {
            const header = item.group !== lastGroup ? item.group : null;
            lastGroup = item.group;
            const Icon = item.icon;
            return (
              <li key={item.id} role="presentation">
                {header && <p className="eyebrow px-4 pb-1 pt-2">{header}</p>}
                <div
                  id={`palette-${item.id}`}
                  role="option"
                  aria-selected={index === active}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => run(item)}
                  className={`mx-2 flex min-h-11 cursor-pointer items-center gap-3 rounded px-3 text-sm ${index === active ? "bg-ink-900 text-white" : "text-ink-800"}`}
                >
                  {Icon && <Icon className="h-4 w-4 shrink-0" />}
                  <span className="truncate">{item.label}</span>
                </div>
              </li>
            );
          })}
        </ul>
        <p className="border-t border-line px-4 py-2 font-mono text-xs text-ink-500 max-sm:hidden">{c.hint}</p>
      </div>
    </div>,
    document.body,
  );
}
