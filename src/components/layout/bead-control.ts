import clsx from "clsx";

/**
 * The control surface for the header's icon cluster.
 *
 * The rule the whole cluster follows: every control is a circle, and a circle
 * stays a circle until you touch it. Nothing here is a rounded rectangle with a
 * border, because five bordered boxes in a row is the single clearest way to
 * make a header read as a dashboard. The circle is the geometry of a single
 * bead, which is what ties the cart, the bell and the account to the mark beside
 * the wordmark.
 */
export function beadControl(dark: boolean, extra?: string) {
  return clsx(
    "relative grid h-11 w-11 flex-none place-items-center rounded-full",
    "transition-colors duration-300 ease-editorial",
    dark
      ? "text-bone/75 hover:bg-bone/12 hover:text-bone"
      : "text-ink/70 hover:bg-ink/8 hover:text-ink",
    extra
  );
}
