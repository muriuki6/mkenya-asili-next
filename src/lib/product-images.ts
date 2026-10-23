import { sniffImageType, type AvatarMime } from "./avatar";

/** Pure rules for product photographs. No database, so they are easy to test. */

export const MAX_IMAGES = 8;
export const MAX_FULL_BYTES = 450_000;
export const MAX_THUMB_BYTES = 60_000;

export type ImageResult = { ok: true } | { ok: false; error: string };

export function readImageDataUrl(
  value: string,
  maxBytes: number
): { ok: true; mime: AvatarMime; base64: string } | { ok: false; error: string } {
  const m = /^data:image\/(?:jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!m) return { ok: false, error: "Upload a JPG, PNG or WebP photo." };
  const bytes = Buffer.from(m[1], "base64");
  if (bytes.length > maxBytes) return { ok: false, error: "That photo is too large after resizing. Try a smaller one." };
  const mime = sniffImageType(bytes);
  if (!mime) return { ok: false, error: "That file is not a valid image." };
  return { ok: true, mime, base64: m[1] };
}

/** Move one id within an ordered list. The first id is the primary image. */
export function moveItem(ids: string[], id: string, to: "up" | "down" | "first"): string[] {
  const i = ids.indexOf(id);
  if (i === -1) return ids;
  const out = ids.slice();
  out.splice(i, 1);
  const j = to === "first" ? 0 : to === "up" ? Math.max(0, i - 1) : Math.min(ids.length - 1, i + 1);
  out.splice(j, 0, id);
  return out;
}

export function defaultAlt(designName: string, index: number): string {
  return index === 0 ? `${designName}, beaded bracelet` : `${designName}, beaded bracelet, view ${index + 1}`;
}
