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
        // Surfaces: paper canvas, slightly lighter sheets. "white" is warmed so every bg-white matches.
        canvas: "#f2eee4",
        white: "#fbf9f3",
        line: "rgb(27 25 21 / 0.12)",
        "line-strong": "rgb(27 25 21 / 0.24)",
        // brand = paprika, the one interactive accent (links, active nav, meters, focus).
        brand: {
          50: "#f7ede6",
          100: "#efd9cc",
          200: "#e2b39c",
          300: "#d3896c",
          400: "#c56844",
          500: "#b4522d",
          600: "#9d4424",
          700: "#86391e",
          800: "#6c2e19",
          900: "#532414",
        },
        // ink = warm neutrals, from paper to printing ink.
        ink: {
          50: "#f6f3eb",
          100: "#ebe6da",
          200: "#dcd5c6",
          300: "#c5bcaa",
          400: "#958d7d",
          500: "#6a6357",
          600: "#504a40",
          700: "#3a352e",
          800: "#27231e",
          900: "#1b1915",
        },
        // Food colours, one per nutrient, used the same way on every page.
        protein: { DEFAULT: "#c4472f", soft: "#f3ddd5" }, // tomato
        carbs: { DEFAULT: "#c28a22", soft: "#f2e5c6" }, // wheat
        fat: { DEFAULT: "#6f7a2c", soft: "#e4e6cc" }, // olive
        fiber: { DEFAULT: "#3e7a4c", soft: "#d6e6d6" }, // leaf
        water: { DEFAULT: "#3a7898", soft: "#d5e5ee" }, // water
        accent: {
          50: "#f7f0dc",
          100: "#efe2b8",
          500: "#b8861b",
          600: "#9a6f14",
          700: "#7b5810",
        },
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
      },
      animation: {
        "fade-in": "fade-in 240ms ease-out both",
        grow: "grow 700ms cubic-bezier(0.22, 1, 0.36, 1) both",
        rise: "rise 600ms cubic-bezier(0.22, 1, 0.36, 1) both",
        "toast-in": "toast-in 200ms ease-out both",
        pop: "pop 320ms ease-out",
        shimmer: "shimmer 1.6s linear infinite",
        hop: "hop 600ms ease-out",
      },
    },
  },
  plugins: [],
};
