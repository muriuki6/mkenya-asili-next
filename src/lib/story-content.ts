/**
 * Pure helpers for the NFC story page content: field list (drives the admin
 * form), cleaning, merging over the stored records, and video links.
 */

export type StoryField = {
  key: string;
  label: string;
  group: "Item" | "Artisan" | "Culture" | "Impact";
  kind: "text" | "area" | "number" | "url";
  max: number;
  help?: string;
};

export const STORY_FIELDS: StoryField[] = [
  { key: "itemName", label: "Item name", group: "Item", kind: "text", max: 120, help: "Shown as the title. Blank uses the design name." },
  { key: "tagline", label: "Tagline", group: "Item", kind: "text", max: 160 },
  { key: "welcomeMessage", label: "Welcome message", group: "Item", kind: "area", max: 600, help: "A short note at the top of the page." },
  { key: "itemDescription", label: "About this item", group: "Item", kind: "area", max: 2000 },
  { key: "careInstructions", label: "Care instructions", group: "Item", kind: "area", max: 1200 },
  { key: "artisanName", label: "Artisan name", group: "Artisan", kind: "text", max: 120, help: "Blank uses the artisan on record." },
  { key: "artisanTitle", label: "Craft title / specialisation", group: "Artisan", kind: "text", max: 160 },
  { key: "artisanYears", label: "Years of experience", group: "Artisan", kind: "number", max: 80 },
  { key: "artisanBio", label: "Artisan details", group: "Artisan", kind: "area", max: 2500 },
  { key: "artisanStory", label: "Artisan story", group: "Artisan", kind: "area", max: 4000 },
  { key: "artisanQuote", label: "Artisan quote", group: "Artisan", kind: "area", max: 400 },
  { key: "artisanVideoUrl", label: "Artisan video link", group: "Artisan", kind: "url", max: 300, help: "A YouTube or Vimeo link, or a direct .mp4 / .webm link." },
  { key: "techniques", label: "Techniques", group: "Artisan", kind: "area", max: 1500 },
  { key: "cultureStory", label: "Culture story", group: "Culture", kind: "area", max: 3000 },
  { key: "cultureInspiration", label: "Design inspiration", group: "Culture", kind: "area", max: 2000 },
  { key: "culturePatterns", label: "Pattern meaning", group: "Culture", kind: "area", max: 2000 },
  { key: "colourMeanings", label: "Colour meanings", group: "Culture", kind: "area", max: 2000 },
  { key: "traditionalContext", label: "Traditional context", group: "Culture", kind: "area", max: 2000 },
  { key: "impactStory", label: "Impact story", group: "Impact", kind: "area", max: 3000 }
];

export type StoryValues = Partial<Record<string, string | number | null>>;

/** Trims, caps length, turns blanks into null and validates the video link and years. */
export function cleanStoryInput(raw: Record<string, unknown>): { values: StoryValues; errors: string[] } {
  const values: StoryValues = {};
  const errors: string[] = [];
  for (const f of STORY_FIELDS) {
    const s = String(raw[f.key] ?? "").trim();
    if (!s) { values[f.key] = null; continue; }
    if (f.kind === "number") {
      const n = Number(s);
      if (!Number.isFinite(n) || n < 0 || n > f.max) { errors.push(`${f.label} must be a number from 0 to ${f.max}.`); values[f.key] = null; }
      else values[f.key] = Math.trunc(n);
      continue;
    }
    if (s.length > f.max) { errors.push(`${f.label} is too long (maximum ${f.max} characters).`); continue; }
    if (f.kind === "url" && !parseVideo(s)) { errors.push(`${f.label}: use a YouTube or Vimeo link, or a direct https .mp4/.webm link.`); values[f.key] = null; continue; }
    values[f.key] = s;
  }
  return { values, errors };
}

export type Video = { kind: "iframe"; src: string } | { kind: "file"; src: string };

/** Only https links to YouTube, Vimeo or a direct video file are accepted. */
export function parseVideo(input: string | null | undefined): Video | null {
  if (!input) return null;
  let u: URL;
  try { u = new URL(input.trim()); } catch { return null; }
  if (u.protocol !== "https:") return null;
  const host = u.hostname.replace(/^www\./, "");
  if (host === "youtu.be") {
    const id = u.pathname.slice(1).split("/")[0];
    return /^[\w-]{11}$/.test(id) ? { kind: "iframe", src: `https://www.youtube-nocookie.com/embed/${id}` } : null;
  }
  if (host === "youtube.com" || host === "m.youtube.com") {
    let id = u.searchParams.get("v");
    const m = u.pathname.match(/^\/(?:embed|shorts)\/([\w-]{11})/);
    if (!id && m) id = m[1];
    return id && /^[\w-]{11}$/.test(id) ? { kind: "iframe", src: `https://www.youtube-nocookie.com/embed/${id}` } : null;
  }
  if (host === "vimeo.com") {
    const m = u.pathname.match(/^\/(\d{5,12})/);
    return m ? { kind: "iframe", src: `https://player.vimeo.com/video/${m[1]}` } : null;
  }
  if (/\.(mp4|webm)$/i.test(u.pathname)) return { kind: "file", src: u.toString() };
  return null;
}

/** Use the administrator's text when there is some, otherwise the stored record's. */
export function pick<T extends string | number | null | undefined>(custom: string | number | null | undefined, fallback: T): string | number | T {
  if (custom === null || custom === undefined || custom === "") return fallback;
  return custom;
}
