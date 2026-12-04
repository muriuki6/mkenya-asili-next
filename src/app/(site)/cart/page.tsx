import type { Metadata } from "next";
import Link from "next/link";
import { getCartItems } from "@/lib/cart";
import { getDesignImages } from "@/lib/queries/design-images";
import { Photo } from "@/components/media/Photo";
import { Swatch } from "@/components/ui/Swatch";
import { LinkButton } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { PageHeader } from "@/components/ui/PageHeader";
import { formatUSD, formatKes, usdToKes } from "@/lib/money";
import RemoveFromCartButton from "@/components/shop/RemoveFromCartButton";
import { SummaryDisclosure } from "@/components/shop/SummaryDisclosure";
import { MobileCheckoutBar } from "@/components/shop/MobileCheckoutBar";
import { ClearCartButton } from "@/components/shop/ClearCartButton";

export const metadata: Metadata = { title: "Your cart" };

export default async function CartPage({ searchParams }: { searchParams: { error?: string } }) {
  const items = await getCartItems({ includeUnavailable: true });
  const availableItems = items.filter((item) => item.available);
  const hasUnavailable = availableItems.length !== items.length;
  const total = availableItems.reduce((sum, i) => sum + i.priceUSD, 0);
  const count = items.length;
  // Each item shows its own primary photograph; the drawn colourway is only the fallback.
  const photos = new Map<string, { id: string; alt: string } | null>();
  for (const designId of new Set(items.map((i) => i.designId))) {
    const imgs = await getDesignImages(designId);
    photos.set(designId, imgs[0] ? { id: imgs[0].id, alt: imgs[0].alt } : null);
  }

  return (
    <>
      <PageHeader
        eyebrow="Your cart"
        title={count > 0 ? `${count} ${count === 1 ? "piece" : "pieces"} in your cart.` : "Nothing in your cart yet."}
        lede="Each bracelet in here is a unique, one-off piece. Nothing is restocked, so an item in your cart is an item that will not come back."
        meta={count > 0 ? <>{formatUSD(total)} before shipping</> : undefined}
        aside={
          count === 0 ? (
            <Photo
              name="craft-basket"
              ratio="wide"
              priority
              sizes="(min-width: 1024px) 42vw, 92vw"
              className="rounded-[14px] shadow-[0_30px_60px_-40px_rgb(20_18_15/0.6)]"
            />
          ) : undefined
        }
        actions={count === 0 ? <LinkButton href="/shop" size="lg">Browse the collection</LinkButton> : undefined}
      />

      <Container className="pb-32 lg:pb-24">
        {searchParams.error && <p role="alert" className="mb-6 rounded-xl border border-danger/25 bg-danger/5 p-4 text-sm text-danger">{searchParams.error}</p>}
            {items.length === 0 ? (
          <ul className="mt-2 grid gap-6 border-t border-ink/12 pt-10 sm:grid-cols-3">
            {[
              { t: "One of a kind", b: "Every bracelet is made once. Nothing is restocked." },
              { t: "A passport with every piece", b: "Its maker, community and pattern meaning, on record." },
              { t: "Named makers", b: "Sixty percent of each sale goes to the artisan." }
            ].map((x) => (
              <li key={x.t} className="flex items-start gap-4">
                <span aria-hidden="true" className="mt-1 grid h-9 w-9 flex-none place-items-center rounded-full border border-brand/30 bg-brand/5">
                  <span className="h-2.5 w-2.5 rounded-full bg-brand" />
                </span>
                <div>
                  <p className="font-display text-[1.05rem] text-ink">{x.t}</p>
                  <p className="mt-1 text-[0.875rem] leading-relaxed text-stone">{x.b}</p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-4 grid gap-8 md:grid-cols-[minmax(0,1fr)_20rem] md:gap-12 lg:gap-20">
            <section aria-label="Items in your cart">
              {hasUnavailable && <p role="status" className="mb-4 rounded-xl border border-danger/25 bg-danger/5 p-4 text-sm text-danger">Some pieces in your cart have sold since you added them. Remove those pieces before checkout.</p>}
              <ul className="space-y-4">
                {items.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-start gap-x-6 gap-y-4 rounded-[14px] border border-ink/12 bg-bone p-5 transition-shadow duration-300 hover:shadow-[0_22px_40px_-30px_rgb(20_18_15/0.5)] sm:flex-nowrap sm:p-6"
                  >
                    <div className="relative h-[88px] w-[112px] flex-none overflow-hidden bg-bone-dim">
                      {photos.get(item.designId) ? (
                        <>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={`/api/product-image/${photos.get(item.designId)!.id}?size=thumb`} alt={photos.get(item.designId)!.alt} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                          <span className="absolute bottom-1 right-1 grid h-10 w-10 place-items-center rounded-full border border-bone/70 bg-bone shadow"><Swatch colors={item.designColors} size={34} beads={14} /></span>
                        </>
                      ) : (
                        <div className="grid h-full w-full place-items-center"><Swatch colors={item.designColors} size={72} beads={22} label={`Colourway of ${item.designName}`} /></div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-label uppercase tracking-wider text-brand">
                        {item.code} &middot; Edition {item.editionNumber}/{item.editionSize}
                      </p>
                      <h2 className="mt-2 font-display text-[1.3rem] leading-tight">
                        <Link
                          href={`/shop/${item.code}`}
                          className="hit-link text-ink transition-colors duration-200 hover:text-brand"
                        >
                          {item.designName}
                        </Link>
                      </h2>
                      <p className="mt-2 text-[0.9375rem] text-stone">
                        By {item.artisanName} &middot; {item.communityName}
                      </p>
                      {!item.available && <p className="mt-3 font-mono text-label uppercase tracking-wider text-danger">No longer available</p>}
                      <p className="mt-4">
                        <Link
                          href={`/shop/${item.code}`}
                          className="hit-link font-mono text-label uppercase tracking-wider text-brand transition-colors hover:text-ink"
                        >
                          Read what this pattern means &nearr;
                        </Link>
                      </p>
                      <p className="mt-3 font-mono text-label uppercase tracking-wider text-stone">Quantity 1 · one-off piece</p>
                    </div>

                    <div className="flex w-full items-baseline justify-between gap-4 sm:w-auto sm:flex-col sm:items-end">
                      <span className="font-display text-[1.3rem] tabular-nums text-ink">
                        {item.available ? formatUSD(item.priceUSD) : "Unavailable"}
                      </span>
                      <span className="font-mono text-xs text-stone">{formatKes(usdToKes(item.priceUSD))}</span>
                      <RemoveFromCartButton braceletId={item.id} />
                    </div>
                  </li>
                ))}
              </ul>

              <p className="mt-8">
                <Link
                  href="/shop"
                  className="hit-link font-mono text-label uppercase tracking-wider text-stone underline decoration-1 underline-offset-[6px] transition-colors hover:text-ink"
                >
                  Keep browsing
                </Link>
              </p>
              <div className="mt-4"><ClearCartButton /></div>
            </section>

            {/* ── Summary ── */}
            <aside className="order-first md:order-last md:sticky md:top-28 md:self-start">
              <SummaryDisclosure title="Summary" amount={formatUSD(total)}>
              <div className="rounded-[14px] border border-ink/12 bg-bone p-6 shadow-[0_22px_40px_-34px_rgb(20_18_15/0.45)]">
                <h2 className="hidden font-mono text-label uppercase tracking-wider text-stone md:block">
                  Summary
                </h2>

                <dl className="mt-6 space-y-3.5">
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-[0.9375rem] text-stone">Subtotal</dt>
                    <dd className="font-display text-[1.15rem] tabular-nums text-ink">
                      {formatUSD(total)}
                      <span className="block font-mono text-xs text-stone">{formatKes(usdToKes(total))} indicative</span>
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-[0.9375rem] text-stone">Shipping</dt>
                    <dd className="text-[0.9375rem] text-stone">Calculated at checkout</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4 border-t border-ink/15 pt-4">
                    <dt className="font-display text-[1.1rem] text-ink">Total</dt>
                    <dd className="font-display text-[1.6rem] tabular-nums text-ink">
                      {formatUSD(total)}
                      <span className="block font-mono text-xs text-stone">{formatKes(usdToKes(total))} indicative</span>
                    </dd>
                  </div>
                </dl>

                <div className="mt-8">
                  {hasUnavailable ? <p className="text-sm text-danger">Remove unavailable pieces to continue to checkout.</p> : <LinkButton href="/checkout" size="lg" className="w-full">Proceed to checkout</LinkButton>}
                </div>

                {/* What the money becomes, before the sale rather than after. */}
                <div className="mt-9 border-t border-ink/15 pt-6">
                  <h3 className="font-mono text-label uppercase tracking-wider text-stone">
                    Where this goes
                  </h3>
                  <ul className="mt-4 space-y-2.5 text-[0.8125rem] leading-relaxed text-stone">
                    <li className="flex items-baseline justify-between gap-4">
                      <span>The maker</span>
                      <span className="tabular-nums text-ink">60%</span>
                    </li>
                    <li className="flex items-baseline justify-between gap-4">
                      <span>Running the platform</span>
                      <span className="tabular-nums text-ink">30%</span>
                    </li>
                    <li className="flex items-baseline justify-between gap-4">
                      <span>Community initiatives</span>
                      <span className="tabular-nums text-ink">10%</span>
                    </li>
                  </ul>
                  <p className="mt-4 text-[0.8125rem] leading-relaxed text-stone">
                    Duties and shipping are quoted to you before payment, so the total above is the
                    total you pay.
                  </p>
                </div>
              </div>
              </SummaryDisclosure>
            </aside>
          </div>
        )}
      </Container>

      {count > 0 && !hasUnavailable && <MobileCheckoutBar href="/checkout" label="Proceed to checkout" amount={formatUSD(total)} />}
    </>
  );
}
