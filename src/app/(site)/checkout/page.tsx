import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCartItems } from "@/lib/cart";
import { getCurrentUser } from "@/lib/auth";
import { placeOrderAction } from "@/lib/order-actions";
import { ProductImage } from "@/components/ui/ProductImage";
import { getPrimaryImageIdsByDesignIds } from "@/lib/queries/design-images";
import { Field, TextInput, Select } from "@/components/ui/Field";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { formatUSD, formatKes, usdToKes } from "@/lib/money";
import { availableMethods, demoOrdersAllowed } from "@/lib/payments/config";
import { PaymentMethodFields } from "@/components/shop/PaymentMethodFields";
import { CheckoutOptions, QuoteTotals } from "@/components/shop/CheckoutOptions";
import { activeShipping } from "@/lib/settings";
import { USD_TO_KES_RATE } from "@/lib/money";
import { SummaryDisclosure } from "@/components/shop/SummaryDisclosure";
import { MobileSubmitBar } from "@/components/shop/MobileCheckoutBar";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage({
  searchParams
}: {
  searchParams: { error?: string };
}) {
  const [user, items] = await Promise.all([getCurrentUser(), getCartItems()]);
  if (!user) redirect("/login?next=/checkout");
  if (items.length === 0) redirect("/cart");
  const photos = await getPrimaryImageIdsByDesignIds([...new Set(items.map((item) => item.designId))]);

  const total = items.reduce((sum, i) => sum + i.priceUSD, 0);
  const shipping = await activeShipping();
  const methods = availableMethods();
  const live = methods.mpesa || methods.card;
  // No gateway and demo orders not switched on: the page says so and takes no order.
  const closed = !live && !demoOrdersAllowed();

  return (
    <Container className="pb-32 pt-10 md:pt-12 lg:pb-24 lg:pt-16">
      <div className="max-w-3xl">
        <p className="eyebrow">Checkout</p>
        <h1 className="mt-6 text-display-2 text-ink">Where should it go?</h1>
      </div>

      {searchParams.error && (
        <div className="mt-8 max-w-prose">
          <Alert tone="error">{searchParams.error}</Alert>
        </div>
      )}

      <div className="mt-8 grid gap-8 md:grid-cols-[minmax(0,1fr)_22rem] md:gap-12 lg:gap-20">
        <form id="checkout-form" action={placeOrderAction} className="max-w-xl">
          <h2 className="text-title-sm text-ink">Delivery</h2>

          <div className="mt-8 space-y-6">
            <Field label="Recipient name" htmlFor="shippingName">
              <TextInput id="shippingName" name="shippingName" required maxLength={120} defaultValue={user.name} />
            </Field>

            <Field label="Street address" htmlFor="shippingLine1">
              <TextInput
                id="shippingLine1"
                name="shippingLine1"
                required
                maxLength={200}
                autoComplete="address-line1"
                placeholder="House and street"
              />
            </Field>

            <div className="grid gap-6 sm:grid-cols-2">
              <Field label="City" htmlFor="shippingCity">
                <TextInput
                  id="shippingCity"
                  name="shippingCity"
                  required
                  maxLength={100}
                  autoComplete="address-level2"
                  placeholder="Nairobi"
                />
              </Field>
              <Field label="Country" htmlFor="shippingCountry">
                <TextInput
                  id="shippingCountry"
                  name="shippingCountry"
                  required
                  maxLength={100}
                  autoComplete="country-name"
                  placeholder="Kenya"
                />
              </Field>
            </div>

            <CheckoutOptions methods={shipping.map((m) => ({ id: m.id, name: m.name, description: "", priceUSD: m.priceUSD, freeOverUSD: m.freeOverUSD, countries: m.countries }))} />

            {!live && (
              <Field
                label="Receipt currency"
                htmlFor="currency"
                hint="How your receipt is written. Prices are held in USD and converted for display."
              >
                <Select id="currency" name="currency" defaultValue="USD">
                  <option value="USD">USD</option>
                  <option value="KES">KES</option>
                </Select>
              </Field>
            )}
          </div>

          {live ? (
            <PaymentMethodFields mpesa={methods.mpesa} card={methods.card} />
          ) : (
            /* Stated plainly, because a checkout that takes money with no gateway
               must never let you think a card was charged. */
            closed ? (
              <div className="mt-10 max-w-prose">
                <Alert tone="info" title="Orders are paused">
                  Online payment isn&rsquo;t connected on this site yet, so orders can&rsquo;t be placed right now. Your cart is
                  saved. Please contact us and we&rsquo;ll arrange your piece with you.
                </Alert>
              </div>
            ) : (
            <div className="mt-10 max-w-prose">
              <Alert tone="info" title="How payment is taken">
                No online payment is connected on this site yet, so no card or M-Pesa charge is made at this step. Placing an
                order records it and reserves your piece straight away; payment is arranged with you directly.
              </Alert>
            </div>
            )
          )}

          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
            <Button type="submit" size="lg" disabled={closed}>
              {live ? "Pay now" : "Place order"}
            </Button>
            <p className="text-[0.8125rem] leading-relaxed text-stone">
              By placing the order you accept our terms of sale and the documented split shown in
              your order.
            </p>
          </div>
        </form>

        {/* ── Summary ── */}
        <aside className="order-first md:order-last md:sticky md:top-28 md:self-start">
          <SummaryDisclosure title="Order summary" amount={formatUSD(total)}>
          <div className="border-t border-ink/15 pt-6">
            <h2 className="font-mono text-label uppercase tracking-wider text-stone">
              Order summary
            </h2>

            <ul className="mt-6 border-t border-ink/12">
              {items.map((item) => (
                <li key={item.id} className="flex items-center gap-4 border-b border-ink/12 py-4">
                  <ProductImage imageId={photos.get(item.designId)?.id} alt={photos.get(item.designId)?.alt ?? `${item.designName} design`} placeholderSize="sm" className="h-12 w-14 flex-none" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[0.9375rem] text-ink">{item.designName}</p>
                    <p className="mt-0.5 font-mono text-label tracking-wider text-stone">
                      {item.code}
                    </p>
                  </div>
                  <span className="flex-none tabular-nums text-[0.9375rem] text-ink">
                    {formatUSD(item.priceUSD)}<small className="ml-2 font-mono text-xs text-stone">{formatKes(usdToKes(item.priceUSD))}</small>
                  </span>
                </li>
              ))}
            </ul>

            <QuoteTotals subtotalUSD={total} kesRate={USD_TO_KES_RATE} />
          </div>
          </SummaryDisclosure>
        </aside>
      </div>

      <MobileSubmitBar formId="checkout-form" label={live ? "Pay now" : "Place order"} amount={formatUSD(total)} disabled={closed} />
    </Container>
  );
}
