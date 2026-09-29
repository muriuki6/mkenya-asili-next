"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { orders, orderItems, ledgerEntries, bracelets } from "@/db/schema";
import { checkoutSchema } from "@/lib/validation";
import { getCurrentUser } from "@/lib/auth";
import { getCartItems } from "@/lib/cart";
import { clearCartCookie } from "@/lib/cart-actions";
import { splitAmount } from "@/lib/money";
import { recordSaleMovement } from "@/lib/inventory";
import { notify } from "@/lib/notify";

export async function placeOrderAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/checkout");

  const raw = {
    shippingName: String(formData.get("shippingName") ?? ""),
    shippingLine1: String(formData.get("shippingLine1") ?? ""),
    shippingCity: String(formData.get("shippingCity") ?? ""),
    shippingCountry: String(formData.get("shippingCountry") ?? ""),
    currency: String(formData.get("currency") ?? "USD")
  };
  const parsed = checkoutSchema.safeParse(raw);
  if (!parsed.success) {
    const msg = encodeURIComponent(parsed.error.issues[0]?.message ?? "Check the form and try again.");
    redirect(`/checkout?error=${msg}`);
  }

  const items = await getCartItems();
  if (items.length === 0) {
    redirect("/cart?error=" + encodeURIComponent("Your cart is empty."));
  }

  const total = items.reduce((sum, i) => sum + i.priceUSD, 0);

  // Every item's stock status is re-checked and locked inside the same
  // synchronous transaction, so two customers can't both buy the same
  // one-of-a-kind bracelet in a race.
  let orderId: string;
  try {
    orderId = db.transaction((tx) => {
    const order = tx
      .insert(orders)
      .values({
        userId: user.id,
        status: "PAID", // no payment gateway is wired up; see README
        currency: parsed.data.currency,
        totalAmount: total,
        shippingName: parsed.data.shippingName,
        shippingLine1: parsed.data.shippingLine1,
        shippingCity: parsed.data.shippingCity,
        shippingCountry: parsed.data.shippingCountry
      })
      .returning({ id: orders.id })
      .get();

    // Stock movements are grouped by design so a two-piece order of the same
    // design writes one movement of -2 rather than two of -1. The history
    // should read as what happened to the catalogue, not as a list of cart lines.
    const perDesign = new Map<string, { name: string; pieces: number }>();

    for (const item of items) {
      const current = tx
        .select({ status: bracelets.status })
        .from(bracelets)
        .where(eq(bracelets.id, item.id))
        .get();
      if (!current || current.status !== "IN_STOCK") {
        throw new Error(`${item.designName} (${item.code}) is no longer available.`);
      }

      tx.update(bracelets).set({ status: "SOLD", ownerId: user.id }).where(eq(bracelets.id, item.id)).run();

      const orderItem = tx
        .insert(orderItems)
        .values({ orderId: order.id, braceletId: item.id, unitPrice: item.priceUSD })
        .returning({ id: orderItems.id })
        .get();

      const split = splitAmount(item.priceUSD);
      tx.insert(ledgerEntries)
        .values([
          { orderItemId: orderItem.id, bucket: "ARTISAN", amountUSD: split.ARTISAN },
          { orderItemId: orderItem.id, bucket: "PLATFORM", amountUSD: split.PLATFORM },
          { orderItemId: orderItem.id, bucket: "COMMUNITY", amountUSD: split.COMMUNITY }
        ])
        .run();

      const existing = perDesign.get(item.designId);
      if (existing) existing.pieces += 1;
      else perDesign.set(item.designId, { name: item.designName, pieces: 1 });
    }

    // Written with the caller's transaction, so stock and the order commit
    // together. If either fails, neither lands and the ledger never claims a
    // sale that did not happen.
    for (const [designId, agg] of perDesign) {
      recordSaleMovement(tx as never, {
        designId,
        designName: agg.name,
        pieces: agg.pieces,
        customerName: user.name
      });
    }

    return order.id;
  });
  } catch (err) {
    const message = err instanceof Error ? err.message : "That order couldn't be placed.";
    redirect(`/cart?error=${encodeURIComponent(message)}`);
  }

  await clearCartCookie();
  await notify({
    userId: user.id,
    type: "ORDER",
    title: "Order confirmed",
    body: `Thanks — your order of ${items.length} bracelet${items.length === 1 ? "" : "s"} is confirmed.`
  });

  redirect(`/account/orders/${orderId}`);
}
