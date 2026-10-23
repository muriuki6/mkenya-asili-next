/**
 * Profile pictures.
 *
 * The browser crops and shrinks the photo to a small square JPEG before it is
 * ever sent (see AvatarUploader), so what reaches the server is a few tens of
 * kilobytes. It is stored as a data URL in `users.avatar_url` and served back
 * through `/api/avatar/[id]` with long-lived caching, so no page ever has to
 * carry the image bytes in its HTML.
 *
 * Storing in the database keeps this working on hosts with no writable disk.
 * To move to object storage later, change the action that writes `avatarUrl`
 * and the route that serves it; nothing else reads the column.
 */

export const AVATAR_MAX_BYTES = 200_000;

export type AvatarMime = "image/jpeg" | "image/png" | "image/webp";

/** Identify an image by its first bytes, never by what the client claims. */
export function sniffImageType(buf: Buffer): AvatarMime | null {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return "image/png";
  }
  if (buf.length > 12 && buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") {
    return "image/webp";
  }
  return null;
}

export type AvatarCheck =
  | { ok: true; mime: AvatarMime; bytes: Buffer }
  | { ok: false; error: string };

export function readAvatarDataUrl(value: string): AvatarCheck {
  const match = /^data:image\/(?:jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) return { ok: false, error: "Upload a JPG, PNG or WebP photo." };
  const bytes = Buffer.from(match[1], "base64");
  if (bytes.length > AVATAR_MAX_BYTES) {
    return { ok: false, error: "That photo is too large. Choose a smaller one." };
  }
  const mime = sniffImageType(bytes);
  if (!mime) return { ok: false, error: "That file is not a valid image." };
  return { ok: true, mime, bytes };
}

/** URL to render for a user's picture, or null when they have none. */
export function avatarSrc(user: { id: string; avatarUrl?: string | null; updatedAt?: Date | null }): string | null {
  if (!user.avatarUrl) return null;
  const v = user.updatedAt ? user.updatedAt.getTime() : 0;
  return `/api/avatar/${user.id}?v=${v}`;
}
