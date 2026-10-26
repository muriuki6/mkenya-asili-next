import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { notificationTemplates } from "@/db/schema";

export const BUILT_IN = {
  "order.confirmed": { title: "Order confirmed", body: "Thanks — your order of {count} bracelet{plural} is confirmed." },
  "order.awaiting_payment": { title: "Order received — awaiting payment", body: "Your order of {count} bracelet{plural} is reserved and will be confirmed when your payment completes." }
} as const;
export type TemplateKey = keyof typeof BUILT_IN;

/** Use configured wording when available, otherwise fill the built-in message. */
export async function renderTemplate(key: TemplateKey, vars: { count: number }) {
  const [row] = await db.select().from(notificationTemplates).where(eq(notificationTemplates.key, key)).limit(1);
  const template = row ?? BUILT_IN[key];
  const fill = (value: string) => value.replaceAll("{count}", String(vars.count)).replaceAll("{plural}", vars.count === 1 ? "" : "s");
  return { title: fill(template.title), body: fill(template.body) };
}

export const TEMPLATE_KEYS = {
  "order.confirmed": "Order confirmed (no online payment connected)",
  "order.awaiting_payment": "Order received, awaiting payment"
} as const;
