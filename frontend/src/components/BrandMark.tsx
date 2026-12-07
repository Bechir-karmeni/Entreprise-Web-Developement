import { Link } from "react-router-dom";

export function BrandMark() {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label="NutriDay">
      <img src="/logo.svg" alt="" width={32} height={32} className="h-8 w-8" />
      <span className="text-lg font-semibold text-ink-900">NutriDay</span>
    </Link>
  );
}
