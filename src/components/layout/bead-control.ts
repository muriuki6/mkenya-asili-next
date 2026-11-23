import clsx from "clsx";

/**
 * The control surface for the header's icon cluster.
 *
 * Every control is a 44px circle at rest: that is the tap target, and the circle
 * only fills on hover or focus. Nothing in the cluster is a bordered box, so the
 * row reads as one quiet set rather than a toolbar. (The file keeps its old name
 * so existing imports still work.)
 */
export function beadControl(dark: boolean, extra?: string) {
  return clsx(
    "relative grid h-[44px] w-[44px] flex-none place-items-center rounded-full",
    "transition-colors duration-200 ease-editorial",
    dark
      ? "text-bone/85 hover:bg-bone/12 hover:text-bone"
      : "text-ink/75 hover:bg-ink/8 hover:text-ink",
    extra
  );
}
