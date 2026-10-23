import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { payments } from "@/db/schema";
import { recordReceipt, verifyPayment } from "@/lib/payments/service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Pesapal's IPN. The query string is only a pointer ("go and look"): the status is read back from Pesapal. */
async function handle(req: Request) {
  const u = new URL(req.url);
  const tracking = u.searchParams.get("OrderTrackingId") ?? "";
  const reference = u.searchParams.get("OrderMerchantReference") ?? "";
  const type = u.searchParams.get("OrderNotificationType") ?? "IPNCHANGE";
  const reply = (status: number) => NextResponse.json({ orderNotificationType: type, orderTrackingId: tracking, orderMerchantReference: reference, status });
  if (!tracking) return reply(500);
  await recordReceipt("pesapal", `${tracking}:${new Date().toISOString().slice(0, 16)}`);
  const p = await db.select().from(payments).where(eq(payments.providerRef, tracking)).get();
  if (!p || p.provider !== "pesapal") return reply(200);
  try {
    await verifyPayment(p.id, "callback");
  } catch (err) {
    console.error("[payments] IPN verification failed", err);
    return reply(500); // Pesapal will retry
  }
  return reply(200);
}
export const GET = handle;
export const POST = handle;
