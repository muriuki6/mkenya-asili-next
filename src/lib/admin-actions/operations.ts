"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { bracelets, discountCodes, inventoryMovements, notificationTemplates, orderItems, orders, returnRequests, shippingMethods } from "@/db/schema";
import { assertPermission, auditActor } from "@/lib/admin/actor";
import { recordChange } from "@/lib/admin/audit";
import { TEMPLATE_KEYS } from "@/lib/templates";
import { saveSettings, SETTING_KEYS, type SettingKey } from "@/lib/settings";
import { sql } from "drizzle-orm";

function back(path: string, kind: "error" | "success", message: string): never {
  redirect(`${path}${path.includes("?") ? "&" : "?"}${kind}=${encodeURIComponent(message)}`);
}
const num = (v: FormDataEntryValue | null) => {
  const t = String(v ?? "").trim();
  return t === "" ? null : Number(t);
};

// ------------------------------------------------------------------ settings

const settingsSchema = z.object({
  "business.name": z.string().trim().max(80),
  "business.email": z.string().trim().max(120).refine((v) => v === "" || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v), "Enter a valid business email."),
  "business.phone": z.string().trim().max(40),
  "business.address": z.string().trim().max(240),
  "tax.ratePercent": z.string().trim().refine((v) => v === "" || (Number(v) >= 0 && Number(v) <= 100), "Tax rate must be between 0 and 100."),
  "tax.label": z.string().trim().max(30),
  "tax.inclusive": z.enum(["true", "false"]),
  "order.minUSD": z.string().trim().refine((v) => v === "" || Number(v) >= 0, "Minimum order can't be negative."),
  "seo.title": z.string().trim().max(70, "Keep the SEO title under 70 characters."),
  "seo.description": z.string().trim().max(200, "Keep the SEO description under 200 characters."),
  "promo.text": z.string().trim().max(160, "Keep the promotion under 160 characters."),
  "promo.href": z.string().trim().max(200).refine((v) => v === "" || v.startsWith("/") || /^https:\/\//.test(v), "The promotion link must start with / or https://")
});

export async function saveSettingsAction(formData: FormData) {
  const acting = await assertPermission("settings.manage");
  const raw: Record<string, string> = {};
  for (const k of SETTING_KEYS) raw[k] = String(formData.get(k) ?? (k === "tax.inclusive" ? "false" : ""));
  const parsed = settingsSchema.safeParse(raw);
  if (!parsed.success) back("/admin/settings", "error", parsed.error.issues[0]?.message ?? "Check the form.");
  const values = parsed.data as Record<SettingKey, string>;
  if (values["tax.ratePercent"] && Number(values["tax.ratePercent"]) > 0 && !values["tax.label"]) {
    back("/admin/settings", "error", "Name the tax (for example VAT) when you set a rate.");
  }
  await saveSettings(values, acting.user.id);
  await recordChange({ actor: auditActor(acting), resource: "settings", resourceId: "site", action: "update", before: null, after: values });
  revalidatePath("/", "layout");
  back("/admin/settings", "success", "Settings saved.");
}

// ------------------------------------------------------------------ shipping

const shippingSchema = z.object({
  name: z.string().trim().min(2, "Name the delivery method.").max(60),
  description: z.string().trim().max(160),
  priceUSD: z.number().min(0, "Price can't be negative.").max(10000),
  freeOverUSD: z.number().min(0).max(100000).nullable(),
  countries: z.string().trim().max(400),
  position: z.number().int().min(0).max(999)
});

export async function saveShippingAction(formData: FormData) {
  const acting = await assertPermission("settings.manage");
  const id = String(formData.get("id") ?? "");
  const parsed = shippingSchema.safeParse({
    name: String(formData.get("name") ?? ""),
    description: String(formData.get("description") ?? ""),
    priceUSD: Number(formData.get("priceUSD")),
    freeOverUSD: num(formData.get("freeOverUSD")),
    countries: String(formData.get("countries") ?? ""),
    position: Number(formData.get("position") || 0)
  });
  if (!parsed.success || Number.isNaN(parsed.data.priceUSD)) back("/admin/settings/shipping", "error", parsed.success ? "Enter a price." : parsed.error.issues[0]?.message ?? "Check the form.");
  const d = parsed.data!;
  const values = { name: d.name, description: d.description, priceUSD: d.priceUSD, freeOverUSD: d.freeOverUSD, countries: d.countries || null, position: d.position, active: formData.get("active") === "on" };
  if (id) await db.update(shippingMethods).set(values).where(eq(shippingMethods.id, id));
  else await db.insert(shippingMethods).values(values);
  await recordChange({ actor: auditActor(acting), resource: "shipping_method", resourceId: id || d.name, action: id ? "update" : "create", before: null, after: values });
  revalidatePath("/checkout");
  back("/admin/settings/shipping", "success", id ? "Delivery method updated." : "Delivery method added.");
}

export async function deleteShippingAction(formData: FormData) {
  const acting = await assertPermission("settings.manage");
  const id = String(formData.get("id") ?? "");
  await db.delete(shippingMethods).where(eq(shippingMethods.id, id));
  await recordChange({ actor: auditActor(acting), resource: "shipping_method", resourceId: id, action: "delete", before: null, after: null });
  revalidatePath("/checkout");
  back("/admin/settings/shipping", "success", "Delivery method removed. Past orders keep their recorded delivery name and charge.");
}

// ------------------------------------------------------------------ discounts

const discountSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,30}$/, "Codes are 3–30 letters, numbers, - or _."),
  description: z.string().trim().max(160),
  kind: z.enum(["PERCENT", "FIXED"]),
  value: z.number().positive("The discount must be more than zero."),
  minSubtotalUSD: z.number().min(0).nullable(),
  maxUses: z.number().int().min(1).nullable(),
  startsAt: z.date().nullable(),
  endsAt: z.date().nullable()
});
const dateOrNull = (v: FormDataEntryValue | null) => {
  const t = String(v ?? "").trim();
  return t ? new Date(`${t}T00:00:00.000Z`) : null;
};

export async function saveDiscountAction(formData: FormData) {
  const acting = await assertPermission("discounts.manage");
  const id = String(formData.get("id") ?? "");
  const parsed = discountSchema.safeParse({
    code: String(formData.get("code") ?? ""),
    description: String(formData.get("description") ?? ""),
    kind: String(formData.get("kind") ?? ""),
    value: Number(formData.get("value")),
    minSubtotalUSD: num(formData.get("minSubtotalUSD")),
    maxUses: num(formData.get("maxUses")),
    startsAt: dateOrNull(formData.get("startsAt")),
    endsAt: dateOrNull(formData.get("endsAt"))
  });
  if (!parsed.success) back("/admin/discounts", "error", parsed.error.issues[0]?.message ?? "Check the form.");
  const d = parsed.data!;
  if (d.kind === "PERCENT" && d.value > 100) back("/admin/discounts", "error", "A percentage can't be more than 100.");
  if (d.startsAt && d.endsAt && d.endsAt < d.startsAt) back("/admin/discounts", "error", "The end date is before the start date.");
  const clash = await db.select({ id: discountCodes.id }).from(discountCodes).where(eq(discountCodes.code, d.code));
  if (clash.some((c) => c.id !== id)) back("/admin/discounts", "error", "That code already exists.");
  const values = { ...d, active: formData.get("active") === "on" || !id };
  if (id) await db.update(discountCodes).set(values).where(eq(discountCodes.id, id));
  else await db.insert(discountCodes).values(values);
  await recordChange({ actor: auditActor(acting), resource: "discount_code", resourceId: id || d.code, action: id ? "update" : "create", before: null, after: values });
  back("/admin/discounts", "success", id ? "Code updated." : "Code created.");
}

export async function toggleDiscountAction(formData: FormData) {
  const acting = await assertPermission("discounts.manage");
  const id = String(formData.get("id") ?? "");
  const [row] = await db.select().from(discountCodes).where(eq(discountCodes.id, id));
  if (!row) back("/admin/discounts", "error", "That code no longer exists.");
  await db.update(discountCodes).set({ active: !row!.active }).where(eq(discountCodes.id, id));
  await recordChange({ actor: auditActor(acting), resource: "discount_code", resourceId: id, action: "update", before: { active: row!.active }, after: { active: !row!.active } });
  back("/admin/discounts", "success", row!.active ? "Code switched off." : "Code switched on.");
}

export async function deleteDiscountAction(formData: FormData) {
  const acting = await assertPermission("discounts.manage");
  const id = String(formData.get("id") ?? "");
  const [row] = await db.select().from(discountCodes).where(eq(discountCodes.id, id));
  if (row && row.usedCount > 0) back("/admin/discounts", "error", "This code has been used on orders. Switch it off instead of deleting it.");
  await db.delete(discountCodes).where(eq(discountCodes.id, id));
  await recordChange({ actor: auditActor(acting), resource: "discount_code", resourceId: id, action: "delete", before: row ?? null, after: null });
  back("/admin/discounts", "success", "Code deleted.");
}

// ------------------------------------------------------------------ templates



export async function saveTemplateAction(formData: FormData) {
  const acting = await assertPermission("settings.manage");
  const key = String(formData.get("key") ?? "");
  if (!(key in TEMPLATE_KEYS)) back("/admin/settings/templates", "error", "Unknown template.");
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  if (!title || !body) back("/admin/settings/templates", "error", "Both a title and a message are needed. Use Reset to go back to the built-in wording.");
  if (title.length > 120 || body.length > 600) back("/admin/settings/templates", "error", "Title up to 120 characters, message up to 600.");
  await db.insert(notificationTemplates).values({ key, title, body, updatedBy: acting.user.id }).onConflictDoUpdate({ target: notificationTemplates.key, set: { title, body, updatedBy: acting.user.id, updatedAt: new Date() } });
  await recordChange({ actor: auditActor(acting), resource: "notification_template", resourceId: key, action: "update", before: null, after: { title, body } });
  back("/admin/settings/templates", "success", "Template saved.");
}

export async function resetTemplateAction(formData: FormData) {
  const acting = await assertPermission("settings.manage");
  const key = String(formData.get("key") ?? "");
  await db.delete(notificationTemplates).where(eq(notificationTemplates.key, key));
  await recordChange({ actor: auditActor(acting), resource: "notification_template", resourceId: key, action: "delete", before: null, after: null });
  back("/admin/settings/templates", "success", "Reset to the built-in wording.");
}

// ------------------------------------------------------------------ returns

const RETURN_FLOW: Record<string, string[]> = {
  REQUESTED: ["APPROVED", "REJECTED"],
  APPROVED: ["RECEIVED", "REJECTED", "CLOSED"],
  RECEIVED: ["REFUNDED", "CLOSED"],
  REFUNDED: ["CLOSED"],
  REJECTED: [],
  CLOSED: []
};

export async function createReturnAction(formData: FormData) {
  const acting = await assertPermission("returns.manage");
  const orderId = String(formData.get("orderId") ?? "");
  const orderItemId = String(formData.get("orderItemId") ?? "");
  const kind = String(formData.get("kind") ?? "RETURN") === "EXCHANGE" ? "EXCHANGE" : "RETURN";
  const reason = String(formData.get("reason") ?? "").trim();
  const here = `/admin/orders/${orderId}`;
  if (reason.length < 3) back(here, "error", "Say why the piece is coming back.");
  const [item] = await db.select({ id: orderItems.id, orderStatus: orders.status }).from(orderItems).innerJoin(orders, eq(orderItems.orderId, orders.id)).where(and(eq(orderItems.id, orderItemId), eq(orderItems.orderId, orderId)));
  if (!item) back(here, "error", "That item isn't on this order.");
  if (item!.orderStatus === "PENDING" || item!.orderStatus === "CANCELLED") back(here, "error", "Only a paid or fulfilled order can have a return.");
  const open = await db.select({ id: returnRequests.id, status: returnRequests.status }).from(returnRequests).where(eq(returnRequests.orderItemId, orderItemId));
  if (open.some((r) => !["REJECTED", "CLOSED"].includes(r.status))) back(here, "error", "This item already has an open return.");
  const [row] = await db.insert(returnRequests).values({ orderId, orderItemId, kind, reason: reason.slice(0, 500), createdBy: acting.user.name }).returning({ id: returnRequests.id });
  await recordChange({ actor: auditActor(acting), resource: "return", resourceId: row.id, action: "create", before: null, after: { orderId, orderItemId, kind, reason } });
  revalidatePath("/admin/returns");
  back("/admin/returns", "success", "Return recorded.");
}

export async function updateReturnAction(formData: FormData) {
  const acting = await assertPermission("returns.manage");
  const id = String(formData.get("id") ?? "");
  const to = String(formData.get("status") ?? "");
  const note = String(formData.get("note") ?? "").trim().slice(0, 500);
  const [row] = await db.select().from(returnRequests).where(eq(returnRequests.id, id));
  if (!row) back("/admin/returns", "error", "That return no longer exists.");
  if (!(RETURN_FLOW[row!.status] ?? []).includes(to)) back("/admin/returns", "error", `A return that is ${row!.status.toLowerCase()} can't move to ${to.toLowerCase()}.`);
  await db.update(returnRequests).set({ status: to as never, resolutionNote: note || row!.resolutionNote, updatedAt: new Date() }).where(eq(returnRequests.id, id));
  await recordChange({ actor: auditActor(acting), resource: "return", resourceId: id, action: "update", before: { status: row!.status }, after: { status: to, note } });
  revalidatePath("/admin/returns");
  back("/admin/returns", "success", `Marked ${to.toLowerCase()}.${to === "REFUNDED" ? " Record the refund itself on the order’s payment." : ""}`);
}

/** The returned piece is checked and goes back on sale. Only after it has been received. */
export async function restockReturnAction(formData: FormData) {
  const acting = await assertPermission("returns.manage");
  await assertPermission("inventory.manage");
  const id = String(formData.get("id") ?? "");
  const [row] = await db.select().from(returnRequests).where(eq(returnRequests.id, id));
  if (!row) back("/admin/returns", "error", "That return no longer exists.");
  if (row!.status !== "RECEIVED" && row!.status !== "REFUNDED") back("/admin/returns", "error", "Mark the piece received before putting it back on sale.");
  const [it] = await db.select({ braceletId: orderItems.braceletId }).from(orderItems).where(eq(orderItems.id, row!.orderItemId));
  const [b] = await db.select({ id: bracelets.id, designId: bracelets.designId, status: bracelets.status, code: bracelets.code }).from(bracelets).where(eq(bracelets.id, it.braceletId));
  if (b.status === "IN_STOCK") back("/admin/returns", "error", "That piece is already on sale.");
  await db.transaction(async (tx) => {
    const res = await tx.update(bracelets).set({ status: "IN_STOCK", ownerId: null, activatedAt: null }).where(and(eq(bracelets.id, b.id), sql`${bracelets.status} <> 'IN_STOCK'`)).returning({ id: bracelets.id });
    if (res.length !== 1) throw new Error("already restocked");
    const [n] = await tx.select({ n: sql<number>`count(*)` }).from(bracelets).where(and(eq(bracelets.designId, b.designId), eq(bracelets.status, "IN_STOCK")));
    const after = Number(n?.n ?? 0);
    await tx.insert(inventoryMovements).values({ designId: b.designId, change: 1, previousQty: after - 1, newQty: after, source: "ADJUSTMENT", reason: `Returned: ${b.code} (return ${id.slice(0, 8)})`, adminId: acting.user.id, adminName: acting.user.name });
  });
  await recordChange({ actor: auditActor(acting), resource: "return", resourceId: id, action: "update", before: { piece: b.status }, after: { piece: "IN_STOCK" } });
  revalidatePath("/admin/returns");
  revalidatePath("/shop");
  back("/admin/returns", "success", `${b.code} is back on sale.`);
}
