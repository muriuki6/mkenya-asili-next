import type { Config } from "tailwindcss";

/**
 * MKENYA ASILI design system.
 *
 * Palette is deliberately narrow: a deep forest "moss" primary, a warm ochre
 * accent used sparingly, and a warm neutral bone/ink neutral range. Kenyan
 * identity comes from land, craft and photography — not from flag colours, so
 * red/green/black only ever appear inside the photographs themselves.
 */
const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        // Warm neutrals
        bone: {
          DEFAULT: "rgb(var(--bone-rgb) / <alpha-value>)",
          dim: "rgb(var(--bone-dim-rgb) / <alpha-value>)",
          deep: "rgb(var(--bone-deep-rgb) / <alpha-value>)"
        },
        ink: {
          DEFAULT: "rgb(var(--ink-rgb) / <alpha-value>)",
          soft: "rgb(var(--ink-soft-rgb) / <alpha-value>)",
          lift: "rgb(var(--ink-lift-rgb) / <alpha-value>)"
        },
        // Primary
        moss: {
          DEFAULT: "rgb(var(--moss-rgb) / <alpha-value>)",
          deep: "rgb(var(--moss-deep-rgb) / <alpha-value>)",
          light: "rgb(var(--moss-light-rgb) / <alpha-value>)"
        },
        // Accent — dark surfaces only for text, see ochre-deep on light
        ochre: {
          DEFAULT: "rgb(var(--ochre-rgb) / <alpha-value>)",
          deep: "rgb(var(--ochre-deep-rgb) / <alpha-value>)",
          light: "rgb(var(--ochre-light-rgb) / <alpha-value>)"
        },
        clay: "rgb(var(--clay-rgb) / <alpha-value>)",
        stone: {
          DEFAULT: "rgb(var(--stone-rgb) / <alpha-value>)",
          faint: "rgb(var(--stone-faint-rgb) / <alpha-value>)"
        },
        // Hairlines, in one light and one dark flavour
        hair: "rgb(var(--hair-rgb) / <alpha-value>)",
        "hair-inv": "rgb(var(--hair-inv-rgb) / <alpha-value>)"
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"]
      },
      fontSize: {
        display: ["clamp(2.65rem, 1.05rem + 6.4vw, 6.5rem)", { lineHeight: "0.94", letterSpacing: "-0.03em" }],
        "display-2": ["clamp(2.05rem, 1.05rem + 4.1vw, 4.25rem)", { lineHeight: "1.0", letterSpacing: "-0.025em" }],
        title: ["clamp(1.7rem, 1.15rem + 2.2vw, 2.75rem)", { lineHeight: "1.08", letterSpacing: "-0.02em" }],
        "title-sm": ["clamp(1.3rem, 1.05rem + 1.1vw, 1.8rem)", { lineHeight: "1.16", letterSpacing: "-0.015em" }],
        lead: ["clamp(1.05rem, 0.98rem + 0.34vw, 1.25rem)", { lineHeight: "1.55" }],
        meta: ["0.8125rem", { lineHeight: "1.5" }],
        label: ["0.6875rem", { lineHeight: "1.4", letterSpacing: "0.15em" }]
      },
      letterSpacing: {
        tightest: "-0.035em",
        wider: "0.2em"
      },
      maxWidth: {
        shell: "92rem",
        prose: "66ch",
        measure: "46ch"
      },
      transitionTimingFunction: {
        editorial: "cubic-bezier(0.22, 0.61, 0.36, 1)"
      },
      keyframes: {
        "fade-rise": {
          from: { opacity: "0", transform: "translate3d(0,14px,0)" },
          to: { opacity: "1", transform: "none" }
        },
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        marquee: {
          from: { transform: "translate3d(0,0,0)" },
          to: { transform: "translate3d(-50%,0,0)" }
        }
      },
      animation: {
        "fade-rise": "fade-rise .7s cubic-bezier(0.22,0.61,0.36,1) both",
        "fade-in": "fade-in .6s ease both"
      }
    }
  },
  plugins: []
};

export default config;
