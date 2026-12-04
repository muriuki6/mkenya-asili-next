import Link from "next/link";
import clsx from "clsx";
import { AIcon } from "@/components/account/AccountBits";

/**
 * The parts the cart and the order-detail pages share: the back link, the page
 * title with its icon, the edition pill, the "Authentic & Verified" pill, the
 * summary card and the checkout reassurance. Only presentation lives here; every
 * figure and word on the pages comes from the cart or the order.
 */

type P = { className?: string; size?: number };

function Mark({ size = 24, className, children }: P & { children: React.ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className={clsx("flex-none", className)}>
      {children}
    </svg>
  );
}

export function DocMark(p: P) {
  return (
    <Mark {...p}>
      <path d="M7 3.500h7.500L19 8v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4.500a1 1 0 0 1 1-1Z" />
      <path d="M14 3.500V8h5M9 12.500h6M9 16h6" />
    </Mark>
  );
}

export function ClipboardMark(p: P) {
  return (
    <Mark {...p}>
      <path d="M9 4.500H7a1 1 0 0 0-1 1V20a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V5.500a1 1 0 0 0-1-1h-2" />
      <rect x="9" y="3" width="6" height="3.500" rx="1" />
      <path d="M9 11h6M9 14.500h6M9 18h3.500" />
    </Mark>
  );
}

export function LockMark(p: P) {
  return (
    <Mark {...p}>
      <rect x="5" y="10.500" width="14" height="10" rx="2" />
      <path d="M8 10.500V8a4 4 0 0 1 8 0v2.500" />
    </Mark>
  );
}

export function TruckMark(p: P) {
  return (
    <Mark {...p}>
      <path d="M3 6.500h11v9H3zM14 10h4l3 3v2.500h-7" />
      <circle cx="7.500" cy="17.500" r="1.800" />
      <circle cx="17" cy="17.500" r="1.800" />
    </Mark>
  );
}

export function TrashMark(p: P) {
  return (
    <Mark {...p}>
      <path d="M4 7h16M9 7V4.500h6V7M6.500 7l.8 12.500a1 1 0 0 0 1 .9h7.400a1 1 0 0 0 1-.9L17.500 7M10 11v6M14 11v6" />
    </Mark>
  );
}

export function BoxMark(p: P) {
  return (
    <Mark {...p}>
      <path d="M12 3 4 7v10l8 4 8-4V7zM4 7l8 4 8-4M12 11v10" />
    </Mark>
  );
}

export function InfoMark(p: P) {
  return (
    <Mark {...p}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.500M12 7.800v.2" />
    </Mark>
  );
}

export function ShieldCheckMark(p: P) {
  return (
    <svg width={p.size ?? 24} height={p.size ?? 24} viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={clsx("flex-none", p.className)}>
      <path d="M12 2.500 4.500 5.500v5.800c0 4.600 3.100 8.600 7.500 10.200 4.400-1.600 7.500-5.600 7.500-10.200V5.500z" fill="currentColor" />
      <path d="m8.500 12.200 2.500 2.500 4.500-4.800" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** "← Continue Shopping" and its kin. */
export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex min-h-[44px] items-center gap-2 text-[0.9375rem] font-medium text-brand transition-colors hover:text-brand-deep">
      <AIcon name="arrow" size={18} className="rotate-180" />
      {children}
    </Link>
  );
}

/** The page title: a pink disc with its icon, the title, one line, a short red rule. */
export function TitleBlock({ icon, title, lede }: { icon: React.ReactNode; title: React.ReactNode; lede: React.ReactNode }) {
  return (
    <div className="flex items-center gap-4 sm:gap-5">
      <span aria-hidden="true" className="grid h-[3.75rem] w-[3.75rem] flex-none place-items-center rounded-full bg-brand-tint/70 text-brand sm:h-[4.5rem] sm:w-[4.5rem]">
        {icon}
      </span>
      <div className="min-w-0">
        <h1 className="font-display text-[clamp(1.9rem,1.3rem+2.4vw,2.9rem)] font-semibold leading-[1.05] tracking-[-0.01em] text-ink [overflow-wrap:anywhere]">
          {title}
        </h1>
        <p className="mt-1.5 text-[1rem] leading-snug text-ink/75 [overflow-wrap:anywhere]">{lede}</p>
        <span aria-hidden="true" className="mt-2 block h-[3px] w-14 max-w-full rounded-full bg-brand" />
      </div>
    </div>
  );
}

export function EditionPill({ code, number, size }: { code: string; number: number; size: number }) {
  return (
    <span className="inline-flex max-w-full items-center rounded-full bg-brand-tint px-3 py-1 font-mono text-[0.75rem] font-medium uppercase leading-none tracking-wide text-brand">
      <span className="min-w-0 truncate">
        {code} &bull; Edition {number}/{size}
      </span>
    </span>
  );
}

export function VerifiedPill() {
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-[#DFF3E4] px-3 py-1.5 text-[0.875rem] font-medium leading-none text-[#1d6b3a]">
      <ShieldCheckMark size={17} className="text-[#2F8F4E]" />
      Authentic &amp; Verified
    </span>
  );
}

/** A one-off piece is always quantity one, so this is a statement, not a stepper. */
export function OneOffPill({ className }: { className?: string }) {
  return (
    <span className={clsx("inline-flex items-center gap-2.5 rounded-xl bg-[#F1F3FB] px-3.5 py-2.5 text-[0.9375rem] text-ink", className)}>
      <BoxMark size={20} className="text-ink/80" />
      <span>
        Quantity: 1 <span aria-hidden="true">&bull;</span> One-off piece
      </span>
    </span>
  );
}

export function SecureNote() {
  return (
    <div className="flex items-center justify-center gap-3 rounded-xl bg-brand-tint/60 px-4 py-3 text-center">
      <ShieldCheckMark size={30} className="text-brand" />
      <p className="text-left">
        <span className="block text-[0.9375rem] font-medium leading-tight text-ink">Secure &amp; Trusted Checkout</span>
        <span className="mt-0.5 block text-[0.8125rem] leading-snug text-ink/75">Your information is safe with us.</span>
      </p>
    </div>
  );
}

export type SummaryLine = { label: string; value: React.ReactNode; sub?: React.ReactNode };

/** "Order Summary": a few lines, a total in red, and whatever belongs under it. */
export function SummaryCard({ lines, total, children }: { lines: SummaryLine[]; total: SummaryLine; children?: React.ReactNode }) {
  return (
    <div className="rounded-[1.5rem] bg-white p-5 ring-1 ring-brand/10 shadow-[0_22px_48px_-34px_rgb(var(--hair-rgb)/0.5)] sm:p-6">
      <h2 className="flex items-center gap-3 border-b border-ink/10 pb-4 font-display text-[1.4rem] font-semibold text-ink">
        <ClipboardMark size={28} className="text-brand" />
        Order Summary
      </h2>
      <dl className="mt-4 space-y-3">
        {lines.map((l) => (
          <div key={l.label} className="flex items-baseline justify-between gap-4">
            <dt className="text-[1rem] text-ink">{l.label}</dt>
            <dd className="min-w-0 text-right text-[1rem] font-medium text-ink">
              {l.value}
              {l.sub && <span className="block text-[0.75rem] font-normal text-stone">{l.sub}</span>}
            </dd>
          </div>
        ))}
      </dl>
      <dl className="mt-4 flex items-baseline justify-between gap-4 border-t border-ink/10 pt-4">
        <dt className="font-display text-[1.35rem] font-semibold text-ink">{total.label}</dt>
        <dd className="min-w-0 text-right font-display text-[1.6rem] font-semibold leading-tight text-brand">
          {total.value}
          {total.sub && <span className="block font-sans text-[0.75rem] font-normal text-stone">{total.sub}</span>}
        </dd>
      </dl>
      {children && <div className="mt-5 space-y-3">{children}</div>}
    </div>
  );
}

/** Full-width red pill used for the one main action in a summary. */
export const SUMMARY_CTA =
  "inline-flex min-h-[3.25rem] w-full items-center justify-center gap-2.5 rounded-full bg-brand px-5 text-[1rem] font-semibold text-bone shadow-[0_14px_28px_-14px_rgb(var(--brand-deep-rgb)/0.8)] transition-colors duration-200 hover:bg-brand-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
