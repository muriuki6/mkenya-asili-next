import type { Metadata } from "next";
import Link from "next/link";
import { asc } from "drizzle-orm";
import { db } from "@/db/client";
import { shippingMethods } from "@/db/schema";
import { requirePermission } from "@/lib/admin/actor";
import { can } from "@/lib/admin/permissions";
import { saveShippingAction, deleteShippingAction } from "@/lib/admin-actions/operations";
import { PageHead, Notice, L, inputCls, btnCls, btnGhost, card } from "@/components/admin/Ops";

export const metadata: Metadata = { title: "Admin · Delivery methods" };

function MethodForm({ m }: { m?: typeof shippingMethods.$inferSelect }) {
  return (
    <form action={saveShippingAction} className="grid gap-4 md:grid-cols-3">
      {m && <input type="hidden" name="id" value={m.id} />}
      <L label="Name"><input name="name" required defaultValue={m?.name} className={inputCls} /></L>
      <L label="Price (USD)"><input name="priceUSD" required inputMode="decimal" defaultValue={m?.priceUSD} className={inputCls} /></L>
      <L label="Free from subtotal (USD)" hint="Empty: never free."><input name="freeOverUSD" inputMode="decimal" defaultValue={m?.freeOverUSD ?? ""} className={inputCls} /></L>
      <L label="Description"><input name="description" defaultValue={m?.description} className={inputCls} /></L>
      <L label="Countries served" hint="Comma-separated. Empty: everywhere."><input name="countries" defaultValue={m?.countries ?? ""} className={inputCls} /></L>
      <L label="Order in list"><input name="position" inputMode="numeric" defaultValue={m?.position ?? 0} className={inputCls} /></L>
      <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={m ? m.active : true} /> Offered at checkout</label>
      <div className="flex gap-3 md:col-span-2"><button className={btnCls}>{m ? "Save" : "Add method"}</button></div>
    </form>
  );
}

export default async function ShippingPage({ searchParams }: { searchParams: { error?: string; success?: string } }) {
  const actor = await requirePermission("settings.view", "/admin/settings/shipping");
  const rows = await db.select().from(shippingMethods).orderBy(asc(shippingMethods.position), asc(shippingMethods.name));
  const manage = can(actor.roles, "settings.manage");
  return (
    <div>
      <p className="text-sm"><Link href="/admin/settings" className="text-stone hover:text-ink">← Settings</Link></p>
      <PageHead eyebrow="Settings" title="Delivery methods">
        Prices are in USD, like the catalogue. While no method is active, checkout charges no delivery. Once one is active, customers must choose one.
      </PageHead>
      <Notice error={searchParams.error} success={searchParams.success} />
      <div className="mt-8 space-y-5">
        {rows.length === 0 && <p className="text-stone">No delivery methods yet.</p>}
        {rows.map((m) => (
          <section key={m.id} className={card}>
            {manage ? <MethodForm m={m} /> : <p>{m.name} · ${m.priceUSD.toFixed(2)}</p>}
            {manage && (
              <form action={deleteShippingAction} className="mt-3">
                <input type="hidden" name="id" value={m.id} />
                <button className={btnGhost}>Remove</button>
              </form>
            )}
          </section>
        ))}
        {manage && (<section className={card}><h2 className="mb-4 font-display text-xl">Add a method</h2><MethodForm /></section>)}
      </div>
    </div>
  );
}
