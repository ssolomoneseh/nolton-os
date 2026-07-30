import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        evergreen: {
          DEFAULT: "#0F3527",
          light: "#175A40",
          dark: "#0A2419",
        },
        gold: {
          DEFAULT: "#D99A2B",
          light: "#E8B65C",
          dark: "#B87F1D",
        },
        paper: "#F6F5F1",
      },
      fontFamily: {
        heading: ["var(--font-space-grotesk)", "sans-serif"],
        body: ["var(--font-inter)", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(15, 53, 39, 0.06), 0 1px 6px rgba(15, 53, 39, 0.05)",
      },
    },
  },
  plugins: [],
};

export default config;
