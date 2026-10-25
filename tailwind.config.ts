import type { Config } from "tailwindcss";

/**
 * MKENYA ASILI design system.
 *
 * Two voices. `display` (Playfair Display) sets every heading level one to
 * three and nothing else — the editorial personality. `sans` (Inter) carries
 * navigation, buttons, forms, tables, body copy and the entire admin, where
 * legibility at 13px matters more than character. `mono` (IBM Plex Mono)
 * speaks only for data: identifiers, editions, ledger figures, coordinates.
 *
 * Colour is the Kenyan flag read as three colours and four neutrals. Every
 * value is an RGB channel triplet defined in src/app/globals.css; there are
 * no hex literals in this file and none should ever be added to a component.
 * There is no green anywhere in this palette.
 *
 *   brand   primary red — the brand voice. 12% of any screen, never more.
 *           `brand` FILLS, `brand-deep` HOVERS and sets TEXT on light,
 *           `brand-lift` ends a gradient, `brand-tint` is TEXT on black or
 *           on red. Never use `brand` for small type on a dark field.
 *   danger  a deeper red, so a destructive action reads heavier than the
 *           brand action beside it.
 *   ink     black — structure: dark fields, footer, the admin rail.
 *   bone    ivory and white — the paper the brand is printed on.
 *
 * Proportion to hold in review — ~60% ivory/white, ~25% black, ~12% red,
 * ~3% light grey. Red is an accent, never a flood: black and ivory do the
 * structural work so the red stays loud.
 */
const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        /* ── Semantic names ────────────────────────────────────────────
           The brand vocabulary. Prefer these in new work. */
        background: "rgb(var(--ivory-rgb) / <alpha-value>)",
        surface: "rgb(var(--surface-rgb) / <alpha-value>)",
        foreground: "rgb(var(--foreground-rgb) / <alpha-value>)",
        dark: {
          DEFAULT: "rgb(var(--charcoal-rgb) / <alpha-value>)",
          soft: "rgb(var(--charcoal-soft-rgb) / <alpha-value>)",
          lift: "rgb(var(--charcoal-lift-rgb) / <alpha-value>)"
        },
        primary: {
          DEFAULT: "rgb(var(--brand-rgb) / <alpha-value>)",
          hover: "rgb(var(--brand-deep-rgb) / <alpha-value>)",
          lift: "rgb(var(--brand-lift-rgb) / <alpha-value>)"
        },
        danger: "rgb(var(--danger-rgb) / <alpha-value>)",
        "danger-lift": "rgb(var(--danger-lift-rgb) / <alpha-value>)",
        success: "rgb(var(--success-rgb) / <alpha-value>)",
        "success-lift": "rgb(var(--success-light-rgb) / <alpha-value>)",

        /* ── Ivory: the paper the brand is printed on ─────────────────── */
        ivory: {
          DEFAULT: "rgb(var(--ivory-rgb) / <alpha-value>)",
          dim: "rgb(var(--ivory-dim-rgb) / <alpha-value>)",
          deep: "rgb(var(--ivory-deep-rgb) / <alpha-value>)"
        },

        /* ── Primary Red: four weights, because one red cannot serve
              two grounds.
              DEFAULT FILLS a shape. `deep` hovers and sets TEXT on light
              (8.63:1). `lift` ends a gradient. `tint` sets small TEXT on
              black or on red (13.16:1 / 4.60:1). ───────────────────────── */
        brand: {
          DEFAULT: "rgb(var(--brand-rgb) / <alpha-value>)",
          deep: "rgb(var(--brand-deep-rgb) / <alpha-value>)",
          lift: "rgb(var(--brand-lift-rgb) / <alpha-value>)",
          tint: "rgb(var(--brand-tint-rgb) / <alpha-value>)"
        },

        /* ── Secondary text ────────────────────────────────────────────── */
        muted: {
          DEFAULT: "rgb(var(--muted-rgb) / <alpha-value>)",
          faint: "rgb(var(--muted-faint-rgb) / <alpha-value>)"
        },

        /* ── Rules ──────────────────────────────────────────────────────── */
        line: {
          DEFAULT: "rgb(var(--border-rgb) / <alpha-value>)",
          control: "rgb(var(--control-border-rgb) / <alpha-value>)"
        },

        /* ── Established vocabulary (bone / ink / stone / clay / hair) ────
           Kept as the tail of the semantic scale so the existing utilities
           resolve to the palette above. Same channels, no second system. */
        bone: {
          DEFAULT: "rgb(var(--ivory-rgb) / <alpha-value>)",
          dim: "rgb(var(--ivory-dim-rgb) / <alpha-value>)",
          deep: "rgb(var(--ivory-deep-rgb) / <alpha-value>)"
        },
        ink: {
          DEFAULT: "rgb(var(--charcoal-rgb) / <alpha-value>)",
          soft: "rgb(var(--charcoal-soft-rgb) / <alpha-value>)",
          lift: "rgb(var(--charcoal-lift-rgb) / <alpha-value>)"
        },
        clay: "rgb(var(--danger-rgb) / <alpha-value>)",
        stone: {
          DEFAULT: "rgb(var(--muted-rgb) / <alpha-value>)",
          faint: "rgb(var(--muted-faint-rgb) / <alpha-value>)"
        },
        /* NFC story pages. The values are channel triplets scoped to `.sp`
           in globals.css; they follow the Figma prototype, not the shop palette. */
        sp: {
          red: "rgb(var(--sp-red) / <alpha-value>)",
          deep: "rgb(var(--sp-deep) / <alpha-value>)",
          brown: "rgb(var(--sp-brown) / <alpha-value>)",
          gold: "rgb(var(--sp-gold) / <alpha-value>)",
          cream: "rgb(var(--sp-cream) / <alpha-value>)",
          dark: "rgb(var(--sp-dark) / <alpha-value>)"
        },
        hair: "rgb(var(--hair-rgb) / <alpha-value>)",
        "hair-inv": "rgb(var(--hair-inv-rgb) / <alpha-value>)"
      },

      fontFamily: {
        /* Editorial. Headings only. */
        display: ["var(--font-display)", "Georgia", "serif"],
        /* Interface. Everything a person clicks, types or reads in a table. */
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        /* Data. Identifiers, figures, coordinates. */
        mono: ["var(--font-mono)", "ui-monospace", "monospace"]
      },

      /**
       * Five levels, and only the top three are set in the serif.
       * Each clamps from a mobile floor that stays under the desktop
       * ceiling, so the scale never becomes oversized on a small screen.
       */
      fontSize: {
        /* H1 hero — the widest the brand ever shouts. */
        display: ["clamp(2.5rem, 1.2rem + 5.6vw, 6.25rem)", { lineHeight: "0.96", letterSpacing: "-0.03em" }],
        /* H1 secondary / major marketing statements. */
        "display-2": ["clamp(2rem, 1.15rem + 3.6vw, 4rem)", { lineHeight: "1.02", letterSpacing: "-0.026em" }],
        /* Previously referenced but undefined; now the H1 small variant. */
        "display-sm": ["clamp(1.7rem, 1.2rem + 2.1vw, 2.6rem)", { lineHeight: "1.08", letterSpacing: "-0.022em" }],
        /* H2 — distinct but controlled. */
        title: ["clamp(1.7rem, 1.22rem + 2vw, 2.85rem)", { lineHeight: "1.1", letterSpacing: "-0.022em" }],
        /* H3 — compact: cards and subsections. */
        "title-sm": ["clamp(1.25rem, 1.08rem + 0.72vw, 1.62rem)", { lineHeight: "1.24", letterSpacing: "-0.016em" }],
        /* H4 — interface, not editorial. */
        "title-xs": ["1.0625rem", { lineHeight: "1.4", letterSpacing: "-0.01em" }],
        /* Body, lifted for a reading measure. */
        lead: ["clamp(1.0625rem, 1rem + 0.28vw, 1.25rem)", { lineHeight: "1.62" }],
        meta: ["0.8125rem", { lineHeight: "1.55" }],
        /* Small labels: uppercase, tracked, never a heading. */
        label: ["0.6875rem", { lineHeight: "1.45", letterSpacing: "0.15em" }]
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