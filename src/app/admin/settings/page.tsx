import type { Metadata } from "next";
import Link from "next/link";
import { requirePermission } from "@/lib/admin/actor";
import { saveSettingsAction } from "@/lib/admin-actions/operations";
import { getSettings } from "@/lib/settings";
import { PageHead, Notice, L, inputCls, btnCls, card } from "@/components/admin/Ops";
import { Connections } from "@/components/admin/Connections";

export const metadata: Metadata = { title: "Admin · Settings" };

export default async function SettingsPage({ searchParams }: { searchParams: { error?: string; success?: string } }) {
  await requirePermission("settings.view", "/admin/settings");
  const s = await getSettings();
  const v = (k: keyof typeof s) => s[k] ?? "";
  return (
    <div>
      <PageHead eyebrow="Settings" title="Business and store settings">
        Nothing here has a default. A field left empty means “not configured”, and the site behaves as if it did not exist.
      </PageHead>
      <nav className="mt-5 flex flex-wrap gap-x-4 text-sm font-semibold text-brand-deep">
        <Link href="/admin/settings/shipping" className="hit-link hover:underline">Delivery methods</Link>
        <Link href="/admin/discounts" className="hit-link hover:underline">Discount codes</Link>
        <Link href="/admin/settings/templates" className="hit-link hover:underline">Notification wording</Link>
      </nav>
      <Notice error={searchParams.error} success={searchParams.success} />
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Connections />
      </div>
      <form action={saveSettingsAction} className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className={card}>
          <h2 className="font-display text-xl">Business</h2>
          <div className="mt-4 space-y-4">
            <L label="Business name" hint="Used on invoices."><input name="business.name" defaultValue={v("business.name")} className={inputCls} /></L>
            <L label="Contact email"><input name="business.email" type="email" defaultValue={v("business.email")} className={inputCls} /></L>
            <L label="Phone"><input name="business.phone" defaultValue={v("business.phone")} className={inputCls} /></L>
            <L label="Address" hint="Printed on invoices."><textarea name="business.address" defaultValue={v("business.address")} rows={2} className={inputCls} /></L>
          </div>
        </section>
        <section className={card}>
          <h2 className="font-display text-xl">Tax</h2>
          <p className="mt-1 text-sm text-stone">Leave the rate empty if you don’t charge or show tax. Take the rate from your tax adviser.</p>
          <div className="mt-4 space-y-4">
            <L label="Rate (%)"><input name="tax.ratePercent" inputMode="decimal" defaultValue={v("tax.ratePercent")} className={inputCls} /></L>
            <L label="Name on the receipt" hint="For example VAT."><input name="tax.label" defaultValue={v("tax.label")} className={inputCls} /></L>
            <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" name="tax.inclusive" value="true" defaultChecked={v("tax.inclusive") === "true"} /> Prices already include this tax (shown, not added on top)</label>
          </div>
        </section>
        <section className={card}>
          <h2 className="font-display text-xl">Orders</h2>
          <div className="mt-4">
            <L label="Minimum order (USD)" hint="Empty means no minimum. Checked on the server against the item subtotal."><input name="order.minUSD" inputMode="decimal" defaultValue={v("order.minUSD")} className={inputCls} /></L>
          </div>
        </section>
        <section className={card}>
          <h2 className="font-display text-xl">Homepage promotion bar</h2>
          <div className="mt-4 space-y-4">
            <L label="Message" hint="Shown above the header on public pages when set."><input name="promo.text" defaultValue={v("promo.text")} className={inputCls} /></L>
            <L label="Link (optional)"><input name="promo.href" defaultValue={v("promo.href")} placeholder="/shop or https://…" className={inputCls} /></L>
          </div>
        </section>
        <section className={`${card} lg:col-span-2`}>
          <h2 className="font-display text-xl">Search and sharing</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <L label="Default page title"><input name="seo.title" defaultValue={v("seo.title")} className={inputCls} /></L>
            <L label="Default description"><input name="seo.description" defaultValue={v("seo.description")} className={inputCls} /></L>
          </div>
        </section>
        <div className="lg:col-span-2"><button type="submit" className={btnCls}>Save settings</button></div>
      </form>
    </div>
  );
}
