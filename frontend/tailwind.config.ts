import type { Config } from "tailwindcss";

/**
 * ResumeLens design tokens — "editor's red pen".
 * Colors and radii are replaced (not extended) so only the system's palette exists.
 */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    colors: {
      transparent: "transparent",
      current: "currentColor",
      paper: {
        DEFAULT: "#F6F1E7", // page
        deep: "#EDE6D6", // inset areas, swatches
      },
      ink: {
        DEFAULT: "#1B1A17", // text
        soft: "#57524A", // secondary text
        faint: "#6E685C", // placeholder text (4.9:1 on paper)
      },
      rule: "#CFC6B1", // hairlines
      pen: {
        DEFAULT: "#C8372D", // proofreader red — the single accent
        deep: "#A52B22", // red text on paper (higher contrast)
        wash: "rgba(200, 55, 45, 0.28)", // highlighter
      },
      match: {
        DEFAULT: "#3F6B4E", // muted green, "matched" only: borders, icons, fills
        deep: "#2F5740", // matched text on the green wash (5.1:1; DEFAULT is only 3.8:1 there)
        wash: "rgba(63, 107, 78, 0.26)",
      },
    },
    borderRadius: {
      none: "0",
      DEFAULT: "0", // sharp corners everywhere
    },
    fontFamily: {
      serif: ['"Fraunces"', "Georgia", "serif"],
      sans: ['"Inter"', "system-ui", "sans-serif"],
      mono: ['"JetBrains Mono"', "ui-monospace", "monospace"],
    },
    fontSize: {
      label: ["0.6875rem", { lineHeight: "1rem", letterSpacing: "0.14em" }],
      tag: ["0.75rem", { lineHeight: "1rem", letterSpacing: "0.02em" }],
      sm: ["0.875rem", { lineHeight: "1.375rem" }],
      base: ["1rem", { lineHeight: "1.65rem" }],
      lead: ["1.25rem", { lineHeight: "1.85rem" }],
      title: ["1.75rem", { lineHeight: "2.1rem", letterSpacing: "-0.01em" }],
      heading: ["2.5rem", { lineHeight: "2.75rem", letterSpacing: "-0.015em" }],
      display: ["clamp(2.5rem, 6vw, 4.75rem)", { lineHeight: "1.02", letterSpacing: "-0.025em" }],
    },
    extend: {
      boxShadow: {
        // a sheet of paper resting on the desk: hairline edge + hard, faint offset
        sheet: "0 0 0 1px #CFC6B1, 5px 5px 0 0 rgba(27, 26, 23, 0.06)",
      },
      keyframes: {
        // an indeterminate "pen stroke" sliding along a track
        sweep: {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(340%)" },
        },
      },
      animation: {
        sweep: "sweep 1.5s ease-in-out infinite",
      },
      maxWidth: {
        measure: "38rem", // comfortable reading line length
      },
    },
  },
  plugins: [],
} satisfies Config;
