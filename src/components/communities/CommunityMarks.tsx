import clsx from "clsx";

/** Line marks for the communities pages, in `currentColor` on a 24 grid. */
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

/** Vibrant communities: a group of people. */
export function GroupMark(p: P) {
  return (
    <Line {...p}>
      <circle cx="12" cy="8" r="3" />
      <path d="M6 19.200c0-3.500 2.700-5.700 6-5.700s6 2.200 6 5.700" />
      <circle cx="5" cy="10" r="2" />
      <path d="M1.600 17.400c0-2.200 1.400-3.700 3.400-3.700" />
      <circle cx="19" cy="10" r="2" />
      <path d="M22.400 17.400c0-2.200-1.400-3.700-3.400-3.700" />
    </Line>
  );
}

/** Shared opportunities: two hands meeting around a spark. */
export function ShareMark(p: P) {
  return (
    <Line {...p}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v10M7 12h10" />
    </Line>
  );
}

/** Sustainable growth: a sprout. */
export function SproutMark(p: P) {
  return (
    <Line {...p}>
      <path d="M12 21v-9" />
      <path d="M12 12c0-3.500-2.500-6-6.500-6 0 3.800 2.500 6 6.500 6Z" />
      <path d="M12 14.500c0-3 2.200-5.500 6.500-5.500 0 3.600-2.600 5.500-6.500 5.500Z" />
    </Line>
  );
}

export function PinMark(p: P) {
  return (
    <Line {...p}>
      <path d="M12 21s7-6.200 7-11.500a7 7 0 0 0-14 0C5 14.800 12 21 12 21Z" />
      <circle cx="12" cy="9.500" r="2.500" />
    </Line>
  );
}

export function SearchMark(p: P) {
  return (
    <Line {...p}>
      <circle cx="11" cy="11" r="6.500" />
      <path d="m16 16 4 4" />
    </Line>
  );
}

export function ArrowMark(p: P) {
  return (
    <Line {...p}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </Line>
  );
}
