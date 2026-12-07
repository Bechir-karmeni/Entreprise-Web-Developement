/** @type {import('tailwindcss').Config} */
// Design system "Label": a printed nutrition label and kitchen notebook.
// Warm paper, black ink, one paprika accent. Serif for headings and numbers, IBM Plex for the interface.
// Square corners and ruled lines instead of soft shadows and pills.
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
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
    },
  },
  plugins: [],
};
