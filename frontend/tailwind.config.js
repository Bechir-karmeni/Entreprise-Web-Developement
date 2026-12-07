/** @type {import('tailwindcss').Config} */
// Design system "NutriDay Fresh" (from the ui-ux-pro-max profile "Calorie & Nutrition Counter").
// brand = the one interactive colour; ink = neutrals; accent = macro highlights only.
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
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans Variable"', "system-ui", "-apple-system", '"Segoe UI"', "sans-serif"],
      },
      // At most three weights: 400, 500, 600. "bold" and "extrabold" map to 600 so no text is heavier.
      fontWeight: {
        bold: "600",
        extrabold: "600",
        black: "600",
      },
      colors: {
        canvas: "#f6f6f3",
        line: "rgb(23 23 22 / 0.09)",
        "line-strong": "rgb(23 23 22 / 0.16)",
        brand: {
          50: "#edfaf3",
          100: "#d3f3e2",
          200: "#a8e6c7",
          300: "#6fd2a5",
          400: "#36b47f",
          500: "#139866",
          600: "#067d53",
          700: "#056645",
          800: "#07513a",
          900: "#073f2e",
        },
        ink: {
          50: "#fafaf8",
          100: "#f2f2ef",
          200: "#e5e5e1",
          300: "#d2d2cc",
          400: "#9f9f98",
          500: "#686862",
          600: "#51514c",
          700: "#3d3d39",
          800: "#272725",
          900: "#161615",
        },
        accent: {
          50: "#fff4ec",
          100: "#ffe4cf",
          500: "#ea6a1c",
          600: "#c9540f",
          700: "#a3430d",
        },
      },
      borderRadius: {
        card: "14px",
      },
      boxShadow: {
        soft: "0 1px 2px rgb(23 23 22 / 0.04), 0 2px 8px rgb(23 23 22 / 0.04)",
        overlay: "0 12px 32px rgb(23 23 22 / 0.07), 0 2px 6px rgb(23 23 22 / 0.05)",
      },
      maxWidth: {
        page: "1280px",
      },
    },
  },
  plugins: [],
};
