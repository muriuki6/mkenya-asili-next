/**
 * Which kind of work an initiative is, from its own title and description, so
 * the impact page can give it the right icon. There is no category column, and
 * this only ever picks an icon: an unrecognised initiative gets the general one.
 */
export type Focus = "education" | "health" | "skills" | "materials" | "general";

export function initiativeFocus(title: string, description = ""): Focus {
  const t = `${title} ${description}`.toLowerCase();
  if (/bursar|school|educat|scholar|tuition/.test(t)) return "education";
  if (/health|clinic|medic|nurse|hospital/.test(t)) return "health";
  if (/training|skills|apprentic|next generation|teach/.test(t)) return "skills";
  if (/material|sourcing|supply|supplies|cooperative/.test(t)) return "materials";
  return "general";
}

/** Each initiative's share of everything allocated, in whole percent. Empty when nothing is allocated. */
export function allocationShares(amounts: number[]): number[] {
  const total = amounts.reduce((a, b) => a + (b > 0 ? b : 0), 0);
  if (total <= 0) return amounts.map(() => 0);
  return amounts.map((a) => Math.round(((a > 0 ? a : 0) / total) * 100));
}
