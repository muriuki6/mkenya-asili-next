"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { checkPaymentAction, type PaymentView } from "@/lib/payment-actions";

const TEXT: Record<string, { title: string; body: string }> = {
  PENDING: { title: "Waiting for your payment", body: "Check your phone and enter your M-Pesa PIN to approve the payment. This page updates by itself." },
  SUCCEEDED: { title: "Payment received", body: "Thank you — your order is confirmed." },
  FAILED: { title: "Payment did not go through", body: "Nothing was charged for this order and your piece has been returned to the shop. You can try again from the cart." },
  CANCELLED: { title: "Payment cancelled", body: "The payment was cancelled, so nothing was charged. Your piece has been returned to the shop." },
  EXPIRED: { title: "Payment timed out", body: "We did not receive a confirmation in time, so the reservation was released. If money left your account, contact us with your order number." }
};

/** Shows the true payment state and, while it is pending, asks the server (which asks the provider) every few seconds. */
export function PaymentPanel({ orderId, initial }: { orderId: string; initial: PaymentView }) {
  const router = useRouter();
  const [view, setView] = useState(initial);
  const [busy, setBusy] = useState(false);
  const ticks = useRef(0);

  async function check() {
    setBusy(true);
    const v = await checkPaymentAction(orderId);
    setBusy(false);
    if (v) {
      setView(v);
      if (v.paymentStatus !== "PENDING") router.refresh();
    }
  }

  useEffect(() => {
    if (view.paymentStatus !== "PENDING") return;
    const t = setInterval(() => {
      if (++ticks.current > 40) return clearInterval(t); // ~2.5 minutes, then the button remains
      void check();
    }, 4000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.paymentStatus]);

  const t = TEXT[view.paymentStatus ?? ""] ?? null;
  if (!t) return null;
  const tone = view.paymentStatus === "SUCCEEDED" ? "border-[#2f7d4f]/40 bg-[#2f7d4f]/5" : view.paymentStatus === "PENDING" ? "border-brand/30 bg-brand/5" : "border-danger/30 bg-danger/5";
  return (
    <div role="status" aria-live="polite" className={`mb-8 rounded-[10px] border p-5 ${tone}`}>
      <p className="font-display text-[1.15rem] text-ink">{t.title}</p>
      <p className="mt-1.5 text-[0.9375rem] text-ink/80">{t.body}</p>
      {view.receipt && <p className="mt-2 font-mono text-[0.75rem] text-stone">Receipt {view.receipt}</p>}
      {view.paymentStatus === "PENDING" && (
        <button type="button" onClick={check} disabled={busy} className="mt-3 text-[0.875rem] text-brand underline disabled:opacity-60">{busy ? "Checking…" : "Check payment now"}</button>
      )}
    </div>
  );
}
