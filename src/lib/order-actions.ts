"use server";

import { redirect } from "next/navigation";
import { randomBytes } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { withBusyRetry } from "@/db/retry";
import { db } from "@/db/client";
import { orders, orderItems, bracelets, discountCodes, orderTracking } from "@/db/schema";
import { computeTotals, discountAmountUSD, discountProblem, shippingFor } from "@/lib/pricing";
import { activeShipping, findDiscount, getSettings, minOrderUSD, taxRule } from "@/lib/settings";
import { checkoutSchema } from "@/lib/validation";
import { getCurrentUser } from "@/lib/auth";
import { getCartItems } from "@/lib/cart";
import { clearCartCookie } from "@/lib/cart-actions";
import { receiptAmount } from "@/lib/money";
import { recordSaleMovement } from "@/lib/inventory";
import { notify } from "@/lib/notify";
import { renderTemplate } from "@/lib/templates";
import { availableMethods, paymentsEnabled } from "@/lib/payments/config";
import { normaliseKenyanMsisdn } from "@/lib/payments/phone";
import { toMinor } from "@/lib/payments/money";
import { PaymentError, startCardPayment, startMpesaPayment } from "@/lib/payments/service";

export async function placeOrderAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/checkout");

  const raw = {
    checkoutKey: String(formData.get("checkoutKey") ?? ""),
    shippingName: String(formData.get("shippingName") ?? ""),
    shippingLine1: String(formData.get("shippingLine1") ?? ""),
    shippingCity: String(formData.get("shippingCity") ?? ""),
    shippingCounty: String(formData.get("shippingCounty") ?? ""),
    shippingCountry: String(formData.get("shippingCountry") ?? ""),
    customerPhone: String(formData.get("customerPhone") ?? ""),
    shippingInstructions: String(formData.get("shippingInstructions") ?? ""),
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

  const items = await getCartItems({ includeUnavailable: true });
  if (items.length === 0) {
    redirect("/cart?error=" + encodeURIComponent("Your cart is empty."));
  }
  if (items.some((item) => !item.available)) redirect(`/cart?error=${encodeURIComponent("A piece in your cart is no longer available. Review your cart and try again.")}`);

  // Everything below is priced on the server from database rows: prices, the
  // minimum order, delivery, any discount and tax. Nothing numeric comes from the browser.
  const subtotal = items.reduce((sum, i) => sum + i.priceUSD, 0);
  const settings = await getSettings();
  const min = minOrderUSD(settings);
  if (min > 0 && subtotal < min) {
    redirect(`/checkout?error=${encodeURIComponent(`The minimum order is $${min.toFixed(2)}.`)}`);
  }
  const ship = shippingFor(await activeShipping(), String(formData.get("shippingMethodId") ?? "") || null, parsed.data.shippingCountry, subtotal);
  if (ship.error) redirect(`/checkout?error=${encodeURIComponent(ship.error)}`);
  const codeText = String(formData.get("discountCode") ?? "").trim();
  const discount = codeText ? await findDiscount(codeText) : null;
  if (codeText) {
    const problem = discountProblem(discount, subtotal);
    if (problem) redirect(`/checkout?error=${encodeURIComponent(problem)}`);
  }
  const totals = computeTotals({
    subtotalUSD: subtotal,
    discountUSD: discount ? discountAmountUSD(discount, subtotal) : 0,
    shippingUSD: ship.amountUSD,
    tax: taxRule(settings)
  });
  const cur = parsed.data.currency;
  const amt = {
    subtotal: receiptAmount(totals.subtotalUSD, cur),
    discount: receiptAmount(totals.discountUSD, cur),
    shipping: receiptAmount(totals.shippingUSD, cur),
    tax: receiptAmount(totals.taxUSD, cur)
  };
  // The total is the sum of the rounded parts, so a receipt always adds up.
  const grandTotalMinor = toMinor(amt.subtotal) - toMinor(amt.discount) + toMinor(amt.shipping) + toMinor(amt.tax);
  const grandTotal = grandTotalMinor / 100;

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
        orderRef: `MK-${new Date().getUTCFullYear()}-${randomBytes(10).toString("hex").toUpperCase()}`,
        checkoutKey: parsed.data.checkoutKey,
        customerName: user.name,
        customerEmail: user.email,
        customerPhone: parsed.data.customerPhone,
        shippingCounty: parsed.data.shippingCounty,
        shippingInstructions: parsed.data.shippingInstructions || null,
        status: "PENDING", // Payment and acceptance are distinct; the admin confirms arranged payments explicitly.
        currency: parsed.data.currency,
        totalAmount: grandTotal,
        totalAmountMinor: grandTotalMinor,
        subtotalAmount: amt.subtotal,
        subtotalAmountMinor: toMinor(amt.subtotal),
        shippingAmount: amt.shipping,
        shippingAmountMinor: toMinor(amt.shipping),
        taxAmount: amt.tax,
        taxAmountMinor: toMinor(amt.tax),
        discountAmount: amt.discount,
        discountAmountMinor: toMinor(amt.discount),
        discountCode: discount && totals.discountUSD > 0 ? discount.code : null,
        shippingMethodName: ship.method?.name ?? null,
        shippingName: parsed.data.shippingName,
        shippingLine1: parsed.data.shippingLine1,
        shippingCity: parsed.data.shippingCity,
        shippingCountry: parsed.data.shippingCountry
      })
      .returning({ id: orders.id });
    if (!order) throw new Error("That order couldn't be placed.");
    await tx.insert(orderTracking).values({ orderId: order.id, status: "PENDING", notes: "Order placed" });

    if (discount && totals.discountUSD > 0) {
      // Compare-and-swap on the use count, so a code with a limit can't be oversold by concurrent orders.
      const used = await tx
        .update(discountCodes)
        .set({ usedCount: sql`${discountCodes.usedCount} + 1` })
        .where(and(eq(discountCodes.id, discount.id), sql`(${discountCodes.maxUses} is null or ${discountCodes.usedCount} < ${discountCodes.maxUses})`))
        .returning({ id: discountCodes.id });
      if (used.length !== 1) throw new Error("That discount code has been fully used.");
    }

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

      // The piece is reserved (SOLD) but only becomes the buyer's on payment confirmation.
      // Compare-and-swap: only a piece still IN_STOCK can be taken, so a
      // concurrent buyer loses cleanly even if both passed the check above.
      const taken = await tx
        .update(bracelets)
        .set({ status: "SOLD" })
        .where(and(eq(bracelets.id, item.id), eq(bracelets.status, "IN_STOCK")))
        .returning({ id: bracelets.id });
      if (taken.length !== 1) {
        throw new Error(`${item.designName} (${item.code}) is no longer available.`);
      }

      const [orderItem] = await tx
        .insert(orderItems)
        .values({ orderId: order.id, braceletId: item.id, unitPrice: receiptAmount(item.priceUSD, parsed.data.currency), unitPriceMinor: toMinor(receiptAmount(item.priceUSD, parsed.data.currency)), unitPriceUSD: item.priceUSD })
        .returning({ id: orderItems.id });
      if (!orderItem) throw new Error("That order couldn't be placed.");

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
    const [existing] = await db.select({ id: orders.id }).from(orders)
      .where(and(eq(orders.userId, user.id), eq(orders.checkoutKey, parsed.data.checkoutKey))).limit(1);
    if (existing) redirect(`/account/orders/${existing.id}`);
    const message = err instanceof Error ? err.message : "That order couldn't be placed.";
    redirect(`/cart?error=${encodeURIComponent(message)}`);
  }

  await clearCartCookie();

  if (live) {
    const orderRef = { id: orderId, totalAmount: grandTotal, totalAmountMinor: grandTotalMinor, currency: "KES" as const };
    let cardUrl: string | null = null;
    try {
      if (method === "MPESA") await startMpesaPayment(orderRef, phone);
      else cardUrl = (await startCardPayment(orderRef, { email: user.email, name: user.name })).redirectUrl;
    } catch (err) {
      // The payment failed to start; its pieces were released with it.
      const message = err instanceof PaymentError ? err.message : "We could not start the payment. Nothing was charged.";
      redirect(`/cart?error=${encodeURIComponent(message)}`);
    }
    await notify({ userId: user.id, type: "ORDER", ...(await renderTemplate("order.awaiting_payment", { count: items.length })) });
    redirect(cardUrl ?? `/account/orders/${orderId}`);
  }

  await notify({ userId: user.id, type: "ORDER", ...(await renderTemplate("order.confirmed", { count: items.length })) });

  redirect(`/account/orders/${orderId}`);
}
