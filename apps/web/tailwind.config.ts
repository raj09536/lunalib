import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        "primary": "#091426",
        "primary-container": "#1e293b",
        "secondary": "#4648d4",
        "secondary-container": "#6063ee",
        "tertiary": "#001624",
        "tertiary-container": "#002c42",
        "background": "#f8f9fa",
        "surface": "#f8f9fa",
        "surface-container-lowest": "#ffffff",
        "surface-container-low": "#f3f4f5",
        "surface-container": "#edeeef",
        "surface-container-high": "#e7e8e9",
        "surface-container-highest": "#e1e3e4",
        "on-surface": "#191c1d",
        "on-surface-variant": "#45474c",
        "on-primary-container": "#8590a6",
        "on-secondary-fixed-variant": "#2f2ebe",
        "secondary-fixed-dim": "#c0c1ff",
        "primary-fixed": "#d8e3fb",
        "on-primary-fixed": "#111c2d",
        "on-error-container": "#93000a",
        "on-tertiary-fixed": "#001e2f",
        "primary-fixed-dim": "#bcc7de",
        "on-primary-fixed-variant": "#3c475a",
        "surface-dim": "#d9dadb",
        "tertiary-fixed-dim": "#89ceff",
        "on-tertiary-container": "#0099d9",
        "on-tertiary-fixed-variant": "#004c6e",
        "secondary-fixed": "#e1e0ff",
        "tertiary-fixed": "#c9e6ff",
        "on-secondary": "#ffffff",
        "on-background": "#191c1d",
        "on-error": "#ffffff",
        "inverse-on-surface": "#f0f1f2",
        "outline": "#75777d",
        "surface-bright": "#f8f9fa",
        "on-primary": "#ffffff",
        "on-secondary-fixed": "#07006c",
        "inverse-primary": "#bcc7de",
        "outline-variant": "#c5c6cd",
        "on-tertiary": "#ffffff",
        "inverse-surface": "#2e3132",
        "error-container": "#ffdad6",
        "on-secondary-container": "#fffbff",
        "error": "#ba1a1a",
        "surface-tint": "#545f73",
      },
      borderRadius: {
        "DEFAULT": "0.25rem",
        "lg": "0.5rem",
        "xl": "0.75rem",
        "full": "9999px"
      },
      spacing: {
        "md": "16px",
        "xl": "32px",
        "margin-mobile": "16px",
        "xxl": "48px",
        "gutter": "24px",
        "xs": "4px",
        "base": "4px",
        "margin-desktop": "32px",
        "sm": "8px",
        "lg": "24px"
      },
      fontFamily: {
        sans: ["Inter", "sans-serif"],
      }
    }
  },
  plugins: [],
};

export default config;
