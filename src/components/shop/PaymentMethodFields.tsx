"use client";

import { useState } from "react";
import { Field, TextInput } from "@/components/ui/Field";

/** Payment choice at checkout. Only methods that are actually configured are passed in. */
export function PaymentMethodFields({ mpesa, card, defaultPhone }: { mpesa: boolean; card: boolean; defaultPhone?: string }) {
  const [method, setMethod] = useState<"MPESA" | "CARD">(mpesa ? "MPESA" : "CARD");
  const opt = (value: "MPESA" | "CARD", title: string, body: string) => (
    <label className={`flex cursor-pointer gap-3 rounded-[10px] border p-4 ${method === value ? "border-brand bg-brand/5" : "border-ink/20"}`}>
      <input type="radio" name="paymentMethod" value={value} checked={method === value} onChange={() => setMethod(value)} className="mt-1 accent-[#A81C28]" />
      <span>
        <span className="block text-[0.9375rem] font-medium text-ink">{title}</span>
        <span className="mt-0.5 block text-[0.8125rem] text-stone">{body}</span>
      </span>
    </label>
  );
  return (
    <fieldset className="mt-10">
      <legend className="text-title-sm text-ink">Payment</legend>
      <div className="mt-5 grid gap-3">
        {mpesa && opt("MPESA", "M-Pesa", "We send a prompt to your phone. You enter your M-Pesa PIN on the phone — never on this website.")}
        {card && opt("CARD", "Card (Visa / Mastercard)", "You will enter your card details on our payment provider's secure page, including 3-D Secure if your bank asks.")}
      </div>
      {method === "MPESA" && (
        <div className="mt-6 max-w-sm">
          <Field label="M-Pesa phone number" htmlFor="mpesaPhone" hint="The Safaricom number that will receive the prompt.">
            <TextInput id="mpesaPhone" name="mpesaPhone" type="tel" inputMode="tel" autoComplete="tel" placeholder="0712 345 678" required defaultValue={defaultPhone} />
          </Field>
        </div>
      )}
      <p className="mt-4 text-[0.8125rem] text-stone">Payment is in Kenyan shillings. Your piece is reserved while you pay and returned to the shop if the payment does not complete.</p>
    </fieldset>
  );
}
