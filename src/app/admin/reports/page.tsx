import type { Metadata } from "next";
import { requirePermission } from "@/lib/admin/actor";
import { can } from "@/lib/admin/permissions";
import { REPORTS } from "@/lib/admin/reports";

export const metadata: Metadata = { title: "Admin · Reports" };

export default async function AdminReportsPage() {
  const actor = await requirePermission("analytics.view", "/admin/reports");
  const allowed = REPORTS.filter((r) => can(actor.roles, r.permission));
  if (!allowed.length) {
    return <p className="text-stone">Your roles don’t include any report exports.</p>;
  }
  return (
    <div>
      <p className="font-mono text-label uppercase tracking-wider text-stone">Analytics</p>
      <h1 className="mt-3 font-display text-4xl text-ink">Reports and exports</h1>
      <p className="mt-3 max-w-2xl text-stone">
        Download live database records as CSV. Each export is recorded in the audit log. Where a range applies, the
        end date is inclusive.
      </p>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {allowed.map((r) => (
          <form key={r.key} method="get" action="/admin/reports/export" className="rounded-2xl border border-ink/12 bg-white p-5 shadow-sm">
            <input type="hidden" name="type" value={r.key} />
            <h2 className="font-display text-xl text-ink">{r.label}</h2>
            <p className="mt-1 text-sm text-stone">{r.blurb}</p>
            {r.ranged && (
              <div className="mt-4 flex flex-wrap gap-3 text-sm">
                <label className="flex flex-col gap-1 text-stone">From
                  <input type="date" name="from" className="rounded-lg border border-ink/20 px-3 py-2 text-ink" />
                </label>
                <label className="flex flex-col gap-1 text-stone">To
                  <input type="date" name="to" className="rounded-lg border border-ink/20 px-3 py-2 text-ink" />
                </label>
              </div>
            )}
            <button type="submit" className="mt-4 rounded-full bg-brand-deep px-5 py-2.5 text-sm font-semibold text-bone hover:bg-brand">
              Download CSV
            </button>
          </form>
        ))}
      </div>
    </div>
  );
}
