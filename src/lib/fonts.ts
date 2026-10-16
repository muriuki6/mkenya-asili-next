import localFont from "next/font/local";

/**
 * Self-hosted variable fonts, vendored under src/fonts.
 *
 * Deliberately NOT next/font/google: this project has no runtime or build
 * dependency on an external font host. Files are served from the app's own
 * origin and subset to latin, with a system fallback in the stack.
 */

/** EDITORIAL VOICE — display / headlines.
 *
 *  Playfair Display: a high-contrast transitional serif with fine, hairline
 *  serifs and a tall x-height. It is the magazine voice of this brand — the
 *  only typeface allowed to set a hero, a story title or a section opener.
 *  Variable across 400–900 so the scale can gain weight as it gains size
 *  without ever switching to the sans. */
export const display = localFont({
  src: "../fonts/PlayfairDisplay-Variable.woff2",
  weight: "400 900",
  style: "normal",
  display: "swap",
  variable: "--font-display",
  fallback: ["Georgia", "Times New Roman", "serif"],
  adjustFontFallback: "Times New Roman"
});

/** INTERFACE VOICE — navigation, buttons, forms, tables, body copy, admin.
 *  Neutral and highly legible at small sizes, which is the whole job. */
export const sans = localFont({
  src: "../fonts/Inter-Variable.woff2",
  weight: "300 800",
  style: "normal",
  display: "swap",
  variable: "--font-sans",
  fallback: ["system-ui", "Segoe UI", "Helvetica Neue", "Arial", "sans-serif"],
  adjustFontFallback: "Arial"
});

/** Data: bracelet IDs, editions, ledger figures, coordinates. The
 *  monospaced voice is a big part of the passport/dossier identity. */
export const mono = localFont({
  src: [
    { path: "../fonts/IBMPlexMono-Regular.woff2", weight: "400", style: "normal" },
    { path: "../fonts/IBMPlexMono-Medium.woff2", weight: "500", style: "normal" }
  ],
  display: "swap",
  variable: "--font-mono",
  fallback: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"]
});

export const fontVariables = `${display.variable} ${sans.variable} ${mono.variable}`;
