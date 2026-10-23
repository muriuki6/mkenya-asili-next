"use server";

import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { withBusyRetry } from "@/db/retry";
import { db } from "@/db/client";
import { orders, orderItems, ledgerEntries, bracelets } from "@/db/schema";
import { checkoutSchema } from "@/lib/validation";
import { getCurrentUser } from "@/lib/auth";
import { getCartItems } from "@/lib/cart";
import { clearCartCookie } from "@/lib/cart-actions";
import { splitAmount, receiptAmount } from "@/lib/money";
import { recordSaleMovement } from "@/lib/inventory";
import { notify } from "@/lib/notify";
import { availableMethods, paymentsEnabled } from "@/lib/payments/config";
import { normaliseKenyanMsisdn } from "@/lib/payments/phone";
import { PaymentError, startCardPayment, startMpesaPayment } from "@/lib/payments/service";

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
  // When a payment provider is configured, checkout takes REAL payment: the order is
  // created PENDING and only becomes PAID when the provider confirms it. With no
  // provider configured the long-standing behaviour is kept (see the notice shown at checkout).
  const live = paymentsEnabled();
  const methods = availableMethods();
  const method = String(formData.get("paymentMethod") ?? "");
  const phone = String(formData.get("mpesaPhone") ?? "");
  if (live) {
    raw.currency = "KES"; // payments are taken in shillings
    const usable = (method === "MPESA" && methods.mpesa) || (method === "CARD" && methods.card);
    if (!usable) redirect(`/checkout?error=${encodeURIComponent("Choose how you would like to pay.")}`);
    if (method === "MPESA" && !normaliseKenyanMsisdn(phone)) {
      redirect(`/checkout?error=${encodeURIComponent("Enter a valid Kenyan mobile number, like 0712 345 678.")}`);
    }
  }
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
  // transaction, so two customers can't both buy the same
  // one-of-a-kind bracelet in a race.
  let orderId: string;
  try {
    orderId = await withBusyRetry(() => db.transaction(async (tx) => {
    const [order] = await tx
      .insert(orders)
      .values({
        userId: user.id,
        status: live ? "PENDING" : "PAID", // PENDING until the provider confirms; PAID at once only when no gateway is configured
        currency: parsed.data.currency,
        totalAmount: receiptAmount(total, parsed.data.currency),
        shippingName: parsed.data.shippingName,
        shippingLine1: parsed.data.shippingLine1,
        shippingCity: parsed.data.shippingCity,
        shippingCountry: parsed.data.shippingCountry
      })
      .returning({ id: orders.id });
    if (!order) throw new Error("That order couldn't be placed.");

    // Stock movements are grouped by design so a two-piece order of the same
    // design writes one movement of -2 rather than two of -1. The history
    // should read as what happened to the catalogue, not as a list of cart lines.
    const perDesign = new Map<string, { name: string; pieces: number }>();

    for (const item of items) {
      const [current] = await tx
        .select({ status: bracelets.status })
        .from(bracelets)
        .where(eq(bracelets.id, item.id));
      if (!current || current.status !== "IN_STOCK") {
        throw new Error(`${item.designName} (${item.code}) is no longer available.`);
      }

      // With live payments the piece is reserved (SOLD) but only becomes the buyer's on payment.
      // Compare-and-swap: only a piece still IN_STOCK can be taken, so a
      // concurrent buyer loses cleanly even if both passed the check above.
      const taken = await tx
        .update(bracelets)
        .set(live ? { status: "SOLD" } : { status: "SOLD", ownerId: user.id })
        .where(and(eq(bracelets.id, item.id), eq(bracelets.status, "IN_STOCK")))
        .returning({ id: bracelets.id });
      if (taken.length !== 1) {
        throw new Error(`${item.designName} (${item.code}) is no longer available.`);
      }

      const [orderItem] = await tx
        .insert(orderItems)
        .values({ orderId: order.id, braceletId: item.id, unitPrice: receiptAmount(item.priceUSD, parsed.data.currency) })
        .returning({ id: orderItems.id });
      if (!orderItem) throw new Error("That order couldn't be placed.");

      // The impact ledger is written when money has actually arrived (payment SUCCEEDED).
      if (!live) {
        const split = splitAmount(item.priceUSD);
        await tx.insert(ledgerEntries)
          .values([
            { orderItemId: orderItem.id, bucket: "ARTISAN", amountUSD: split.ARTISAN },
            { orderItemId: orderItem.id, bucket: "PLATFORM", amountUSD: split.PLATFORM },
            { orderItemId: orderItem.id, bucket: "COMMUNITY", amountUSD: split.COMMUNITY }
          ]);
      }

      const existing = perDesign.get(item.designId);
      if (existing) existing.pieces += 1;
      else perDesign.set(item.designId, { name: item.designName, pieces: 1 });
    }

    // Written with the caller's transaction, so stock and the order commit
    // together. If either fails, neither lands and the ledger never claims a
    // sale that did not happen.
    for (const [designId, agg] of perDesign) {
      await recordSaleMovement(tx as never, {
        designId,
        designName: agg.name,
        pieces: agg.pieces,
        customerName: user.name
      });
    }

    return order.id;
  }));
  } catch (err) {
    const message = err instanceof Error ? err.message : "That order couldn't be placed.";
    redirect(`/cart?error=${encodeURIComponent(message)}`);
  }

  await clearCartCookie();

  if (live) {
    const orderRef = { id: orderId, totalAmount: receiptAmount(total, "KES"), currency: "KES" as const };
    let cardUrl: string | null = null;
    try {
      if (method === "MPESA") await startMpesaPayment(orderRef, phone);
      else cardUrl = (await startCardPayment(orderRef, { email: user.email, name: user.name })).redirectUrl;
    } catch (err) {
      // The payment failed to start; its pieces were released with it.
      const message = err instanceof PaymentError ? err.message : "We could not start the payment. Nothing was charged.";
      redirect(`/cart?error=${encodeURIComponent(message)}`);
    }
    await notify({ userId: user.id, type: "ORDER", title: "Order received — awaiting payment", body: `Your order of ${items.length} bracelet${items.length === 1 ? "" : "s"} is reserved and will be confirmed when your payment completes.` });
    redirect(cardUrl ?? `/account/orders/${orderId}`);
  }

  await notify({
    userId: user.id,
    type: "ORDER",
    title: "Order confirmed",
    body: `Thanks — your order of ${items.length} bracelet${items.length === 1 ? "" : "s"} is confirmed.`
  });

  redirect(`/account/orders/${orderId}`);
}
