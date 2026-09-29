import clsx from "clsx";

/**
 * Status chip. Flat and square — the identity is editorial, so no stadium
 * pills and no shadows.
 *
 * The tone names are legacy (`green`, `blue`, …) but the rendered palette is
 * the new one: there is no blue in this system, so `blue` reads as a neutral
 * "in progress" and `muted` as secondary text.
 */
type Tone = "green" | "gold" | "red" | "muted" | "blue";

const tones: Record<Tone, string> = {
  green: "border-moss/30 bg-moss/5 text-moss",
  gold: "border-ochre-deep/25 bg-ochre-deep/5 text-ochre-deep",
  red: "border-clay/30 bg-clay/5 text-clay",
  muted: "border-ink/20 text-stone",
  blue: "border-ink/25 bg-ink/[0.04] text-ink"
};

export function Badge({
  tone = "muted",
  children,
  className
}: {
  tone?: Tone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={clsx(
        "inline-flex items-center border px-2.5 py-1 font-mono text-label uppercase tracking-wider",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
