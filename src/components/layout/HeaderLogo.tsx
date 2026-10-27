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
      className="group/logo -ml-1 flex min-h-11 shrink-0 items-center gap-3 rounded-[3px] py-1 pr-1"
    >
      <Seal
        tone={tone}
        size={condensed ? 27 : 30}
        className="transition-[width,height] duration-500 ease-editorial"
        ringClassName="origin-center transition-transform duration-[1600ms] ease-editorial group-hover/logo:rotate-[24deg]"
      />

      <span className="flex flex-col">
        <span
          className={clsx(
            "font-display font-semibold leading-none tracking-[-0.01em] transition-all duration-500 ease-editorial",
            condensed ? "text-[1.18rem]" : "text-[1.28rem]",
            tone === "dark" ? "text-bone" : "text-ink"
          )}
        >
          Mkenya Asili
        </span>

        <span
          className={clsx(
            "mt-1 font-mono text-[0.55rem] uppercase leading-none tracking-[0.08em] transition-[letter-spacing,color,opacity] duration-500 ease-editorial",
            "group-hover/logo:tracking-[0.12em] sm:text-xs sm:tracking-[0.19em] sm:group-hover/logo:tracking-[0.235em]",
            tone === "dark" ? "text-brand-tint/85" : "text-brand/80"
          )}
        >
          Kenyan identity, documented
        </span>
      </span>
    </Link>
  );
}
