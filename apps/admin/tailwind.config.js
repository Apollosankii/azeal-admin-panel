/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        heading: ["Plus Jakarta Sans", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        primary: "var(--color-primary)",
        "on-primary": "var(--color-on-primary)",
        "primary-container": "var(--color-primary-container)",
        "on-primary-container": "var(--color-on-primary-container)",
        "primary-fixed": "var(--color-primary-fixed)",

        secondary: "var(--color-secondary)",
        "on-secondary": "var(--color-on-secondary)",
        "secondary-container": "var(--color-secondary-container)",
        "on-secondary-container": "var(--color-on-secondary-container)",
        "secondary-fixed": "var(--color-secondary-fixed)",

        tertiary: "var(--color-tertiary)",
        "on-tertiary": "var(--color-on-tertiary)",
        "tertiary-container": "var(--color-tertiary-container)",
        "on-tertiary-container": "var(--color-on-tertiary-container)",
        "tertiary-fixed": "var(--color-tertiary-fixed)",

        error: "var(--color-error)",
        "on-error": "var(--color-on-error)",
        "error-container": "var(--color-error-container)",
        "on-error-container": "var(--color-on-error-container)",

        background: "var(--color-background)",
        "on-background": "var(--color-on-background)",
        surface: "var(--color-surface)",
        "on-surface": "var(--color-on-surface)",
        "on-surface-variant": "var(--color-on-surface-variant)",

        "surface-container-lowest": "var(--color-surface-container-lowest)",
        "surface-container-low": "var(--color-surface-container-low)",
        "surface-container": "var(--color-surface-container)",
        "surface-container-high": "var(--color-surface-container-high)",
        "surface-container-highest": "var(--color-surface-container-highest)",

        outline: "var(--color-outline)",
        "outline-variant": "var(--color-outline-variant)",

        "inverse-surface": "var(--color-inverse-surface)",
        "inverse-on-surface": "var(--color-inverse-on-surface)",
        "inverse-primary": "var(--color-inverse-primary)",

        /* Legacy aliases for backward compatibility */
        border: "var(--color-outline-variant)",
        muted: "var(--color-surface-container-high)",
        "muted-foreground": "var(--color-on-surface-variant)",
        accent: "var(--color-secondary)",
        "accent-foreground": "var(--color-on-secondary)",
        card: "var(--color-surface-container-lowest)",
        "card-foreground": "var(--color-on-surface)",
        popover: "var(--color-surface-container-lowest)",
        "popover-foreground": "var(--color-on-surface)",
        ring: "var(--color-primary)",
        input: "var(--color-surface-container-low)",
        foreground: "var(--color-on-surface)",
        destructive: "var(--color-error)",
        "destructive-foreground": "var(--color-on-error)",
        success: "#22c55e",
        "success-foreground": "#ffffff",
        warning: "#f59e0b",
        "warning-foreground": "#ffffff",
      },
      borderRadius: {
        card: "var(--radius-card, 32px)",
        button: "var(--radius-button, 16px)",
        "form-card": "var(--radius-form-card, 40px)",
        lg: "var(--radius-button, 16px)",
        md: "12px",
        sm: "8px",
      },
      boxShadow: {
        clay: "0 20px 40px rgba(107, 56, 212, 0.1), inset 0 4px 6px rgba(255, 255, 255, 1)",
        "clay-hover": "0 30px 60px rgba(107, 56, 212, 0.15), inset 0 4px 6px rgba(255, 255, 255, 1)",
        "clay-inset": "inset 2px 2px 5px rgba(0, 0, 0, 0.06), inset -2px -2px 5px rgba(255, 255, 255, 0.85)",
        "clay-button": "4px 4px 10px rgba(107, 56, 212, 0.12), -4px -4px 10px rgba(255, 255, 255, 0.9), inset 0 2px 4px rgba(255, 255, 255, 1)",
        "clay-nav": "4px 4px 10px rgba(107, 56, 212, 0.1), -4px -4px 10px rgba(255, 255, 255, 1), inset 0 2px 4px rgba(255, 255, 255, 1)",
      },
      spacing: {
        xs: "var(--spacing-xs, 4px)",
        sm: "var(--spacing-sm, 8px)",
        md: "var(--spacing-md, 12px)",
        lg: "var(--spacing-lg, 16px)",
        xl: "var(--spacing-xl, 24px)",
        xxl: "var(--spacing-xxl, 32px)",
        gutter: "var(--spacing-gutter, 24px)",
      },
      keyframes: {
        "pulse-live": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.5" },
        },
        "stitch-fade-in-up": {
          "0%": { opacity: "0", transform: "translateY(20px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "chart-draw": {
          "0%": { "stroke-dashoffset": "400" },
          "100%": { "stroke-dashoffset": "0" },
        },
        "chart-bar-rise": {
          "0%": { transform: "scaleY(0)" },
          "100%": { transform: "scaleY(1)" },
        },
        shimmer: {
          "0%": { "background-position": "-200% 0" },
          "100%": { "background-position": "200% 0" },
        },
      },
      animation: {
        "pulse-live": "pulse-live 2s ease-in-out infinite",
        "fade-in-up": "stitch-fade-in-up 0.6s cubic-bezier(0.4, 0, 0.2, 1) forwards",
        "chart-draw": "chart-draw 1.8s cubic-bezier(0.4, 0, 0.2, 1) forwards",
        "chart-bar-rise": "chart-bar-rise 0.9s cubic-bezier(0.34, 1.56, 0.64, 1) forwards",
        shimmer: "shimmer 1.5s ease-in-out infinite",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
