import clsx from "clsx";

/** The white card of the Circle page: generous radius, a hairline ring, a soft lift. */
export const CARD =
  "rounded-[1.75rem] bg-white ring-1 ring-brand/10 shadow-[0_30px_70px_-40px_rgb(var(--hair-rgb)/0.55)]";

/** An eyebrow with a rule on one side (or both, centred). The rules drop out on the narrowest screens. */
export function FlankedEyebrow({ children, centered = false }: { children: React.ReactNode; centered?: boolean }) {
  return (
    <p className={clsx("eyebrow flex items-center gap-3 sm:gap-4", centered && "justify-center")}>
      <span aria-hidden="true" className="h-px w-8 flex-none bg-brand/60 max-[379px]:hidden sm:w-12" />
      <span className="min-w-0 [overflow-wrap:anywhere]">{children}</span>
      {centered && <span aria-hidden="true" className="h-px w-8 flex-none bg-brand/60 max-[379px]:hidden sm:w-12" />}
    </p>
  );
}

/** A quiet hairline with a bead at its centre, used between sections instead of empty space. */
export function CircleDivider() {
  return (
    <div aria-hidden="true" className="shell">
      <div className="flex items-center gap-4">
        <span className="h-px flex-1 bg-gradient-to-r from-transparent to-brand/20" />
        <span className="h-1.5 w-1.5 flex-none rounded-full bg-brand/50" />
        <span className="h-px flex-1 bg-gradient-to-l from-transparent to-brand/20" />
      </div>
    </div>
  );
}

/**
 * The submit twin of `PillCta`: the same crimson pill and round arrow, but a
 * button, for the form that joins the Circle.
 */
export function JoinPill({ children }: { children: React.ReactNode }) {
  return (
    <button
      type="submit"
      className="group/pill inline-flex min-h-[52px] max-w-full items-center gap-[12px] rounded-full bg-brand py-2 pl-[24px] pr-[10px] text-[1.0625rem] font-medium text-bone shadow-[0_14px_28px_-14px_rgb(var(--brand-deep-rgb)/0.75)] transition-colors duration-200 hover:bg-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-2 active:translate-y-px"
    >
      <span className="min-w-0 leading-tight">{children}</span>
      <span
        aria-hidden="true"
        className="grid h-9 w-9 flex-none place-items-center rounded-full bg-bone text-brand transition-transform duration-200 group-hover/pill:translate-x-0.5"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </span>
    </button>
  );
}
