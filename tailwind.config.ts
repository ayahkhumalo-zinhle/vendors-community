import type { Config } from "tailwindcss";

// "blue" is mapped to CSS variables set from src/config/brand.ts, so the whole
// existing UI follows the brand palette without touching every component.
const shades = ["50", "100", "200", "300", "400", "500", "600", "700", "800", "900"] as const;
const blue = Object.fromEntries(
  shades.map((s) => [s, `rgb(var(--brand-${s}) / <alpha-value>)`])
);

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        blue,
        brand: {
          50: "#eff6ff",
          100: "#dbeafe",
          500: "#3b82f6",
          600: "#2563eb",
          700: "#1d4ed8",
          900: "#1e3a5f",
        },
      },
    },
  },
  plugins: [],
};

export default config;
