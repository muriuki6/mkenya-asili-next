import clsx from "clsx";

/**
 * Line marks for the Asili Circle page and its homepage teaser. Drawn inline in
 * `currentColor` (24 grid, 1.7 stroke), so they take the colour of the circle
 * they sit in and no icon package is added.
 */

type P = { className?: string; size?: number };

function Line({ className, size = 24, children }: P & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={clsx("flex-none", className)}
    >
      {children}
    </svg>
  );
}

/** Joining: a wrapped gift. */
export function GiftLine(p: P) {
  return (
    <Line {...p}>
      <rect x="3.5" y="8" width="17" height="4" rx="1" />
      <path d="M5 12v7.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V12" />
      <path d="M12 8v13" />
      <path d="M12 8H8.2a2.2 2.2 0 1 1 0-4.4C10.2 3.6 12 5.5 12 8Z" />
      <path d="M12 8h3.8a2.2 2.2 0 1 0 0-4.4C13.8 3.6 12 5.5 12 8Z" />
    </Line>
  );
}

/** Cultural stories and artisan features: a museum front. */
export function LandmarkLine(p: P) {
  return (
    <Line {...p}>
      <path d="M3 9.5 12 4l9 5.5H3Z" />
      <path d="M5.5 12.5v5M10 12.5v5M14 12.5v5M18.5 12.5v5" />
      <path d="M3.5 20.5h17" />
    </Line>
  );
}

/** Product launches and limited editions. */
export function TagLine(p: P) {
  return (
    <Line {...p}>
      <path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1 1 0 0 1 0 1.4l-7.2 7.2a1 1 0 0 1-1.4 0Z" />
      <circle cx="8" cy="8" r="1.4" />
    </Line>
  );
}

/** Events, experiences and travel connections. */
export function CalendarLine(p: P) {
  return (
    <Line {...p}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </Line>
  );
}

/** Rewards and behind-the-scenes content. */
export function StarLine(p: P) {
  return (
    <Line {...p}>
      <path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9 6.8 19.7l1-5.9L3.5 9.7l5.9-.8Z" />
    </Line>
  );
}

/** First tap: a bracelet answering with a contactless wave. */
export function TapLine(p: P) {
  return (
    <Line {...p}>
      <circle cx="5.5" cy="12" r="1.7" />
      <path d="M9.5 8.5a5 5 0 0 1 0 7" />
      <path d="M13 5.5a9 9 0 0 1 0 13" />
      <path d="M16.5 3a13 13 0 0 1 0 18" />
    </Line>
  );
}

/** Share your story: three points joined. */
export function ShareLine(p: P) {
  return (
    <Line {...p}>
      <circle cx="18" cy="5.5" r="2.5" />
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="18" cy="18.5" r="2.5" />
      <path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1" />
    </Line>
  );
}

/** Refer a friend: a person and a plus. */
export function UserPlusLine(p: P) {
  return (
    <Line {...p}>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 19.5c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" />
      <path d="M18 8v6M15 11h6" />
    </Line>
  );
}

/** A record: a page with lines. */
export function RecordLine(p: P) {
  return (
    <Line {...p}>
      <path d="M14 3H7.5A1.5 1.5 0 0 0 6 4.5v15A1.5 1.5 0 0 0 7.5 21h9a1.5 1.5 0 0 0 1.5-1.5V7Z" />
      <path d="M14 3v4h4" />
      <path d="M9 12h6M9 16h4" />
    </Line>
  );
}

/** Held against your account: a padlock. */
export function LockLine(p: P) {
  return (
    <Line {...p}>
      <rect x="5" y="10.5" width="14" height="10" rx="2" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </Line>
  );
}

/** Early access: a ticket. */
export function TicketLine(p: P) {
  return (
    <Line {...p}>
      <path d="M3.5 9V7A1.5 1.5 0 0 1 5 5.5h14A1.5 1.5 0 0 1 20.5 7v2a2.5 2.5 0 0 0 0 5v3a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 17v-3a2.5 2.5 0 0 0 0-5Z" />
      <path d="M14.5 5.5v13" strokeDasharray="1.5 2.5" />
    </Line>
  );
}

/** Not for sale: a tag, struck through. */
export function NoSaleLine(p: P) {
  return (
    <Line {...p}>
      <path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1 1 0 0 1 0 1.4l-7.2 7.2a1 1 0 0 1-1.4 0Z" />
      <path d="M4 4l16 16" />
    </Line>
  );
}

/** Four tiers: stacked layers. */
export function LayersLine(p: P) {
  return (
    <Line {...p}>
      <path d="m12 3.5 8.5 4.5-8.5 4.5L3.5 8Z" />
      <path d="m3.5 12 8.5 4.5 8.5-4.5" />
      <path d="m3.5 16 8.5 4.5 8.5-4.5" />
    </Line>
  );
}

/** No fee: a coin, crossed out. */
export function NoFeeLine(p: P) {
  return (
    <Line {...p}>
      <circle cx="12" cy="12" r="9" />
      <path d="M5.6 18.4 18.4 5.6" />
    </Line>
  );
}

/** Leave any time: a door and an arrow out. */
export function DoorOutLine(p: P) {
  return (
    <Line {...p}>
      <path d="M9.5 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3.5" />
      <path d="m16 8 4 4-4 4M20 12H10" />
    </Line>
  );
}

export function CheckLine(p: P) {
  return (
    <Line {...p}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </Line>
  );
}

export function ChevronRightLine(p: P) {
  return (
    <Line {...p}>
      <path d="m9 6 6 6-6 6" />
    </Line>
  );
}

export function InfoLine(p: P) {
  return (
    <Line {...p}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.5M12 7.8v.1" />
    </Line>
  );
}

/**
 * A tier's emblem: a medallion of bead rings, one more ring for each step up.
 * Bronze, silver and gold take a muted metal; Heritage takes the brand crimson.
 */
const TONES: Record<string, string> = {
  Bronze: "#A6693D",
  Silver: "#7E8791",
  Gold: "#B58A1E",
  Heritage: "rgb(var(--brand-deep-rgb))"
};

export function TierEmblem({ name, rings, size = 56, className }: { name: string; rings: number; size?: number; className?: string }) {
  const tone = TONES[name] ?? "rgb(var(--brand-rgb))";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 56 56"
      aria-hidden="true"
      focusable="false"
      className={clsx("flex-none", className)}
      style={{ color: tone }}
    >
      <circle cx="28" cy="28" r="27" fill="currentColor" fillOpacity="0.1" />
      <circle cx="28" cy="28" r="26" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.2" />
      {Array.from({ length: rings }, (_, i) => (
        <circle
          key={i}
          cx="28"
          cy="28"
          r={8 + i * 4.6}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeDasharray={`0.1 ${(2 * Math.PI * (8 + i * 4.6)) / Math.round((2 * Math.PI * (8 + i * 4.6)) / 5.2) - 0.1}`}
        />
      ))}
      <circle cx="28" cy="28" r="3.6" fill="currentColor" />
    </svg>
  );
}
