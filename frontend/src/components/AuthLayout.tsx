import type { ReactNode } from "react";
import { BrandMark } from "./BrandMark";

/**
 * Sign-in pages (login, sign-up, codes, password reset): one centered card, no app navigation.
 * The card is full width on phones and at most 28rem (32rem for sign-up) on larger screens.
 */
export function AuthLayout({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink-900">
      <header className="flex h-16 items-center px-4 md:px-8">
        <BrandMark />
      </header>
      <main className="flex flex-1 items-start justify-center px-4 pb-10 pt-4 md:items-center md:pt-0">
        <div className={`w-full ${wide ? "max-w-lg" : "max-w-md"}`}>{children}</div>
      </main>
      <footer className="px-4 py-6 text-center text-xs text-ink-500 md:px-8">
        NutriDay gives estimates, not medical advice. Always check food labels for allergens.
      </footer>
    </div>
  );
}
