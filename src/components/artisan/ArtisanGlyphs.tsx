import clsx from "clsx";

/**
 * Line marks for the Become an Artisan page. Drawn inline in `currentColor`
 * (24 grid), so they take the colour of the circle or pill they sit in and no
 * icon package is added.
 */

type P = { className?: string; size?: number };

function Line({ className, size = 26, children }: P & { children: React.ReactNode }) {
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

/** Reach a global audience. */
export function GlobeLine(p: P) {
  return (
    <Line {...p}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3c2.600 2.600 3.900 5.600 3.900 9S14.600 18.400 12 21c-2.600-2.600-3.900-5.600-3.900-9S9.400 5.600 12 3Z" />
    </Line>
  );
}

/** Grow your business: bars climbing to an arrow. */
export function GrowthLine(p: P) {
  return (
    <Line {...p}>
      <path d="M4 20V14M10 20V10M16 20v-4" />
      <path d="m4 8 5-4 4 3 6-5" />
      <path d="M15 2h4v4" />
    </Line>
  );
}

/** Preserve heritage: a heart held in an open hand. */
export function HeritageLine(p: P) {
  return (
    <Line {...p}>
      <path d="M12 12.800c-2.800-1.900-4.200-3.500-4.200-5.200a2.600 2.600 0 0 1 4.200-2 2.600 2.600 0 0 1 4.200 2c0 1.700-1.400 3.300-4.200 5.200Z" />
      <path d="M3 15.500h2.800l3 1.700h4.200c.9 0 1.500.5 1.500 1.200s-.6 1.200-1.500 1.200H10" />
      <path d="m14 18.500 5.200-3a1.300 1.300 0 0 1 1.600 2L15 21.500H8.500L5.800 20" />
    </Line>
  );
}

/** The application form's badge: a page with a pen. */
export function FormLine(p: P) {
  return (
    <Line {...p}>
      <path d="M14 3H7.500A1.500 1.500 0 0 0 6 4.500v15A1.500 1.500 0 0 0 7.500 21h9a1.500 1.500 0 0 0 1.500-1.500V7Z" />
      <path d="M14 3v4h4" />
      <path d="M9 12h6M9 16h4" />
    </Line>
  );
}

export function SendLine(p: P) {
  return (
    <Line {...p}>
      <path d="M21 3 10.500 13.500" />
      <path d="M21 3 14.500 21l-4-7.500L3 9.500Z" />
    </Line>
  );
}

export function ResetLine(p: P) {
  return (
    <Line {...p}>
      <path d="M3.500 12a8.500 8.500 0 1 0 2.600-6.100L3.500 8.500" />
      <path d="M3.500 3.500v5h5" />
    </Line>
  );
}
