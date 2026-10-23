import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { payments } from "@/db/schema";
import { callbackSecretOk, parseStkCallback } from "@/lib/payments/mpesa";
import { noteLateSuccess, recordReceipt, verifyPayment } from "@/lib/payments/service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Safaricom posts the STK result here. Daraja does not sign callbacks, so:
 *  1. the URL carries a long secret segment (wrong secret → plain 404);
 *  2. the body is only a claim — the payment is settled by asking Safaricom
 *     (STK Query), never from this body;
 *  3. replays are recorded once and are idempotent in any case.
 */
export async function POST(req: Request, { params }: { params: { secret: string } }) {
  const expected = process.env.MPESA_CALLBACK_SECRET ?? "";
  if (!callbackSecretOk(params.secret, expected)) return new NextResponse("Not found", { status: 404 });

  const body = await req.json().catch(() => null);
  const cb = parseStkCallback(body);
  const ok = NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
  if (!cb) return ok;

  await recordReceipt("mpesa", `${cb.checkoutRequestId}:${cb.resultCode}`);
  const p = await db.select().from(payments).where(eq(payments.providerRef, cb.checkoutRequestId)).get();
  if (!p || p.provider !== "mpesa") return ok;

  try {
    const res = await verifyPayment(p.id, "callback", { amountMinor: cb.resultCode === 0 && cb.amount !== undefined ? Math.round(cb.amount * 100) : undefined });
    if (res.kind === "already-final" && res.status !== "SUCCEEDED" && cb.resultCode === 0) {
      // Money was taken after we gave up on this payment: flag it for the admin to reconcile.
      await noteLateSuccess(p.id, res.status, { receipt: cb.receipt, amount: cb.amount });
    }
  } catch (err) {
    console.error("[payments] callback verification failed", err);
  }
  return ok;
}
