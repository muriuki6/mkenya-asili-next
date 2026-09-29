import clsx from "clsx";
import { beadHex, UNKNOWN_BEAD } from "@/lib/bead-colors";

/**
 * A bracelet, drawn.
 *
 * The old "Swatch" was a flat conic gradient standing in for a product photo.
 * This is a real object instead: a strand of beads rendered from the piece's
 * own seeded bead colours, in their documented order, with a cord running
 * through them.
 *
 * It is drawn rather than photographed on purpose. The platform's own rule is
 * never to present fabricated photography as a specific artisan's work, and
 * these are one-off pieces — so the honest representation is a diagram of the
 * actual colourway, not a stock photo pretending to be the object.
 *
 * This is the flat colourway diagram used on cards and detail pages. The
 * homepage's interactive object is the WebGL bracelet in
 * `src/lib/bracelet/engine.ts`; the two share one colour registry so a piece
 * reads identically in both.
 */

const UNKNOWN = UNKNOWN_BEAD;

function colourFor(name: string) {
  return beadHex(name);
}

export function Swatch({
  colors,
  size = 48,
  beads = 24,
  label,
  className
}: {
  /** Comma-separated bead colour names, e.g. "red, white, green". */
  colors: string;
  size?: number;
  /** How many beads in the strand. */
  beads?: number;
  /** When provided the strand is exposed to assistive tech instead of hidden. */
  label?: string;
  className?: string;
}) {
  const stops = colors
    .split(",")
    .map(colourFor)
    .filter(Boolean);
  const cycle = stops.length ? stops : [UNKNOWN];

  const R = 44;
  const r = 44 * 0 + 7.6;
  const cx = 60;
  const cy = 60;

  const dots = Array.from({ length: beads }, (_, i) => {
    // Start at the top and walk clockwise.
    const a = (i / beads) * Math.PI * 2 - Math.PI / 2;
    return {
      x: cx + R * Math.cos(a),
      y: cy + R * Math.sin(a),
      fill: cycle[i % cycle.length]
    };
  });

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className={clsx("flex-none overflow-visible", className)}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {/* the cord */}
      <circle
        cx={cx}
        cy={cy}
        r={R}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.4}
        className="text-ink/25"
      />
      {dots.map((d, i) => (
        <g key={i}>
          <circle cx={d.x} cy={d.y} r={r} fill={d.fill} />
          {/* rim + highlight give the bead volume without a gradient per bead */}
          <circle
            cx={d.x}
            cy={d.y}
            r={r}
            fill="none"
            stroke="rgb(0 0 0 / 0.22)"
            strokeWidth={1}
          />
          <circle
            cx={d.x - r * 0.3}
            cy={d.y - r * 0.34}
            r={r * 0.26}
            fill="#fff"
            opacity={0.34}
          />
        </g>
      ))}
    </svg>
  );
}
