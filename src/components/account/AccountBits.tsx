import clsx from "clsx";

/**
 * Shared pieces of the account pages: the white card, the red-barred page
 * heading, the pill buttons, and the small line-icon set. Nothing here knows
 * about data; the pages hand it in.
 */

/** A white card on the white page: hairline ring, soft shadow, round corners. */
export const ACARD =
  "rounded-[1.25rem] bg-white ring-1 ring-brand/10 shadow-[0_22px_48px_-34px_rgb(var(--hair-rgb)/0.5)]";

export const PILL_SOLID =
  "inline-flex min-h-[44px] max-w-full items-center justify-center gap-2 rounded-full bg-brand px-5 py-2 text-[0.9375rem] font-medium text-bone shadow-[0_12px_24px_-14px_rgb(var(--brand-deep-rgb)/0.8)] transition-colors duration-200 hover:bg-brand-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60";

export const PILL_OUTLINE =
  "inline-flex min-h-[44px] max-w-full items-center justify-center gap-2 rounded-full border-[1.5px] border-brand bg-white px-5 py-2 text-[0.9375rem] font-medium text-brand-deep transition-colors duration-200 hover:bg-brand-tint/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60";

/** Red hairline + mono eyebrow, the page title, one line under it. */
export function AccountHeading({
  eyebrow,
  title,
  lede,
  right,
  className
}: {
  eyebrow?: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  right?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={clsx("flex flex-wrap items-end justify-between gap-x-6 gap-y-3", className)}>
      <div className="min-w-0">
        {eyebrow && (
          <p className="flex items-center gap-3 font-mono text-label uppercase tracking-wider text-brand-deep">
            <span aria-hidden="true" className="h-px w-8 flex-none bg-brand/60 max-[379px]:hidden sm:w-12" />
            <span className="min-w-0 [overflow-wrap:anywhere]">{eyebrow}</span>
          </p>
        )}
        <h1 className="mt-2 [overflow-wrap:anywhere] font-display text-[clamp(1.9rem,1.3rem+2.6vw,3.6rem)] font-bold leading-[1.05] tracking-[-0.01em] text-ink">
          {title}
        </h1>
        {lede && <p className="mt-2 text-[1.0625rem] leading-snug text-stone">{lede}</p>}
      </div>
      {right}
    </header>
  );
}

const P = {
  grid: (
    <>
      <rect x="3.500" y="3.500" width="7" height="7" rx="1.600" />
      <rect x="13.500" y="3.500" width="7" height="7" rx="1.600" />
      <rect x="3.500" y="13.500" width="7" height="7" rx="1.600" />
      <rect x="13.500" y="13.500" width="7" height="7" rx="1.600" />
    </>
  ),
  bag: (
    <>
      <path d="M5 8.500h14l-1 11.500H6Z" />
      <path d="M9 8.500V7a3 3 0 0 1 6 0v1.500" />
    </>
  ),
  heart: <path d="M12 20.500S3.500 15 3.500 9.200A4.700 4.700 0 0 1 12 6.700a4.700 4.700 0 0 1 8.500 2.500C20.500 15 12 20.500 12 20.500Z" />,
  bell: (
    <>
      <path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 2h-15Z" />
      <path d="M10 21h4" />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3.500v2.200M12 18.300v2.200M3.500 12h2.200M18.300 12h2.200M6 6l1.600 1.600M16.400 16.400 18 18M18 6l-1.600 1.600M7.600 16.400 6 18" />
    </>
  ),
  star: <path d="m12 3.800 2.600 5.400 5.900.8-4.300 4.100 1 5.800L12 17.100 6.800 20l1-5.800L3.500 10l5.900-.8Z" />,
  crown: (
    <>
      <path d="m3.500 8 4.300 4 4.200-6.500L16.200 12 20.500 8l-1.600 10.500H5.100Z" />
      <path d="M5.500 20.500h13" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3 4.500 6v5.500c0 4.600 3.100 8 7.500 9.500 4.400-1.500 7.500-4.900 7.500-9.500V6L12 3Z" />
      <path d="m9 12 2.200 2.200L15.500 10" />
    </>
  ),
  cart: (
    <>
      <path d="M3 4h2.500l2.200 11h10.300l2-8H6.800" />
      <circle cx="9.500" cy="19.500" r="1.400" />
      <circle cx="17" cy="19.500" r="1.400" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s7-6.200 7-11.500a7 7 0 0 0-14 0C5 14.800 12 21 12 21Z" />
      <circle cx="12" cy="9.500" r="2.500" />
    </>
  ),
  box: (
    <>
      <path d="M12 3 4 7v10l8 4 8-4V7l-8-4Z" />
      <path d="m4 7 8 4 8-4M12 11v10" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.500" y="5" width="17" height="15.500" rx="2.500" />
      <path d="M3.500 10h17M8 3v4M16 3v4" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.500" />
      <path d="M12 7.500V12l3 2" />
    </>
  ),
  check: (
    <>
      <circle cx="12" cy="12" r="8.500" />
      <path d="m8.200 12.300 2.600 2.600 5-5.400" />
    </>
  ),
  search: (
    <>
      <circle cx="10.500" cy="10.500" r="6.500" />
      <path d="m15.500 15.500 5 5" />
    </>
  ),
  trash: (
    <>
      <path d="M4.500 7h15M9.500 7V4.500h5V7M6.500 7l.8 12.500h9.400L17.500 7" />
      <path d="M10 11v5.500M14 11v5.500" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="3.700" />
      <path d="M4.500 20.500c.8-3.800 3.700-6 7.500-6s6.700 2.200 7.500 6" />
    </>
  ),
  pencil: (
    <>
      <path d="M4 20l1-4.200L16.500 4.300a2 2 0 0 1 2.800 0l.4.400a2 2 0 0 1 0 2.800L8.200 19Z" />
      <path d="m14.500 6.500 3 3" />
    </>
  ),
  passport: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <circle cx="12" cy="10.500" r="3" />
      <path d="M9 17h6" />
    </>
  ),
  list: <path d="M5 7h14M5 12h14M5 17h14" />,
  gift: (
    <>
      <rect x="3.500" y="8.500" width="17" height="4" rx="1" />
      <path d="M5 12.500V20h14v-7.500M12 8.500V20" />
      <path d="M12 8.500C10 8.500 8 7.600 8 6a2 2 0 0 1 4 0 2 2 0 0 1 4 0c0 1.600-2 2.500-4 2.500Z" />
    </>
  ),
  people: (
    <>
      <circle cx="9" cy="8.500" r="3" />
      <path d="M3 19.500c.4-3.100 2.900-5 6-5s5.600 1.900 6 5" />
      <path d="M16 5.800a3 3 0 0 1 0 5.400M17.500 14.800c1.700.6 3.100 2.200 3.500 4.700" />
    </>
  ),
  logout: (
    <>
      <path d="M10 4.500H6.500A2 2 0 0 0 4.500 6.500v11a2 2 0 0 0 2 2H10" />
      <path d="M9 12h11m-3.500-3.500L20 12l-3.500 3.500" />
    </>
  ),
  tag: (
    <>
      <path d="M3.500 12.200V4.500a1 1 0 0 1 1-1h7.700l8.300 8.300a1.400 1.400 0 0 1 0 2L14 19.800a1.400 1.400 0 0 1-2 0Z" />
      <circle cx="8" cy="8" r="1.300" />
    </>
  ),
  circleCheck: (
    <>
      <circle cx="12" cy="12" r="8.500" />
      <path d="m8.500 12.200 2.500 2.500 4.500-5" />
    </>
  ),
  chevron: <path d="m9 5 7 7-7 7" />,
  arrow: <path d="M4 12h15m-5-5.500 5.500 5.500-5.500 5.500" />,
  globe: (
    <>
      <circle cx="12" cy="12" r="8.500" />
      <path d="M3.500 12h17M12 3.500c2.600 2.500 3.800 5.300 3.800 8.500s-1.200 6-3.800 8.500c-2.600-2.500-3.800-5.300-3.800-8.500S9.400 6 12 3.500Z" />
    </>
  )
} as const;

export type AIconName = keyof typeof P;

export function AIcon({ name, size = 20, className, strokeWidth = 1.8 }: { name: AIconName; size?: number; className?: string; strokeWidth?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={clsx("flex-none", className)}
    >
      {P[name]}
    </svg>
  );
}

/** A pink round badge holding an icon. */
export function IconBadge({ name, size = 48, iconSize = 22, className }: { name: AIconName; size?: number; iconSize?: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={clsx("grid flex-none place-items-center rounded-full bg-brand-tint/60 text-brand", className)}
      style={{ width: size, height: size }}
    >
      <AIcon name={name} size={iconSize} />
    </span>
  );
}
