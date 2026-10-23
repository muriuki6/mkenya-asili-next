/** Pure helpers for the account area. No database, no framework. */

const TIER_FLOORS: Record<number, number> = { 500: 0, 1000: 500, 2000: 1000 };

/** How far through the current tier a points total is, 0..1, and what is left. */
export function tierProgress(points: number, next: number | null) {
  if (next === null) return { fraction: 1, remaining: 0 };
  const floor = TIER_FLOORS[next] ?? 0;
  const fraction = Math.min(1, Math.max(0, (points - floor) / (next - floor)));
  return { fraction, remaining: Math.max(0, next - points) };
}

export type CompletenessInput = {
  avatarUrl?: string | null;
  bio?: string | null;
  handle?: string | null;
  phone?: string | null;
  location?: string | null;
};

export type CompletenessStep = { key: string; label: string; prompt: string; done: boolean };

/** Five things that make a passport feel like someone's. Each is worth a fifth. */
export function profileCompleteness(p: CompletenessInput) {
  const steps: CompletenessStep[] = [
    { key: "avatar", label: "Photo", prompt: "Add a photo", done: Boolean(p.avatarUrl) },
    { key: "bio", label: "Story", prompt: "Write your story", done: Boolean(p.bio?.trim()) },
    { key: "handle", label: "Handle", prompt: "Choose a handle", done: Boolean(p.handle) },
    { key: "phone", label: "Phone", prompt: "Add a phone number", done: Boolean(p.phone) },
    { key: "location", label: "Place", prompt: "Say where you are", done: Boolean(p.location?.trim()) }
  ];
  const doneCount = steps.filter((s) => s.done).length;
  return { steps, percent: Math.round((doneCount / steps.length) * 100) };
}

/** Normalise a Kenyan (or international) phone number. Returns null if invalid. */
export function normalizePhone(raw: string): string | null {
  const cleaned = raw.replace(/[\s().-]/g, "");
  if (/^0[17]\d{8}$/.test(cleaned)) return `+254${cleaned.slice(1)}`;
  if (/^254[17]\d{8}$/.test(cleaned)) return `+${cleaned}`;
  if (/^\+\d{9,15}$/.test(cleaned)) return cleaned;
  return null;
}

export const RESERVED_HANDLES = new Set([
  "admin", "account", "api", "login", "register", "shop", "cart", "checkout", "circle",
  "journal", "impact", "passports", "communities", "bracelet", "artisan", "u", "support", "asili"
]);

export const HANDLE_PATTERN = /^[a-z0-9](?:[a-z0-9-]{1,28})[a-z0-9]$/;

/** Machine-readable-zone style line, purely decorative on the passport card. */
export function mrzLines(name: string, passportNo: string, width = 44): [string, string] {
  const clean = (s: string) => s.toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Z0-9]+/g, "<");
  const parts = name.trim().split(/\s+/);
  const surname = clean(parts.length > 1 ? parts[parts.length - 1] : parts[0]);
  const given = clean(parts.length > 1 ? parts.slice(0, -1).join(" ") : "");
  const l1 = `P<KEN${surname}<<${given}`.slice(0, width).padEnd(width, "<");
  const l2 = `${passportNo.replace(/-/g, "")}<<KEN`.slice(0, width).padEnd(width, "<");
  return [l1, l2];
}
