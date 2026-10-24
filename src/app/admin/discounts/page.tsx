import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { db } from "@/db/client";
import { discountCodes } from "@/db/schema";
import { requirePermission } from "@/lib/admin/actor";
import { can } from "@/lib/admin/permissions";
import { saveDiscountAction, toggleDiscountAction, deleteDiscountAction } from "@/lib/admin-actions/operations";
import { PageHead, Notice, L, inputCls, btnCls, btnGhost, card } from "@/components/admin/Ops";

export const metadata: Metadata = { title: "Admin · Discount codes" };
const day = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");

export default async function DiscountsPage({ searchParams }: { searchParams: { error?: string; success?: string } }) {
  const actor = await requirePermission("discounts.manage", "/admin/discounts");
  const rows = await db.select().from(discountCodes).orderBy(desc(discountCodes.createdAt));
  const manage = can(actor.roles, "discounts.manage");
  return (
    <div>
      <PageHead eyebrow="Shop" title="Discount codes">
        A code takes a percentage or a fixed USD amount off the item subtotal (never delivery or tax). Limits are enforced on the server when the order is placed.
      </PageHead>
      <Notice error={searchParams.error} success={searchParams.success} />
      {manage && (
        <section className={`${card} mt-8`}>
          <h2 className="font-display text-xl">New code</h2>
          <form action={saveDiscountAction} className="mt-4 grid gap-4 md:grid-cols-3">
            <L label="Code"><input name="code" required className={`${inputCls} uppercase`} /></L>
            <L label="Type"><select name="kind" className={inputCls}><option value="PERCENT">Percentage off</option><option value="FIXED">Fixed amount off (USD)</option></select></L>
            <L label="Value"><input name="value" required inputMode="decimal" className={inputCls} /></L>
            <L label="Minimum subtotal (USD)"><input name="minSubtotalUSD" inputMode="decimal" className={inputCls} /></L>
            <L label="Maximum uses" hint="Empty: unlimited."><input name="maxUses" inputMode="numeric" className={inputCls} /></L>
            <L label="Description (internal)"><input name="description" className={inputCls} /></L>
            <L label="Starts"><input name="startsAt" type="date" className={inputCls} /></L>
            <L label="Ends (inclusive)"><input name="endsAt" type="date" className={inputCls} /></L>
            <div className="flex items-end"><button className={btnCls}>Create code</button></div>
          </form>
        </section>
      )}
      <div className="mt-8 overflow-x-auto rounded-2xl border border-ink/12 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-bone-dim text-xs uppercase tracking-wider text-stone"><tr><th className="p-3">Code</th><th className="p-3">Discount</th><th className="p-3">Used</th><th className="p-3">Window</th><th className="p-3">State</th><th className="p-3" /></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={6} className="p-6 text-stone">No codes yet.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-ink/10">
                <td className="p-3 font-mono">{r.code}<div className="font-sans text-xs text-stone">{r.description}</div></td>
                <td className="p-3">{r.kind === "PERCENT" ? `${r.value}%` : `$${r.value.toFixed(2)}`}{r.minSubtotalUSD ? <div className="text-xs text-stone">min ${r.minSubtotalUSD.toFixed(2)}</div> : null}</td>
                <td className="p-3">{r.usedCount}{r.maxUses ? ` / ${r.maxUses}` : ""}</td>
                <td className="p-3 text-xs">{day(r.startsAt) || "any time"} → {day(r.endsAt) || "no end"}</td>
                <td className="p-3">{r.active ? "On" : "Off"}</td>
                <td className="flex gap-2 p-3">
                  {manage && (<>
                    <form action={toggleDiscountAction}><input type="hidden" name="id" value={r.id} /><button className={btnGhost}>{r.active ? "Switch off" : "Switch on"}</button></form>
                    <form action={deleteDiscountAction}><input type="hidden" name="id" value={r.id} /><button className={btnGhost}>Delete</button></form>
                  </>)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
