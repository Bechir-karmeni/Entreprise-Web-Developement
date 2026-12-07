import { Link } from "react-router-dom";

/** Logo mark plus the serif wordmark. */
export function Wordmark({ compactFrom }: { compactFrom?: "xl" }) {
  return (
    <span className="flex items-center gap-2.5">
      <img src="/logo.svg" alt="" width={28} height={28} className="h-7 w-7 shrink-0" />
      <span className={`font-serif text-[1.375rem] leading-none text-ink-900 ${compactFrom === "xl" ? "hidden xl:inline" : ""}`}>
        Nutri<span className="italic">day</span>
      </span>
    </span>
  );
}

export function BrandMark() {
  return (
    <Link to="/" aria-label="NutriDay">
      <Wordmark />
    </Link>
  );
}
