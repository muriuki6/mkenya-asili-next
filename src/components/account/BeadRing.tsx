import clsx from "clsx";
import { RING_SLOTS } from "@/lib/bead-ring";

/**
 * The passport ring.
 *
 * A circle of beads with the person's picture (or initial) in the middle.
 * Filled beads are the colours of the bracelets they own, in order; empty
 * slots are drawn hollow, so the ring visibly fills as a collection grows.
 * Colour comes from the same registry as every bracelet on the site.
 */
export function BeadRing({
  beads,
  size = 176,
  slots = RING_SLOTS,
  label,
  className,
  children
}: {
  beads: string[];
  size?: number;
  slots?: number;
  /** Exposes the ring to assistive tech, e.g. "3 bracelets owned". */
  label?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const C = 100;
  const R = 88;
  const r = 7.4;

  return (
    <div
      className={clsx("relative flex-none", className)}
      style={{ width: size, height: size }}
      role={label ? "img" : undefined}
      aria-label={label}
    >
      <svg viewBox="0 0 200 200" width={size} height={size} aria-hidden="true" className="absolute inset-0 overflow-visible">
        <circle cx={C} cy={C} r={R} fill="none" stroke="currentColor" strokeOpacity={0.22} strokeWidth={1.2} />
        {Array.from({ length: slots }, (_, i) => {
          const a = (i / slots) * Math.PI * 2 - Math.PI / 2;
          const x = C + R * Math.cos(a);
          const y = C + R * Math.sin(a);
          const fill = beads[i];
          if (!fill) {
            return <circle key={i} cx={x} cy={y} r={r - 1} fill="none" stroke="currentColor" strokeOpacity={0.3} strokeWidth={1} />;
          }
          return (
            <g key={i}>
              <circle cx={x} cy={y} r={r} fill={fill} />
              <circle cx={x} cy={y} r={r} fill="none" stroke="rgb(0 0 0 / 0.28)" strokeWidth={1} />
              <circle cx={x - r * 0.3} cy={y - r * 0.34} r={r * 0.26} fill="#fff" opacity={0.34} />
            </g>
          );
        })}
      </svg>
      <div className="absolute inset-[17%] grid place-items-center overflow-hidden rounded-full">{children}</div>
    </div>
  );
}

/** Picture, or the first letter of their name when they have none. */
export function AvatarFace({ src, name, textClass = "text-4xl" }: { src: string | null; name: string; textClass?: string }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" className="h-full w-full object-cover" />;
  }
  const initial = name.trim().charAt(0).toUpperCase() || "·";
  return (
    <span className={clsx("grid h-full w-full place-items-center bg-bone/10 font-display", textClass)} aria-hidden="true">
      {initial}
    </span>
  );
}
