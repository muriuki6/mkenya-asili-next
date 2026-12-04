import clsx from "clsx";

/**
 * The ring around a person's picture on their passport: two rows of small
 * triangles, the geometry beadwork is built from, closed by a hairline circle.
 *
 * The triangles take their colours from the bracelets the person owns (the same
 * hex values the rest of the site draws them in). With no bracelets yet the ring
 * is drawn in the brand's own red, navy and gold, so it is never empty.
 */
const DEFAULT_PALETTE = ["#B92736", "#0B1533", "#E0A82E"];
const TRIANGLES = 36;

function paletteFrom(colors: string[]) {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const c of colors) {
    const k = c.trim().toLowerCase();
    if (!k || seen.has(k)) continue;
    seen.add(k);
    out.push(c);
    if (out.length === 6) break;
  }
  return out.length ? out : DEFAULT_PALETTE;
}

export function PassportRing({
  colors,
  size = 176,
  label,
  className,
  children
}: {
  colors: string[];
  size?: number;
  /** Exposes the ring to assistive tech; without it the ring is decorative. */
  label?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const palette = paletteFrom(colors);
  const step = 360 / TRIANGLES;

  return (
    <div
      className={clsx("relative flex-none", className)}
      style={{ width: size, height: size }}
      role={label ? "img" : undefined}
      aria-label={label}
    >
      <svg viewBox="0 0 200 200" width={size} height={size} aria-hidden="true" className="absolute inset-0">
        <circle cx="100" cy="100" r="99" fill="#fff" />
        <circle cx="100" cy="100" r="98.2" fill="none" stroke="rgb(185 39 54)" strokeOpacity="0.55" strokeWidth="1.2" />
        {Array.from({ length: TRIANGLES }, (_, i) => (
          <g key={i}>
            <polygon
              points="-5.2,-87 5.2,-87 0,-96"
              fill={palette[i % palette.length]}
              stroke="rgb(0 0 0 / 0.18)"
              strokeWidth="0.5"
              transform={`translate(100 100) rotate(${i * step})`}
            />
            <polygon
              points="-5.2,-87 5.2,-87 0,-78"
              fill={palette[(i + 1) % palette.length]}
              stroke="rgb(0 0 0 / 0.18)"
              strokeWidth="0.5"
              transform={`translate(100 100) rotate(${i * step + step / 2})`}
            />
          </g>
        ))}
        <circle cx="100" cy="100" r="87" fill="none" stroke="rgb(185 39 54)" strokeOpacity="0.35" strokeWidth="0.8" />
      </svg>
      <div className="absolute inset-[17%] overflow-hidden rounded-full bg-brand">{children}</div>
    </div>
  );
}
