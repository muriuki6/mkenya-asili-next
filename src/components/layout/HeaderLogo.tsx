import Link from "next/link";
import clsx from "clsx";
import { Seal } from "@/components/ui/Seal";

/**
 * The header lockup.
 *
 * The mark is not restyled — the registration seal is the brand, and replacing
 * or redrawing it here would undo the argument made on the certificate. What
 * changes is how it behaves: the ring of beads turns a few degrees on hover,
 * the way a bracelet turns on a wrist, while the enclosing circle and the
 * monogram stay perfectly still. The descriptor opens its letter-spacing by a
 * fraction, the way a stamped line of small type does under a press.
 *
 * Both motions are slow, both are small, and both are skipped entirely when the
 * visitor has asked for reduced motion.
 */
export function HeaderLogo({
  tone = "light",
  condensed = false
}: {
  tone?: "light" | "dark";
  /** Set once the page has scrolled: the mark takes up slightly less room. */
  condensed?: boolean;
}) {
  return (
    <Link
      href="/"
      aria-label="Mkenya Asili — home"
      className="group/logo -ml-1 flex min-h-[44px] min-w-0 shrink items-center gap-2 rounded-[3px] py-1 pr-1 sm:shrink-0 sm:gap-3"
    >
      <Seal
        tone={tone}
        size={condensed ? 27 : 30}
        className="max-sm:!h-[clamp(26px,8vw,30px)] max-sm:!w-[clamp(26px,8vw,30px)] transition-[width,height] duration-500 ease-editorial"
        ringClassName="origin-center transition-transform duration-[1600ms] ease-editorial group-hover/logo:rotate-[24deg]"
      />

      <span className="flex min-w-0 flex-col">
        <span
          className={clsx(
            "block truncate font-display font-semibold leading-none tracking-[-0.01em] transition-all duration-500 ease-editorial",
            // Sized from the screen width below `sm`, so every phone gets the same lockup
            // and the wordmark never pushes the buttons off the bar.
            condensed
              ? "text-[clamp(16px,5vw,19px)] sm:text-[1.18rem]"
              : "text-[clamp(17px,5.4vw,20.5px)] sm:text-[1.28rem]",
            tone === "dark" ? "text-bone" : "text-ink"
          )}
        >
          Mkenya Asili
        </span>

        <span
          className={clsx(
            "mt-1 font-mono text-xs uppercase leading-none transition-[letter-spacing,color,opacity] duration-500 ease-editorial",
            "tracking-[0.19em] group-hover/logo:tracking-[0.235em] max-sm:hidden lg:max-xl:hidden",
            tone === "dark" ? "text-brand-tint/85" : "text-brand/80"
          )}
        >
          Kenyan identity, documented
        </span>
      </span>
    </Link>
  );
}
