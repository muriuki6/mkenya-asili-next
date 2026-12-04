import clsx from "clsx";

/**
 * The small icon set of the legal pages (24 grid, currentColor, round caps),
 * drawn inline so no icon package is added, plus the two hero illustrations.
 */
const PATHS = {
  bead: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 3.5v2.3M12 18.2v2.3M3.500 12h2.300M18.200 12h2.300" />
    </>
  ),
  tag: (
    <>
      <path d="M3.500 12.200V4.500a1 1 0 0 1 1-1h7.700l8.300 8.300a1.300 1.300 0 0 1 0 1.800l-6.400 6.400a1.300 1.300 0 0 1-1.800 0Z" />
      <circle cx="8" cy="8" r="1.400" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="3.700" />
      <path d="M4.500 20.500c.8-3.800 3.700-6 7.500-6s6.700 2.200 7.500 6" />
    </>
  ),
  chat: (
    <>
      <path d="M4 5.500h16a1 1 0 0 1 1 1V16a1 1 0 0 1-1 1h-8l-4.500 3.500V17H4a1 1 0 0 1-1-1V6.500a1 1 0 0 1 1-1Z" />
      <path d="M7.500 10h9M7.500 13h5.500" />
    </>
  ),
  doc: (
    <>
      <path d="M6 3.500h8.500L19 8v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4.500a1 1 0 0 1 1-1Z" />
      <path d="M14.500 3.500V8H19M8.500 12.500h7M8.500 16h5" />
    </>
  ),
  heart: <path d="M12 20.500S3.500 15 3.500 9.200A4.700 4.700 0 0 1 12 6.700a4.700 4.700 0 0 1 8.500 2.500C20.500 15 12 20.500 12 20.500Z" />,
  info: (
    <>
      <circle cx="12" cy="12" r="8.500" />
      <path d="M12 11v5.200M12 7.900v.1" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3 4.500 6v5.500c0 4.600 3.100 8 7.500 9.500 4.400-1.500 7.500-4.900 7.500-9.500V6L12 3Z" />
      <path d="m9 12 2.200 2.200L15.500 10" />
    </>
  ),
  scale: (
    <>
      <path d="M12 4v16M7 20h10M5 7.500h14" />
      <path d="m5 7.500-2.500 6a3 3 0 0 0 5 0Zm14 0-2.500 6a3 3 0 0 0 5 0Z" />
    </>
  ),
  folder: <path d="M3.500 6.500a1.500 1.500 0 0 1 1.500-1.500h4.200l2 2.300H19a1.500 1.500 0 0 1 1.500 1.500v9a1.500 1.500 0 0 1-1.500 1.500H5a1.500 1.500 0 0 1-1.500-1.500Z" />,
  cog: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3.500v2.200M12 18.300v2.200M3.500 12h2.200M18.300 12h2.200M6 6l1.600 1.600M16.400 16.400 18 18M18 6l-1.600 1.600M7.600 16.400 6 18" />
    </>
  ),
  eye: (
    <>
      <path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  cookie: (
    <>
      <path d="M20.500 12.500A8.500 8.500 0 1 1 11.500 3.500a3.500 3.500 0 0 0 4 4 3.500 3.500 0 0 0 5 5Z" />
      <circle cx="9" cy="10" r="1" />
      <circle cx="14" cy="15" r="1" />
      <circle cx="8.500" cy="15.500" r=".8" />
    </>
  ),
  card: (
    <>
      <rect x="3" y="5.500" width="18" height="13" rx="2.500" />
      <path d="M3 10h18M7 15h3" />
    </>
  ),
  sliders: (
    <>
      <path d="M4 7h8M18 7h2M4 17h2M12 17h8" />
      <circle cx="15" cy="7" r="2.300" />
      <circle cx="9" cy="17" r="2.300" />
    </>
  ),
  refresh: (
    <>
      <path d="M19.500 8A8 8 0 0 0 5 9.500M4.500 16A8 8 0 0 0 19 14.500" />
      <path d="M19.500 3.500V8H15M4.500 20.500V16H9" />
    </>
  ),
  building: (
    <>
      <path d="M5 20.500V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v15.500M15 10h3a1 1 0 0 1 1 1v9.500M3.500 20.500h17" />
      <path d="M8.500 8h3M8.500 12h3M8.500 16h3" />
    </>
  ),
  box: (
    <>
      <path d="M12 3 4 7v10l8 4 8-4V7l-8-4Z" />
      <path d="m4 7 8 4 8-4M12 11v10" />
    </>
  ),
  pulse: <path d="M3 12h4l2.500-6 4 12 2.500-6H21" />,
  clipboard: (
    <>
      <rect x="5" y="4.500" width="14" height="16.500" rx="2" />
      <path d="M9 4.500V3.800A.8.8 0 0 1 9.800 3h4.400a.8.8 0 0 1 .8.8v.7M8.500 11h7M8.500 15h5" />
    </>
  ),
  server: (
    <>
      <rect x="3.500" y="4.500" width="17" height="6" rx="1.500" />
      <rect x="3.500" y="13.500" width="17" height="6" rx="1.500" />
      <path d="M7 7.500h.1M7 16.500h.1" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.500" />
      <path d="M12 7.500V12l3 2" />
    </>
  )
} as const;

export type LegalIconName = keyof typeof PATHS;

export function LegalIcon({ name, size = 24, className }: { name: LegalIconName; size?: number; className?: string }) {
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
      {PATHS[name]}
    </svg>
  );
}

/** A ring of beads, used to frame the hero illustrations. */
function BeadRing({ cx, cy, r, n, size = 3 }: { cx: number; cy: number; r: number; n: number; size?: number }) {
  return (
    <g fill="rgb(var(--brand-rgb))">
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2;
        return <circle key={i} cx={cx + r * Math.cos(a)} cy={cy + r * Math.sin(a)} r={size} opacity={0.35 + 0.65 * ((i % 3) / 2)} />;
      })}
    </g>
  );
}

/** Hero illustration: a sheet of terms with a check, ringed by beads. */
export function TermsArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 280 190" role="img" aria-label="" aria-hidden="true" className={className}>
      <circle cx="140" cy="95" r="84" fill="rgb(var(--brand-rgb) / 0.07)" />
      <BeadRing cx={140} cy={95} r={84} n={36} />
      <g transform="rotate(-6 140 95)">
        <rect x="96" y="40" width="88" height="112" rx="10" fill="#fff" stroke="rgb(var(--brand-rgb))" strokeWidth="2.4" />
        <path d="M110 66h60M110 82h60M110 98h40" stroke="rgb(var(--hair-rgb) / 0.45)" strokeWidth="4" strokeLinecap="round" />
        <circle cx="160" cy="128" r="15" fill="rgb(var(--brand-rgb))" />
        <path d="m153 128 5 5 9-10" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** Hero illustration: a shield with a lock in front of a sheet, ringed by beads. */
export function PrivacyArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 280 190" role="img" aria-label="" aria-hidden="true" className={className}>
      <circle cx="140" cy="95" r="84" fill="rgb(var(--brand-rgb) / 0.07)" />
      <BeadRing cx={140} cy={95} r={84} n={36} />
      <rect x="88" y="52" width="74" height="96" rx="9" fill="#fff" stroke="rgb(var(--hair-rgb) / 0.35)" strokeWidth="2" transform="rotate(-8 125 100)" />
      <path d="M102 80h44M102 94h44M102 108h28" stroke="rgb(var(--hair-rgb) / 0.3)" strokeWidth="4" strokeLinecap="round" transform="rotate(-8 125 100)" />
      <path d="M170 44 128 60v38c0 30 18 52 42 62 24-10 42-32 42-62V60Z" transform="translate(-6 -6)" fill="rgb(var(--brand-rgb))" />
      <g transform="translate(-6 -6)" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
        <rect x="156" y="98" width="28" height="22" rx="4" fill="#fff" stroke="none" />
        <path d="M162 98V92a8 8 0 0 1 16 0v6" />
      </g>
      <circle cx="164" cy="109" r="2.600" fill="rgb(var(--brand-rgb))" />
    </svg>
  );
}
