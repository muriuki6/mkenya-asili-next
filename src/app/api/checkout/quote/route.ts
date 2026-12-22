import { NextResponse } from "next/server";
import { getCartItems } from "@/lib/cart";
import { computeTotals, discountAmountUSD, discountProblem, shippingFor } from "@/lib/pricing";
import { ipFrom, rateLimit, waitText } from "@/lib/rate-limit";
import { activeShipping, findDiscount, getSettings, minOrderUSD, taxRule } from "@/lib/settings";

export const dynamic = "force-dynamic";

/**
 * Preview of the order totals. Uses exactly the pricing code checkout uses, with
 * prices read from the database for the cart cookie — the browser supplies only
 * the choices (delivery method, country, code), never an amount.
 */
export async function POST(req: Request) {
  let body: { code?: string; methodId?: string; country?: string } = {};
  try { body = await req.json(); } catch { /* empty */ }
  const items = await getCartItems();
  const subtotal = items.reduce((s, i) => s + i.priceUSD, 0);
  const settings = await getSettings();
  const ship = shippingFor(await activeShipping(), body.methodId || null, String(body.country ?? ""), subtotal);
  const code = String(body.code ?? "").trim();
  // A discount box is a guessing target, so tries are limited per visitor (the totals still return).
  const tries = code ? rateLimit(`quote-code:${ipFrom((n) => req.headers.get(n))}`, 40, 10 * 60_000) : null;
  const throttled = tries !== null && !tries.ok;
  const discount = code && !throttled ? await findDiscount(code) : null;
  const discountError = code
    ? throttled
      ? `Too many code attempts. Please try again in ${waitText(tries.retryAfterSec)}.`
      : discountProblem(discount, subtotal)
    : null;
  const tax = taxRule(settings);
  const totals = computeTotals({
    subtotalUSD: subtotal,
    discountUSD: discount && !discountError ? discountAmountUSD(discount, subtotal) : 0,
    shippingUSD: ship.amountUSD,
    tax
  });
  const min = minOrderUSD(settings);
  return NextResponse.json({
    totals,
    taxLabel: tax?.label ?? null,
    taxInclusive: tax?.inclusive ?? false,
    shippingError: ship.error ?? null,
    discountError,
    discountApplied: Boolean(discount && !discountError),
    minOrderUSD: min,
    belowMinimum: min > 0 && subtotal < min
  }, { headers: { "Cache-Control": "no-store" } });
}
