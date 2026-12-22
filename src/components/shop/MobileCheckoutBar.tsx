import Link from "next/link";

/**
 * The phone action bar for cart and checkout.
 *
 * Fixed to the bottom of the viewport, inside the safe area, and hidden from
 * `lg` where the summary column carries the same action in place. The same
 * wording as the in-page button, so it reads as the same control, not a second
 * offer. The extra bottom padding the page owes this bar is set by the page.
 */
export function MobileCheckoutBar({
  href,
  label,
  amount
}: {
  href: string;
  label: string;
  amount: React.ReactNode;
}) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-white/95 pb-safe shadow-[0_-12px_30px_-20px_rgb(20_10_10/0.4)] backdrop-blur lg:hidden">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-3">
        <div className="min-w-0">
          <p className="font-mono text-label uppercase tracking-wider text-stone">Total</p>
          <p className="font-display text-[1.15rem] tabular-nums text-ink">{amount}</p>
        </div>
        <Link
          href={href}
          className="inline-flex min-h-[46px] flex-none items-center rounded-[10px] bg-brand px-5 text-[0.9375rem] font-medium text-white transition-colors hover:bg-brand-deep"
        >
          {label}
        </Link>
      </div>
    </div>
  );
}

/**
 * The checkout variant: the same bar, but it submits the order form by id so
 * there is one submit path and no duplicated payment logic.
 */
export function MobileSubmitBar({
  formId,
  label,
  amount,
  disabled = false
}: {
  formId: string;
  label: string;
  amount: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-white/95 pb-safe shadow-[0_-12px_30px_-20px_rgb(20_10_10/0.4)] backdrop-blur lg:hidden">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-3">
        <div className="min-w-0">
          <p className="font-mono text-label uppercase tracking-wider text-stone">Total</p>
          <p className="font-display text-[1.15rem] tabular-nums text-ink">{amount}</p>
        </div>
        <button
          type="submit"
          form={formId}
          disabled={disabled}
          className="inline-flex min-h-[46px] flex-none items-center rounded-[10px] bg-brand px-5 text-[0.9375rem] font-medium text-white transition-colors hover:bg-brand-deep disabled:pointer-events-none disabled:opacity-45"
        >
          {label}
        </button>
      </div>
    </div>
  );
}
