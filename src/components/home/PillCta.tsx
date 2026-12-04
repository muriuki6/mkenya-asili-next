import Link from "next/link";
import clsx from "clsx";

/**
 * The crimson pill with a round arrow, used under "The problem", "The loop" and
 * the bracelet record. A real link: `href` may be a page or an in-page anchor.
 * `variant="outline"` is the quieter twin for a second action beside a solid one.
 */
export function PillCta({
  href,
  children,
  variant = "solid"
}: {
  href: string;
  children: React.ReactNode;
  variant?: "solid" | "outline";
}) {
  const outline = variant === "outline";
  return (
    <Link
      href={href}
      className={clsx(
        "group/pill inline-flex min-h-[52px] max-w-full items-center gap-[12px] rounded-full py-2 pl-[24px] pr-[10px] text-[1.0625rem] font-medium transition-colors duration-200",
        outline
          ? "border-2 border-brand bg-white text-brand-deep hover:bg-brand-tint/40"
          : "bg-brand text-bone shadow-[0_14px_28px_-14px_rgb(var(--brand-deep-rgb)/0.75)] hover:bg-brand-deep"
      )}
    >
      <span className="min-w-0 leading-tight">{children}</span>
      <span
        aria-hidden="true"
        className={clsx(
          "grid h-9 w-9 flex-none place-items-center rounded-full transition-transform duration-200 group-hover/pill:translate-x-0.5",
          outline ? "bg-brand text-bone" : "bg-bone text-brand"
        )}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </span>
    </Link>
  );
}
