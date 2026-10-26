import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/db/client";
import { notificationTemplates } from "@/db/schema";
import { requirePermission } from "@/lib/admin/actor";
import { can } from "@/lib/admin/permissions";
import { saveTemplateAction, resetTemplateAction } from "@/lib/admin-actions/operations";
import { BUILT_IN, TEMPLATE_KEYS } from "@/lib/templates";
import { PageHead, Notice, L, inputCls, btnCls, btnGhost, card } from "@/components/admin/Ops";

export const metadata: Metadata = { title: "Admin · Notification wording" };

export default async function TemplatesPage({ searchParams }: { searchParams: { error?: string; success?: string } }) {
  const actor = await requirePermission("settings.view", "/admin/settings/templates");
  const saved = new Map((await db.select().from(notificationTemplates)).map((t) => [t.key, t]));
  const manage = can(actor.roles, "settings.manage");
  return (
    <div>
      <p className="text-sm"><Link href="/admin/settings" className="text-stone hover:text-ink">← Settings</Link></p>
      <PageHead eyebrow="Settings" title="Notification wording">
        The in-site notifications customers get when they place an order. You can use <code>{"{count}"}</code> for the number of bracelets
        and <code>{"{plural}"}</code> for the “s”. Email delivery is not connected, so these appear in the customer’s notifications only.
      </PageHead>
      <Notice error={searchParams.error} success={searchParams.success} />
      <div className="mt-8 space-y-5">
        {(Object.keys(TEMPLATE_KEYS) as (keyof typeof TEMPLATE_KEYS)[]).map((key) => {
          const t = saved.get(key);
          const d = BUILT_IN[key];
          return (
            <section key={key} className={card}>
              <h2 className="font-display text-xl">{TEMPLATE_KEYS[key]}</h2>
              <p className="text-xs text-stone">{t ? "Custom wording in use." : "Using the built-in wording."}</p>
              <form action={saveTemplateAction} className="mt-4 space-y-4">
                <input type="hidden" name="key" value={key} />
                <L label="Title"><input name="title" defaultValue={t?.title ?? d.title} disabled={!manage} className={inputCls} /></L>
                <L label="Message"><textarea name="body" rows={3} defaultValue={t?.body ?? d.body} disabled={!manage} className={inputCls} /></L>
                {manage && <button className={btnCls}>Save wording</button>}
              </form>
              {manage && t && (
                <form action={resetTemplateAction} className="mt-3"><input type="hidden" name="key" value={key} /><button className={btnGhost}>Reset to built-in</button></form>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
