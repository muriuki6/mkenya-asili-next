/**
 * The bead colour registry.
 *
 * One table for the whole platform: the collection swatches (drawn as SVG) and
 * the WebGL bracelet both read their colours from here, so a design's
 * colourway can never mean two different things in two places.
 *
 * Values are the traditional glass-bead colours used across East African
 * beadwork. They are display colours (sRGB), not physical measurements.
 */

export const BEAD_HEX: Record<string, string> = {
  red: "#B3261E",
  white: "#F1EADC",
  green: "#1F6B4A",
  gold: "#C9962F",
  blue: "#23467F",
  black: "#17130F",
  brown: "#6B4A2F",
  orange: "#C25A1E",
  purple: "#5B3A73"
};

/** Shown when a colourway names something we do not stock. */
export const UNKNOWN_BEAD = "#8A7A63";

export function beadHex(name: string): string {
  return BEAD_HEX[name.trim().toLowerCase()] ?? UNKNOWN_BEAD;
}

export function isBeadColor(name: string): boolean {
  return name.trim().toLowerCase() in BEAD_HEX;
}

/** sRGB components in 0..1. */
export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [
    parseInt(h.slice(0, 2), 16) / 255,
    parseInt(h.slice(2, 4), 16) / 255,
    parseInt(h.slice(4, 6), 16) / 255
  ];
}

/**
 * Parse a design's stored colourway ("red, white, green") into colour names,
 * de-duplicated and in the order the design lists them.
 */
export function parseColorway(csv: string): string[] {
  const seen = new Set<string>();
  for (const raw of csv.split(",")) {
    const name = raw.trim().toLowerCase();
    if (name) seen.add(name);
  }
  return [...seen];
}

/** Stable 32-bit seed from a string, so a piece always looks like itself. */
export function seedFromString(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 7;
}
