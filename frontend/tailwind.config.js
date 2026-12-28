/** @type {import('tailwindcss').Config} */
// Design system "Label": a printed nutrition label and kitchen notebook.
// Warm paper, black ink, one paprika accent. Serif for headings and numbers, IBM Plex for the interface.
// Square corners and ruled lines instead of soft shadows and pills.
export default {
  // relative: content paths resolve from this file, not from the folder the dev server was started in.
  content: {
    relative: true,
    files: ["./index.html", "./src/**/*.{ts,tsx}"],
  },
  // The app frame (sidebar, top bar, tab bar) must never lose its responsive rules, even if a dev server
  // misses a file while scanning. These are the variant classes used in AppShell.tsx and BrandMark.tsx.
  safelist: [
    "before:absolute",
    "before:bg-brand-500",
    "before:h-[3px]",
    "before:inset-x-3",
    "before:inset-y-2",
    "before:left-0",
    "before:top-0",
    "before:w-[3px]",
    "max-lg:hidden",
    "max-md:hidden",
    "max-sm:hidden",
    "max-xl:hidden",
    "max-xl:sr-only",
    "md:flex",
    "md:hidden",
    "md:pb-10",
    "md:px-8",
    "md:w-[76px]",
    "sm:px-4",
    "xl:hidden",
    "xl:justify-start",
    "xl:p-4",
    "xl:px-4",
    "xl:px-6",
    "xl:w-60",
  ],
  theme: {
    screens: {
      // Three viewport tokens: narrow (default), medium 768px, wide 1280px. lg is kept for 3-column grids.
      sm: "640px",
      md: "768px",
      lg: "1024px",
      xl: "1280px",
    },
    // Replaced, not extended: every radius in the app becomes nearly square. "full" stays for dots and rings.
    borderRadius: {
      none: "0",
      sm: "2px",
      DEFAULT: "3px",
      md: "3px",
      lg: "4px",
      xl: "4px",
      "2xl": "5px",
      "3xl": "6px",
      card: "4px",
      full: "9999px",
    },
    // Replaced: no floating cards. Only overlays (dialogs, the menu drawer) get a shadow.
    boxShadow: {
      none: "none",
      sm: "none",
      DEFAULT: "none",
      md: "none",
      lg: "none",
      soft: "none",
      inner: "none",
      xl: "0 18px 40px rgb(27 25 21 / 0.07)",
      "2xl": "0 18px 40px rgb(27 25 21 / 0.07)",
      overlay: "0 18px 40px rgb(27 25 21 / 0.07)",
    },
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans"', "system-ui", "-apple-system", '"Segoe UI"', "sans-serif"],
        serif: ['"Newsreader Variable"', "Georgia", '"Times New Roman"', "serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      // At most three weights: 400, 500, 600. "bold" and heavier map to 600.
      fontWeight: {
        bold: "600",
        extrabold: "600",
        black: "600",
      },
      colors: {
        // Every colour is a CSS variable (src/index.css), so the dark theme swaps them all at once.
        canvas: "rgb(var(--c-canvas) / <alpha-value>)",
        white: "rgb(var(--c-white) / <alpha-value>)",
        line: "rgb(var(--c-line-rgb) / 0.12)",
        "line-strong": "rgb(var(--c-line-rgb) / 0.24)",
        // brand = paprika, the one interactive accent (links, active nav, meters, focus).
        brand: { 50: "rgb(var(--c-brand-50) / <alpha-value>)", 100: "rgb(var(--c-brand-100) / <alpha-value>)", 200: "rgb(var(--c-brand-200) / <alpha-value>)", 300: "rgb(var(--c-brand-300) / <alpha-value>)", 400: "rgb(var(--c-brand-400) / <alpha-value>)", 500: "rgb(var(--c-brand-500) / <alpha-value>)", 600: "rgb(var(--c-brand-600) / <alpha-value>)", 700: "rgb(var(--c-brand-700) / <alpha-value>)", 800: "rgb(var(--c-brand-800) / <alpha-value>)", 900: "rgb(var(--c-brand-900) / <alpha-value>)" },
        // ink = warm neutrals, from paper to printing ink (inverted in the dark theme).
        ink: { 50: "rgb(var(--c-ink-50) / <alpha-value>)", 100: "rgb(var(--c-ink-100) / <alpha-value>)", 200: "rgb(var(--c-ink-200) / <alpha-value>)", 300: "rgb(var(--c-ink-300) / <alpha-value>)", 400: "rgb(var(--c-ink-400) / <alpha-value>)", 500: "rgb(var(--c-ink-500) / <alpha-value>)", 600: "rgb(var(--c-ink-600) / <alpha-value>)", 700: "rgb(var(--c-ink-700) / <alpha-value>)", 800: "rgb(var(--c-ink-800) / <alpha-value>)", 900: "rgb(var(--c-ink-900) / <alpha-value>)" },
        // Food colours, one per nutrient, used the same way on every page.
        protein: { DEFAULT: "rgb(var(--c-protein) / <alpha-value>)", soft: "rgb(var(--c-protein-soft) / <alpha-value>)" },
        carbs: { DEFAULT: "rgb(var(--c-carbs) / <alpha-value>)", soft: "rgb(var(--c-carbs-soft) / <alpha-value>)" },
        fat: { DEFAULT: "rgb(var(--c-fat) / <alpha-value>)", soft: "rgb(var(--c-fat-soft) / <alpha-value>)" },
        fiber: { DEFAULT: "rgb(var(--c-fiber) / <alpha-value>)", soft: "rgb(var(--c-fiber-soft) / <alpha-value>)" },
        water: { DEFAULT: "rgb(var(--c-water) / <alpha-value>)", soft: "rgb(var(--c-water-soft) / <alpha-value>)" },
        accent: { 50: "rgb(var(--c-accent-50) / <alpha-value>)", 100: "rgb(var(--c-accent-100) / <alpha-value>)", 500: "rgb(var(--c-accent-500) / <alpha-value>)", 600: "rgb(var(--c-accent-600) / <alpha-value>)", 700: "rgb(var(--c-accent-700) / <alpha-value>)" },
        // Error red, adjusted for the dark theme too.
        red: { 50: "rgb(var(--c-red-50) / <alpha-value>)", 100: "rgb(var(--c-red-100) / <alpha-value>)", 400: "rgb(var(--c-red-400) / <alpha-value>)", 500: "rgb(var(--c-red-500) / <alpha-value>)", 600: "rgb(var(--c-red-600) / <alpha-value>)", 700: "rgb(var(--c-red-700) / <alpha-value>)", 800: "rgb(var(--c-red-800) / <alpha-value>)", 900: "rgb(var(--c-red-900) / <alpha-value>)" },
        black: "#000000",
      },
      maxWidth: {
        page: "1280px",
      },
      // Motion: short, purposeful, and switched off under prefers-reduced-motion (see index.css).
      keyframes: {
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        grow: { from: { transform: "scaleX(0)" }, to: { transform: "scaleX(1)" } },
        rise: { from: { transform: "scaleY(0)" }, to: { transform: "scaleY(1)" } },
        "toast-in": { from: { opacity: "0", transform: "translateY(8px)" }, to: { opacity: "1", transform: "translateY(0)" } },
        pop: { "0%": { transform: "scale(1)" }, "40%": { transform: "scale(1.06)" }, "100%": { transform: "scale(1)" } },
        shimmer: { from: { backgroundPosition: "-200% 0" }, to: { backgroundPosition: "200% 0" } },
        hop: { "0%, 100%": { transform: "translateY(0) rotate(0)" }, "30%": { transform: "translateY(-10%) rotate(-4deg)" }, "60%": { transform: "translateY(0) rotate(3deg)" } },
        "float-up": { "0%": { opacity: "0", transform: "translateY(8px)" }, "20%": { opacity: "1" }, "100%": { opacity: "0", transform: "translateY(-28px)" } },
        "slide-in": { from: { opacity: "0", transform: "translateY(-8px) scale(0.98)" }, to: { opacity: "1", transform: "none" } },
        burst: { "0%": { opacity: "1", transform: "translate(0, 0) scale(1)" }, "100%": { opacity: "0", transform: "translate(var(--bx), var(--by)) scale(0.6)" } },
      },
      animation: {
        "fade-in": "fade-in 240ms ease-out both",
        grow: "grow 700ms cubic-bezier(0.22, 1, 0.36, 1) both",
        rise: "rise 600ms cubic-bezier(0.22, 1, 0.36, 1) both",
        "toast-in": "toast-in 200ms ease-out both",
        pop: "pop 320ms ease-out",
        shimmer: "shimmer 1.6s linear infinite",
        hop: "hop 600ms ease-out",
        "float-up": "float-up 1600ms ease-out both",
        "slide-in": "slide-in 240ms cubic-bezier(0.22, 1, 0.36, 1) both",
        burst: "burst 900ms cubic-bezier(0.22, 1, 0.36, 1) both",
      },
    },
  },
  plugins: [],
};
