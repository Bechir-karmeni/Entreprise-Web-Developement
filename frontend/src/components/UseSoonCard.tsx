import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fridgeApi } from "../api/recommendationApi";
import { useI18n } from "../i18n/useI18n";
import type { FridgeItem } from "../types/recommendation";

/** Dashboard reminder: fridge items that expired or expire within two days. Hidden when there are none. */
export function UseSoonCard() {
  const { t } = useI18n();
  const f = t.fridgePage;
  const [items, setItems] = useState<FridgeItem[]>([]);

  useEffect(() => {
    fridgeApi
      .list()
      .then((list) => setItems(list.filter((item) => item.daysLeft !== null && item.daysLeft <= 2)))
      .catch(() => setItems([]));
  }, []);

  if (items.length === 0) return null;

  return (
    <section className="card border-l-4 border-l-brand-500 p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow">{f.dashLabel}</p>
          <h2 className="mt-1 font-serif text-lg font-normal">{f.dashTitle}</h2>
        </div>
        <Link to="/fridge" className="link text-sm">
          {f.open}
        </Link>
      </div>
      <ul className="mt-3 space-y-1.5 text-sm">
        {items.slice(0, 4).map((item) => (
          <li key={item.id} className="flex items-center justify-between gap-3">
            <span>{item.name.charAt(0).toUpperCase() + item.name.slice(1)}</span>
            <span className={`font-mono text-xs ${item.daysLeft !== null && item.daysLeft < 0 ? "text-red-800" : "text-brand-800"}`}>
              {item.daysLeft !== null && item.daysLeft < 0
                ? f.expiredAgo.replace("{days}", String(-item.daysLeft))
                : item.daysLeft === 0
                  ? f.expiresToday
                  : item.daysLeft === 1
                    ? f.expiresTomorrow
                    : f.expiresIn.replace("{days}", String(item.daysLeft))}
            </span>
          </li>
        ))}
      </ul>
      {items.length > 4 && <p className="mt-2 text-xs text-ink-500">{f.more.replace("{count}", String(items.length - 4))}</p>}
    </section>
  );
}
