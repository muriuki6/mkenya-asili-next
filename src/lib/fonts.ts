import localFont from "next/font/local";

/**
 * Self-hosted variable fonts, vendored under src/fonts.
 *
 * Deliberately NOT next/font/google: this project has no runtime or build
 * dependency on an external font host. Files are served from the app's own
 * origin and subset to latin, with a system fallback in the stack.
 */

/** Display / headlines. A warm, high-contrast old-style serif with a little
 *  wonk — editorial rather than corporate. */
export const display = localFont({
  src: "../fonts/Fraunces-Variable.woff2",
  weight: "300 900",
  style: "normal",
  display: "swap",
  variable: "--font-display",
  fallback: ["Georgia", "Times New Roman", "serif"],
  adjustFontFallback: "Times New Roman"
});

/** UI, body copy, navigation. Neutral, highly legible at small sizes. */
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
