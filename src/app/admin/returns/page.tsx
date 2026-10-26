import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { bracelets, designs, orderItems, returnRequests, users, orders } from "@/db/schema";
import { requirePermission } from "@/lib/admin/actor";
import { can } from "@/lib/admin/permissions";
import { updateReturnAction, restockReturnAction } from "@/lib/admin-actions/operations";
import { formatDate } from "@/lib/money";
import { PageHead, Notice, inputCls, btnGhost } from "@/components/admin/Ops";

export const metadata: Metadata = { title: "Admin · Returns" };

const NEXT: Record<string, string[]> = { REQUESTED: ["APPROVED", "REJECTED"], APPROVED: ["RECEIVED", "REJECTED", "CLOSED"], RECEIVED: ["REFUNDED", "CLOSED"], REFUNDED: ["CLOSED"], REJECTED: [], CLOSED: [] };

export default async function ReturnsPage({ searchParams }: { searchParams: { error?: string; success?: string } }) {
  const actor = await requirePermission("returns.view", "/admin/returns");
  const rows = await db
    .select({ r: returnRequests, code: bracelets.code, design: designs.name, status: bracelets.status, customer: users.name })
    .from(returnRequests)
    .innerJoin(orderItems, eq(returnRequests.orderItemId, orderItems.id))
    .innerJoin(bracelets, eq(orderItems.braceletId, bracelets.id))
    .innerJoin(designs, eq(bracelets.designId, designs.id))
    .innerJoin(orders, eq(returnRequests.orderId, orders.id))
    .innerJoin(users, eq(orders.userId, users.id))
    .orderBy(desc(returnRequests.createdAt));
  const manage = can(actor.roles, "returns.manage");
  const canStock = can(actor.roles, "inventory.manage");
  return (
    <div>
      <PageHead eyebrow="Orders" title="Returns and exchanges">
        Record a return from the order’s page. Moving a return to “refunded” records the decision only: the money itself is refunded from the order’s payment. A received piece can be put back on sale here.
      </PageHead>
      <Notice error={searchParams.error} success={searchParams.success} />
      <div className="mt-8 space-y-4">
        {rows.length === 0 && <p className="text-stone">No returns recorded.</p>}
        {rows.map(({ r, code, design, status, customer }) => (
          <section key={r.id} className="rounded-2xl border border-ink/12 bg-white p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="font-display text-xl">{design} <span className="font-mono text-sm text-stone">{code}</span></h2>
              <span className="rounded-full bg-bone-dim px-3 py-1 text-xs font-semibold">{r.kind} · {r.status}</span>
            </div>
            <p className="mt-1 text-sm text-stone">{customer} · <Link className="underline" href={`/admin/orders/${r.orderId}`}>order {r.orderId.slice(0, 8)}</Link> · {formatDate(r.createdAt)} · logged by {r.createdBy}</p>
            <p className="mt-3 text-sm">{r.reason}</p>
            {r.resolutionNote && <p className="mt-2 text-sm text-stone">Note: {r.resolutionNote}</p>}
            {manage && (NEXT[r.status] ?? []).length > 0 && (
              <form action={updateReturnAction} className="mt-4 flex flex-wrap items-end gap-3">
                <input type="hidden" name="id" value={r.id} />
                <input name="note" placeholder="Note (optional)" className={`${inputCls} max-w-xs`} />
                {(NEXT[r.status] ?? []).map((to) => (<button key={to} name="status" value={to} className={btnGhost}>Mark {to.toLowerCase()}</button>))}
              </form>
            )}
            {manage && canStock && (r.status === "RECEIVED" || r.status === "REFUNDED") && status !== "IN_STOCK" && (
              <form action={restockReturnAction} className="mt-3"><input type="hidden" name="id" value={r.id} /><button className={btnGhost}>Put piece back on sale</button></form>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
