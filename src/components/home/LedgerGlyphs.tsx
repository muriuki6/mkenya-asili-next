import clsx from "clsx";

/**
 * Solid glyphs for the "follow the money" section. They are drawn here, inline
 * and in `currentColor`, so no icon package is added and each one takes the
 * colour of whatever circle or strip it sits in.
 *
 * Artisan, Platform and Community are the three shares of every sale, so they
 * carry the three marks the section is built around: one maker, the Mkenya
 * Asili "M" struck in beads, and a group of people.
 */

type GlyphProps = { className?: string; size?: number };

function Svg({
  className,
  size = 28,
  children
}: GlyphProps & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={clsx("flex-none", className)}
    >
      {children}
    </svg>
  );
}

/** One maker. */
export function ArtisanGlyph(props: GlyphProps) {
  return (
    <Svg {...props}>
      <circle cx="16" cy="9.6" r="5.4" />
      <path d="M5.8 27.4c0-5.7 4.4-9.4 10.2-9.4s10.2 3.7 10.2 9.4v.6a1 1 0 0 1-1 1H6.800a1 1 0 0 1-1-1v-.6Z" />
    </Svg>
  );
}

/** Several people together. */
export function CommunityGlyph(props: GlyphProps) {
  return (
    <Svg {...props}>
      <circle cx="16" cy="9" r="4.6" />
      <path d="M7.800 26.600c0-5 3.400-8.400 8.200-8.400s8.200 3.400 8.200 8.400v.4a1 1 0 0 1-1 1H8.800a1 1 0 0 1-1-1v-.4Z" />
      <circle cx="5.800" cy="13.200" r="3.300" />
      <path d="M.6 26.200c0-3.700 2.300-6.200 5.400-6.200.9 0 1.700.2 2.400.6-1.500 1.600-2.400 3.700-2.500 6.200v.6H1.600a1 1 0 0 1-1-1v-.2Z" />
      <circle cx="26.200" cy="13.200" r="3.300" />
      <path d="M31.400 26.200c0-3.700-2.300-6.200-5.400-6.200-.9 0-1.700.2-2.400.6 1.500 1.600 2.400 3.700 2.500 6.200v.6h4.300a1 1 0 0 0 1-1v-.2Z" />
    </Svg>
  );
}

/**
 * The Mkenya Asili "M" — the same monogram as the registration seal — struck
 * in beads instead of a line. Bead positions are walked along the M's own
 * outline so the mark stays the seal's, not a lookalike.
 */
const M_POINTS: Array<[number, number]> = [
  [6.2, 25.6],
  [6.2, 7.2],
  [16, 16.6],
  [25.8, 7.2],
  [25.8, 25.6]
];

function beadsAlong(points: Array<[number, number]>, spacing: number) {
  const beads: Array<[number, number]> = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[i + 1];
    const len = Math.hypot(x2 - x1, y2 - y1);
    const n = Math.max(1, Math.round(len / spacing));
    for (let k = i === 0 ? 0 : 1; k <= n; k++) {
      const t = k / n;
      beads.push([x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]);
    }
  }
  return beads;
}

const M_BEADS = beadsAlong(M_POINTS, 3.7);

export function PlatformGlyph(props: GlyphProps) {
  return (
    <Svg {...props}>
      {M_BEADS.map(([x, y], i) => (
        <circle key={i} cx={x.toFixed(2)} cy={y.toFixed(2)} r="1.95" />
      ))}
    </Svg>
  );
}

/** A place. */
export function PinGlyph(props: GlyphProps) {
  return (
    <Svg {...props}>
      <path
        fillRule="evenodd"
        d="M16 1.800c-5.900 0-10.300 4.500-10.300 10.200 0 7.300 8.200 16.100 9.200 17.100a1.600 1.600 0 0 0 2.200 0c1-1 9.200-9.800 9.200-17.100C26.300 6.300 21.900 1.800 16 1.800Zm0 14.200a4.200 4.200 0 1 1 0-8.400 4.200 4.200 0 0 1 0 8.400Z"
      />
    </Svg>
  );
}

/** A bag: pieces leaving to new owners. */
export function BagGlyph(props: GlyphProps) {
  return (
    <Svg {...props}>
      <path
        fillRule="evenodd"
        d="M7.200 10.400h17.600a1.600 1.600 0 0 1 1.600 1.500l1.400 15.200a2.400 2.400 0 0 1-2.400 2.600H6.600a2.400 2.400 0 0 1-2.400-2.600l1.400-15.200a1.600 1.600 0 0 1 1.600-1.500Zm4.300 5.300a1.300 1.300 0 1 0 0-2.600 1.300 1.300 0 0 0 0 2.600Zm9 0a1.300 1.300 0 1 0 0-2.600 1.300 1.300 0 0 0 0 2.600Z"
      />
      <path
        d="M11.200 11V8.400a4.800 4.800 0 0 1 9.600 0V11"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.200"
        strokeLinecap="round"
      />
    </Svg>
  );
}

/** Value rising. */
export function TrendGlyph(props: GlyphProps) {
  return (
    <Svg {...props}>
      <rect x="3" y="19" width="6" height="10" rx="1.200" />
      <rect x="12" y="14" width="6" height="15" rx="1.200" />
      <rect x="21" y="9.500" width="6" height="19.500" rx="1.200" />
      <path
        d="M3.800 12.600 11 7.400l4.600 3.200L24.600 3.600"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.200"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M19.600 3.200h5.600v5.600"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.200"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
