import { beadHex, parseColorway } from "./bead-colors";

export const RING_SLOTS = 36;

/**
 * The beads of a person's passport ring, in order from the top, clockwise.
 *
 * Each bracelet they own contributes one arc, strung in that bracelet's own
 * colourway. With one bracelet the ring is a quarter full; at four it is
 * closed; beyond that the arcs simply get shorter so the ring never overflows.
 * Slots with no bead are drawn hollow, which is what makes the ring read as
 * something that fills up.
 */
export function ringBeads(colorways: string[], slots = RING_SLOTS): string[] {
  const list = colorways.slice(0, 12);
  if (list.length === 0) return [];
  const perArc = Math.max(1, Math.floor(slots / Math.max(4, list.length)));
  const out: string[] = [];
  for (const cw of list) {
    const hexes = parseColorway(cw).map(beadHex);
    const cycle = hexes.length ? hexes : [beadHex("")];
    for (let i = 0; i < perArc && out.length < slots; i++) out.push(cycle[i % cycle.length]);
  }
  return out;
}
