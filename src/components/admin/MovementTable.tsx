import { Chip } from "@/components/ui/SectionHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatDateTime } from "@/lib/money";
import type { Movement } from "@/lib/queries/inventory";

/**
 * The movement ledger, read-only.
 *
 * Shown as a signed ledger rather than a diff list on purpose: a reader should be
 * able to see that the count went 7 → 5, not only that something changed by two.
 * That is what makes the current number auditable without replaying anything.
 */
export default function MovementTable({ rows }: { rows: Movement[] }) {
  if (rows.length === 0) {
    return (
      <EmptyState
        title="Nothing recorded yet"
        body="Stock movements appear here the moment an adjustment is made or a piece is sold."
      />
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[42rem] border-collapse text-sm">
        <thead>
          <tr className="border-b border-ink/15 text-left font-mono text-label uppercase tracking-wider text-stone">
            <th className="py-2.5 pr-4 font-normal">When</th>
            <th className="py-2.5 pr-4 font-normal">Design</th>
            <th className="py-2.5 pr-4 font-normal">Change</th>
            <th className="py-2.5 pr-4 font-normal">Count</th>
            <th className="py-2.5 pr-4 font-normal">Reason</th>
            <th className="py-2.5 font-normal">By</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((m) => (
            <tr key={m.id} className="border-b border-ink/12 align-top">
              <td className="whitespace-nowrap py-3.5 pr-4 text-[0.8125rem] text-stone">
                {formatDateTime(m.createdAt)}
              </td>
              <td className="py-3.5 pr-4 text-ink">{m.designName}</td>
              <td className="py-3.5 pr-4">
                <span
                  className={
                    m.change > 0
                      ? "font-mono tabular-nums text-brand"
                      : "font-mono tabular-nums text-danger"
                  }
                >
                  {m.change > 0 ? `+${m.change}` : m.change}
                </span>
              </td>
              <td className="whitespace-nowrap py-3.5 pr-4 font-mono tabular-nums text-[0.8125rem] text-stone">
                {m.previousQty} &rarr; {m.newQty}
              </td>
              <td className="py-3.5 pr-4 text-[0.875rem] text-ink">
                {m.reason}
                {m.source === "SALE" && (
                  <span className="ml-2 align-middle">
                    <Chip tone="neutral">sale</Chip>
                  </span>
                )}
              </td>
              <td className="whitespace-nowrap py-3.5 text-[0.8125rem] text-stone">{m.adminName}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
