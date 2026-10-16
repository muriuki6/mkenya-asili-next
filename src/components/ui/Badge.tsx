import clsx from "clsx";

/**
 * Status chip. Flat and square — the identity is editorial, so no stadium
 * pills and no shadows.
 *
 * Four tones, because the palette is red, black and neutrals and a fifth
 * colour does not exist here:
 *   `brand`  the red — active, live, paid, verified
 *   `ink`    black — in review, waiting, a state that is held not lost
 *   `danger` deep red — cancelled, out of stock, disabled
 *   `quiet`  grey — everything that is simply informational
 */
type Tone = "brand" | "ink" | "danger" | "quiet";

const tones: Record<Tone, string> = {
  brand: "border-brand/30 bg-brand/5 text-brand",
  ink: "border-ink/30 bg-ink/[0.04] text-ink",
  danger: "border-danger/30 bg-danger/5 text-danger",
  quiet: "border-ink/20 text-stone"
};

export function Badge({
  tone = "quiet",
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
