/**
 * The passport and the certificate, as plain data.
 *
 * Both documents are rendered by presentational components that take one of these
 * objects, so the public pages and the live preview in the admin editor can
 * never drift apart. Nothing here touches the database.
 */
import { TIERS, WAYS_TO_EARN } from "@/lib/circle";

export type StoryRow = { label: string; unlocked: boolean };
export type RewardState = "earned" | "pending" | null;
export type RewardRow = { label: string; points: number; state: RewardState };

export type PassportDocData = {
  code: string;
  designName: string;
  /** Primary design photograph, if there is one. */
  imageId: string | null;
  collection: string;
  editionNumber: number;
  editionSize: number;
  origin: string;
  artisanName: string;
  community: string;
  /** Dates are pre-formatted so the same data renders the same on server and client. */
  created: string;
  createdLong: string;
  activated: string | null;
  stories: StoryRow[];
  rewards: RewardRow[];
  mrz: [string, string];
  /** The address printed on the certificate, without the scheme. */
  displayUrl: string;
};

/** "Heritage" becomes "Heritage Collection"; "Heritage Collection" is left alone. */
export function collectionLabel(collection: string | null | undefined): string {
  const c = (collection ?? "").trim() || "The";
  return /collection/i.test(c) ? c : `${c} Collection`;
}

/** "Kajiado" becomes "Kajiado Community"; names that already say so are left alone. */
export function communityLabel(name: string): string {
  const n = name.trim();
  return /community/i.test(n) ? n : `${n} Community`;
}

/**
 * The artisan's own "from" line when there is one ("Kajiado County, Rift
 * Valley, Kenya"); otherwise the community's county.
 */
export function originLine(artisanOrigin: string | null | undefined, county: string | null | undefined): string {
  const o = (artisanOrigin ?? "").trim();
  if (o) return /kenya/i.test(o) ? o : `${o}, Kenya`;
  const c = (county ?? "").trim();
  return c ? `${c}, Kenya` : "Kenya";
}

/** Long date for the certificate: "15 February 2026". */
export function longDate(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date);
}

/** Short date for the passport: "15 Feb 2026". */
export function shortDate(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(date);
}

const MRZ_WIDTH = 36;

function mrzText(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, " ")
    .trim();
}

function pad(s: string, width = MRZ_WIDTH): string {
  return (s + "<".repeat(width)).slice(0, width);
}

/**
 * The two machine-readable-style lines at the foot of the passport. They are
 * decoration drawn from the record (maker, code, edition), not a standard
 * machine-readable zone, and carry nothing that is not already on the page.
 */
export function mrzLines(artisanName: string, code: string, editionNumber: number, editionSize: number): [string, string] {
  const name = mrzText(artisanName).split(" ").filter(Boolean).join("<<");
  const line1 = pad(`MKENYAASILI<<${name}`);
  const num = String(Math.max(0, Math.trunc(editionNumber))).padStart(3, "0");
  const size = String(Math.max(0, Math.trunc(editionSize))).padStart(3, "0");
  const id = mrzText(code).replace(/ /g, "");
  const line2 = pad(`${id}<<KEN<${num}<${size}`);
  return [line1, line2];
}

const STORY_LABELS: [key: string, label: string][] = [
  ["welcome", "Welcome Story"],
  ["artisan", "Artisan Story"],
  ["culture", "Cultural Meaning"],
  ["impact", "Community Impact"]
];

/**
 * Which stories this piece has unlocked. The first four come from the
 * `story_unlocks` records written at activation. The video unlocks only when the
 * piece has been activated and an artisan video has actually been added, so the
 * row never promises something the story page cannot show.
 */
export function storyRows(unlocked: ReadonlySet<string>, activated: boolean, hasVideo: boolean): StoryRow[] {
  return [
    ...STORY_LABELS.map(([key, label]) => ({ label, unlocked: unlocked.has(key) })),
    { label: "Artisan Video", unlocked: activated && hasVideo }
  ];
}

const SMALL = new Set(["a", "an", "the", "of", "and"]);
const titleCase = (s: string) =>
  s
    .split(" ")
    .map((w, i) => (i > 0 && SMALL.has(w.toLowerCase()) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");

/**
 * The rewards a piece can lead to. These are the platform's real ways to earn
 * plus the first tier above the starting one. `earned` is the set of labels the
 * owner has actually been paid for, and `points` their total. Anyone else gets
 * `state: null`, so the page shows the list without saying what a stranger's
 * account has done.
 */
export function rewardRows(owner: { earnedLabels: ReadonlySet<string>; points: number } | null): RewardRow[] {
  const rows: RewardRow[] = WAYS_TO_EARN.map((w) => {
    const label = titleCase(w.name);
    return {
      label,
      points: w.points,
      state: owner ? (owner.earnedLabels.has(label) ? "earned" : "pending") : null
    };
  });
  const silver = TIERS.find((t) => t.min > 0);
  if (silver) {
    rows.push({
      label: "Exclusive Access",
      points: silver.min,
      state: owner ? (owner.points >= silver.min ? "earned" : "pending") : null
    });
  }
  return rows;
}
