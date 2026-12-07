import { useI18n } from "../i18n/useI18n";

/** Grey shapes in the layout of a page while its data loads. Screen readers hear "Loading". */
export function PageSkeleton({ variant = "cards" }: { variant?: "cards" | "grid" }) {
  const { t } = useI18n();
  return (
    <div role="status" aria-label={t.common.loading} className="space-y-6">
      {variant === "cards" ? (
        <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr_1fr]">
          <div className="card space-y-4 p-6">
            <div className="skeleton h-3 w-24" />
            <div className="skeleton h-14 w-40" />
            <div className="skeleton h-3 w-full" />
            <div className="skeleton h-3 w-3/4" />
          </div>
          {[0, 1].map((index) => (
            <div key={index} className="card space-y-4 p-6">
              <div className="skeleton h-3 w-20" />
              <div className="skeleton h-8 w-28" />
              <div className="skeleton h-2 w-full" />
            </div>
          ))}
        </div>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <div key={index} className="card space-y-3 p-5">
            <div className="skeleton h-4 w-1/2" />
            <div className="skeleton h-3 w-full" />
            <div className="skeleton h-3 w-5/6" />
            <div className="skeleton h-10 w-full" />
          </div>
        ))}
      </div>
      <span className="sr-only">{t.common.loading}</span>
    </div>
  );
}
