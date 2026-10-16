import { Alert } from "@/components/ui/Alert";
import { Field, TextInput } from "@/components/ui/Field";
import { Chip } from "@/components/ui/SectionHeader";
import {
  releaseStockAction,
  withdrawStockAction,
  setLowStockThresholdAction
} from "@/lib/admin-actions/inventory";
import type { DesignStock } from "@/lib/queries/inventory";

/**
 * Adjusting one design's stock.
 *
 * The form is built around what is actually stored. There is no "new stock
 * level" field, because none exists — the count is the pieces. What an
 * administrator can do is move pieces between sellable and not, and decide when
 * "few" becomes a warning.
 *
 * Anonymous stock is called out in place rather than hidden behind a label:
 * returning a piece to sale is a real return (a cancelled order, a
 * mis-recording), and taking one off sale does not delete it. Both directions
 * are reversible, and the reason is mandatory on both because the ledger is the
 * only place the decision is explained.
 */
export default function StockAdjustmentForm({ design }: { design: DesignStock }) {
  const canRelease = design.soldPieces > 0;
  const canWithdraw = design.inStock > 0;

  return (
    <div className="mt-6 max-w-3xl">
      <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-ink/15 pb-4">
        <div>
          <p className="font-display text-[1.0625rem] text-ink">{design.name}</p>
          <p className="mt-0.5 text-[0.8125rem] text-stone">
            {design.artisanName} &middot; {design.communityName}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Chip tone={design.status === "OUT_OF_STOCK" ? "danger" : design.status === "LOW" ? "ink" : "brand"}>
            {design.inStock} unsold
          </Chip>
          <Chip tone="neutral">{design.soldPieces} sold</Chip>
        </div>
      </div>

      <div className="mt-6 grid gap-8 sm:grid-cols-2">
        {/* Return to sale */}
        <form action={releaseStockAction} className="space-y-4">
          <input type="hidden" name="designId" value={design.designId} />
          <div>
            <h3 className="text-[0.9375rem] font-medium text-ink">Return pieces to stock</h3>
            <p className="mt-1 text-[0.8125rem] leading-relaxed text-stone">
              Puts sold pieces back up for sale, oldest first. Activated pieces stay with their
              owners and are never taken back.
            </p>
          </div>
          <Field label="How many" htmlFor="release-count">
            <TextInput
              id="release-count"
              name="count"
              type="number"
              min={1}
              max={design.soldPieces}
              defaultValue={1}
              required
            />
          </Field>
          <Field label="Reason" htmlFor="release-reason" hint="Recorded on the entry.">
            <TextInput id="release-reason" name="reason" required placeholder="e.g. order cancelled" />
          </Field>
          <button
            type="submit"
            disabled={!canRelease}
            className="inline-flex min-h-[42px] items-center rounded-[3px] bg-brand px-5 text-[0.875rem] font-medium text-bone transition-colors hover:bg-brand-deep disabled:cursor-not-allowed disabled:opacity-40"
          >
            Return to stock
          </button>
          {!canRelease && (
            <p className="text-[0.8125rem] text-stone">No sold pieces of this design to return.</p>
          )}
        </form>

        {/* Withdraw from sale */}
        <form action={withdrawStockAction} className="space-y-4">
          <input type="hidden" name="designId" value={design.designId} />
          <div>
            <h3 className="text-[0.9375rem] font-medium text-ink">Withdraw pieces from sale</h3>
            <p className="mt-1 text-[0.8125rem] leading-relaxed text-stone">
              Takes unsold pieces off the shop. They are not deleted — their codes, stories and
              any past order stay intact, so this can be undone.
            </p>
          </div>
          <Field label="How many" htmlFor="withdraw-count">
            <TextInput
              id="withdraw-count"
              name="count"
              type="number"
              min={1}
              max={design.inStock}
              defaultValue={1}
              required
            />
          </Field>
          <Field label="Reason" htmlFor="withdraw-reason" hint="Recorded on the entry.">
            <TextInput id="withdraw-reason" name="reason" required placeholder="e.g. damaged in transit" />
          </Field>
          <button
            type="submit"
            disabled={!canWithdraw}
            className="inline-flex min-h-[42px] items-center rounded-[3px] border border-danger/40 px-5 text-[0.875rem] font-medium text-danger transition-colors hover:bg-danger/5 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Withdraw from sale
          </button>
          {!canWithdraw && (
            <p className="text-[0.8125rem] text-stone">Nothing left to withdraw.</p>
          )}
        </form>
      </div>

      {/* Threshold */}
      <form
        action={setLowStockThresholdAction}
        className="mt-8 flex flex-wrap items-end gap-4 border-t border-ink/15 pt-6"
      >
        <input type="hidden" name="designId" value={design.designId} />
        <div className="w-40">
          <Field label="Low-stock threshold" htmlFor="threshold" hint="Flag at or below this.">
            <TextInput
              id="threshold"
              name="threshold"
              type="number"
              min={0}
              max={999}
              defaultValue={design.lowStockThreshold}
              required
            />
          </Field>
        </div>
        <button
          type="submit"
          className="inline-flex min-h-[42px] items-center rounded-[3px] border border-ink/25 px-5 text-[0.875rem] font-medium text-ink transition-colors hover:border-ink"
        >
          Save threshold
        </button>
      </form>

      {design.status !== "IN_STOCK" && (
        <div className="mt-6">
          <Alert tone={design.status === "OUT_OF_STOCK" ? "error" : "info"}>
            {design.status === "OUT_OF_STOCK"
              ? "This design is out of stock and is not shown as available in the shop."
              : `Only ${design.inStock} unsold piece${design.inStock === 1 ? "" : "s"} left — at or under the threshold of ${design.lowStockThreshold}.`}
          </Alert>
        </div>
      )}
    </div>
  );
}
