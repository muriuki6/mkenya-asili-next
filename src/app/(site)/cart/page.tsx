import type { Metadata } from "next";
import Link from "next/link";
import { getCartItems } from "@/lib/cart";
import { getDesignImages } from "@/lib/queries/design-images";
import { Swatch } from "@/components/ui/Swatch";
import { Container } from "@/components/ui/Container";
import { AIcon, PILL_OUTLINE, PILL_SOLID } from "@/components/account/AccountBits";
import { formatUSD, formatKes, usdToKes, LEDGER_SPLIT } from "@/lib/money";
import RemoveFromCartButton from "@/components/shop/RemoveFromCartButton";
import { SummaryDisclosure } from "@/components/shop/SummaryDisclosure";
import { MobileCheckoutBar } from "@/components/shop/MobileCheckoutBar";
import {
  BackLink,
  ClipboardMark,
  EditionPill,
  LockMark,
  OneOffPill,
  SecureNote,
  SummaryCard,
  SUMMARY_CTA,
  TitleBlock,
  VerifiedPill
} from "@/components/shop/OrderBits";

export const metadata: Metadata = { title: "Your cart" };

export default async function CartPage() {
  const items = await getCartItems();
  const total = items.reduce((sum, i) => sum + i.priceUSD, 0);
  const count = items.length;
  // Each item shows its own primary photograph; the drawn colourway is only the fallback.
  const photos = new Map<string, { id: string; alt: string } | null>();
  for (const designId of new Set(items.map((i) => i.designId))) {
    const imgs = await getDesignImages(designId);
    photos.set(designId, imgs[0] ? { id: imgs[0].id, alt: imgs[0].alt } : null);
  }

  const totalKes = formatKes(usdToKes(total));
  const split = [
    { label: "The maker", share: LEDGER_SPLIT.ARTISAN },
    { label: "Running the platform", share: LEDGER_SPLIT.PLATFORM },
    { label: "Community initiatives", share: LEDGER_SPLIT.COMMUNITY }
  ];

  return (
    <>
      <Container className="pb-32 pt-3 sm:pt-5 lg:pb-24">
        <BackLink href="/shop">Continue Shopping</BackLink>
        <div className="mt-2">
          <TitleBlock
            icon={<AIcon name="cart" size={32} />}
            title="Your Cart"
            lede={
              count > 0
                ? "Review your items and proceed to checkout."
                : "Nothing in your cart yet."
            }
          />
        </div>

        {items.length === 0 ? (
          <div className="mt-8 rounded-[1.5rem] bg-white p-6 text-center ring-1 ring-brand/10 shadow-[0_22px_48px_-34px_rgb(var(--hair-rgb)/0.5)] sm:p-10">
            <p className="font-display text-[1.5rem] font-semibold text-ink">Your cart is empty</p>
            <p className="mx-auto mt-2 max-w-md text-[1rem] leading-relaxed text-ink/75">
              Each bracelet is a unique, one-off piece, and nothing is restocked. Browse the collection to find yours.
            </p>
            <div className="mt-6 flex justify-center">
              <Link href="/shop" className={PILL_SOLID}>
                Browse the collection
                <AIcon name="arrow" size={17} />
              </Link>
            </div>
            <ul className="mt-8 grid gap-5 border-t border-ink/10 pt-7 text-left sm:grid-cols-3">
              {[
                { t: "One of a kind", b: "Every bracelet is made once. Nothing is restocked." },
                { t: "A passport with every piece", b: "Its maker, community and pattern meaning, on record." },
                { t: "Named makers", b: `${Math.round(LEDGER_SPLIT.ARTISAN * 100)} percent of each sale goes to the artisan.` }
              ].map((x) => (
                <li key={x.t} className="flex items-start gap-3.5">
                  <span aria-hidden="true" className="mt-0.5 grid h-9 w-9 flex-none place-items-center rounded-full bg-brand-tint/70">
                    <span className="h-2.5 w-2.5 rounded-full bg-brand" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-[1.05rem] text-ink">{x.t}</p>
                    <p className="mt-1 text-[0.875rem] leading-relaxed text-stone">{x.b}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-[minmax(0,1fr)_21rem] md:gap-8 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-10">
            <section aria-label="Items in your cart" className="min-w-0">
              <ul className="space-y-4">
                {items.map((item) => {
                  const photo = photos.get(item.designId);
                  return (
                    <li
                      key={item.id}
                      className="flex flex-col gap-4 rounded-[1.5rem] bg-white p-4 ring-1 ring-brand/10 shadow-[0_22px_48px_-34px_rgb(var(--hair-rgb)/0.5)] sm:flex-row sm:gap-5 sm:p-5 md:flex-col md:gap-4 md:p-4 lg:flex-row lg:gap-5 lg:p-5"
                    >
                      <div className="relative h-[11rem] w-full flex-none overflow-hidden rounded-2xl bg-bone-dim sm:h-[9.5rem] sm:w-[11.5rem] md:h-[11rem] md:w-full lg:h-[9.5rem] lg:w-[11.5rem]">
                        {photo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={`/api/product-image/${photo.id}?size=thumb`}
                            alt={photo.alt}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="grid h-full w-full place-items-center">
                            <Swatch colors={item.designColors} size={84} beads={24} label={`Colourway of ${item.designName}`} />
                          </div>
                        )}
                        <div className="absolute right-2 top-2">
                          <RemoveFromCartButton braceletId={item.id} variant="icon" />
                        </div>
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col gap-3">
                        <div className="flex min-w-0 items-start justify-between gap-4">
                          <div className="min-w-0">
                            <EditionPill code={item.code} number={item.editionNumber} size={item.editionSize} />
                            <h2 className="mt-2 font-display text-[1.45rem] font-semibold leading-tight [overflow-wrap:anywhere]">
                              <Link href={`/shop/${item.code}`} className="hit-link text-ink transition-colors duration-200 hover:text-brand">
                                {item.designName}
                              </Link>
                            </h2>
                            <p className="mt-1 text-[0.9375rem] text-ink/75 [overflow-wrap:anywhere]">
                              By {item.artisanName} &middot; {item.communityName}
                            </p>
                          </div>
                          <p className="flex-none text-right">
                            <span className="block font-display text-[1.45rem] font-semibold leading-tight tabular-nums text-ink">
                              {formatKes(usdToKes(item.priceUSD))}
                            </span>
                            <span className="block text-[0.8125rem] tabular-nums text-stone">{formatUSD(item.priceUSD)}</span>
                          </p>
                        </div>

                        <div>
                          <VerifiedPill />
                        </div>

                        <div className="mt-auto flex flex-col gap-3">
                          <OneOffPill className="self-start" />
                          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                            {/* The order button, on every screen size and without opening anything. */}
                            <Link
                              href="/checkout"
                              aria-label={`Order now: ${item.designName}`}
                              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border-[1.5px] border-brand bg-white px-6 text-[0.9375rem] font-semibold text-brand-deep transition-colors hover:bg-brand-tint/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                            >
                              <ClipboardMark size={19} />
                              Order
                            </Link>
                            <RemoveFromCartButton braceletId={item.id} name={item.designName} />
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <p className="mt-6">
                <Link href="/shop" className={PILL_OUTLINE + " !min-h-[3rem] !border-ink/70 !text-ink hover:!bg-ink/[0.04]"}>
                  <AIcon name="arrow" size={18} className="rotate-180" />
                  Continue Shopping
                </Link>
              </p>
            </section>

            {/* ── Summary ── */}
            <aside className="order-first md:order-last md:sticky md:top-28 md:self-start">
              <SummaryDisclosure title="Summary" amount={totalKes}>
                <SummaryCard
                  lines={[
                    { label: "Subtotal", value: totalKes, sub: `${formatUSD(total)} · KSh is indicative` },
                    { label: "Shipping", value: <span className="font-normal text-ink/75">Calculated at checkout</span> }
                  ]}
                  total={{ label: "Total", value: totalKes, sub: `${formatUSD(total)} before shipping` }}
                >
                  <Link href="/checkout" className={SUMMARY_CTA}>
                    <LockMark size={20} />
                    Proceed to Checkout
                    <AIcon name="arrow" size={18} />
                  </Link>
                  <SecureNote />
                  {/* What the money becomes, before the sale rather than after. */}
                  <details className="group rounded-xl border border-ink/10 px-4 py-3 text-[0.875rem] text-ink/80">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-medium text-ink [&::-webkit-details-marker]:hidden">
                      Where this goes
                      <AIcon name="chevron" size={16} className="transition-transform group-open:rotate-90" />
                    </summary>
                    <ul className="mt-3 space-y-2">
                      {split.map((s) => (
                        <li key={s.label} className="flex items-baseline justify-between gap-4">
                          <span>{s.label}</span>
                          <span className="tabular-nums text-ink">{Math.round(s.share * 100)}%</span>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-3 text-[0.8125rem] leading-relaxed text-stone">
                      Duties and shipping are quoted to you before payment, so the total above is the total you pay.
                    </p>
                  </details>
                </SummaryCard>
              </SummaryDisclosure>
            </aside>
          </div>
        )}
      </Container>

      {count > 0 && <MobileCheckoutBar href="/checkout" label="Order" amount={totalKes} />}
    </>
  );
}
