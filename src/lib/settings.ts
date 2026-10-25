import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { siteSettings, shippingMethods, discountCodes } from "@/db/schema";
import type { DiscountRule, ShippingRule, TaxRule } from "@/lib/pricing";

/** Every setting key. Absent = not configured; nothing here has an invented default. */
export const SETTING_KEYS = [
  "business.name", "business.email", "business.phone", "business.address",
  "tax.ratePercent", "tax.label", "tax.inclusive",
  "order.minUSD",
  "seo.title", "seo.description",
  "promo.text", "promo.href"
] as const;
export type SettingKey = (typeof SETTING_KEYS)[number];
export type Settings = Partial<Record<SettingKey, string>>;

export async function getSettings(): Promise<Settings> {
  const rows = await db.select().from(siteSettings);
  const out: Settings = {};
  for (const r of rows) if ((SETTING_KEYS as readonly string[]).includes(r.key)) out[r.key as SettingKey] = r.value;
  return out;
}

export async function saveSettings(values: Partial<Record<SettingKey, string>>, by: string) {
  for (const [key, value] of Object.entries(values)) {
    if (!(SETTING_KEYS as readonly string[]).includes(key)) continue;
    if (value === undefined || value.trim() === "") {
      await db.delete(siteSettings).where(eq(siteSettings.key, key));
    } else {
      await db
        .insert(siteSettings)
        .values({ key, value: value.trim(), updatedBy: by, updatedAt: new Date() })
        .onConflictDoUpdate({ target: siteSettings.key, set: { value: value.trim(), updatedBy: by, updatedAt: new Date() } });
    }
  }
}

export function taxRule(s: Settings): TaxRule | null {
  const rate = Number(s["tax.ratePercent"]);
  if (!Number.isFinite(rate) || rate <= 0) return null;
  return { ratePercent: rate, inclusive: s["tax.inclusive"] === "true", label: s["tax.label"] || "Tax" };
}

export function minOrderUSD(s: Settings): number {
  const n = Number(s["order.minUSD"]);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export async function activeShipping(): Promise<ShippingRule[]> {
  const rows = await db.select().from(shippingMethods).where(eq(shippingMethods.active, true));
  return rows
    .sort((a, b) => a.position - b.position)
    .map((r) => ({
      id: r.id,
      name: r.name,
      priceUSD: r.priceUSD,
      freeOverUSD: r.freeOverUSD,
      countries: r.countries ? r.countries.split(",").map((c) => c.trim().toLowerCase()).filter(Boolean) : null,
      active: r.active
    }));
}

export async function findDiscount(code: string): Promise<DiscountRule | null> {
  const c = code.trim().toUpperCase();
  if (!c) return null;
  const [r] = await db.select().from(discountCodes).where(eq(discountCodes.code, c)).limit(1);
  return r ?? null;
}

