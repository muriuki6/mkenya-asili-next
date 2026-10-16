import type { Metadata } from "next";
import Link from "next/link";
import { getCartItems } from "@/lib/cart";
import { Swatch } from "@/components/ui/Swatch";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { PageHeader } from "@/components/ui/PageHeader";
import { formatUSD, formatKes, usdToKes } from "@/lib/money";
import RemoveFromCartButton from "@/components/shop/RemoveFromCartButton";

export const metadata: Metadata = { title: "Your cart" };

export default async function CartPage() {
  const items = await getCartItems();
  const total = items.reduce((sum, i) => sum + i.priceUSD, 0);
  const count = items.length;

  return (
    <>
      <PageHeader
        eyebrow="Your cart"
        title={count > 0 ? `${count} ${count === 1 ? "piece" : "pieces"}, reserved for you.` : "Nothing in your cart yet."}
        lede="Each bracelet in here is a unique, one-off piece. Nothing is restocked, so an item in your cart is an item that will not come back."
        meta={count > 0 ? <>{formatUSD(total)} before shipping</> : undefined}
      />

      <Container className="pb-24">
        {items.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="Your cart is empty"
              body="Browse the collection to find a piece with a story that speaks to you."
              action={<LinkButton href="/shop" size="lg">Browse the collection</LinkButton>}
            />
          </div>
        ) : (
          <div className="mt-4 grid gap-14 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-20">
            <section aria-label="Items in your cart">
              <ul className="border-t border-ink/15">
                {items.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-start gap-x-7 gap-y-4 border-b border-ink/15 py-8 sm:flex-nowrap"
                  >
                    <div className="relative h-[88px] w-[112px] flex-none overflow-hidden bg-bone-dim">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="/img/NFC%20bracelet.jpg" alt="Hand-strung beaded NFC bracelet from the collection" loading="lazy" className="h-full w-full object-cover" />
                      <span className="absolute bottom-1 right-1 grid h-10 w-10 place-items-center rounded-full border border-bone/70 bg-bone shadow"><Swatch colors={item.designColors} size={34} beads={14} /></span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-label uppercase tracking-wider text-brand">
                        {item.code} &middot; Edition {item.editionNumber}/{item.editionSize}
                      </p>
                      <h2 className="mt-2 font-display text-[1.3rem] leading-tight">
                        <Link
                          href={`/shop/${item.code}`}
                          className="text-ink transition-colors duration-200 hover:text-brand"
                        >
                          {item.designName}
                        </Link>
                      </h2>
                      <p className="mt-2 text-[0.9375rem] text-stone">
                        By {item.artisanName} &middot; {item.communityName}
                      </p>
                      <p className="mt-4">
                        <Link
                          href={`/shop/${item.code}`}
                          className="font-mono text-label uppercase tracking-wider text-brand transition-colors hover:text-ink"
                        >
                          Read what this pattern means &nearr;
                        </Link>
                      </p>
                    </div>

                    <div className="flex w-full items-baseline justify-between gap-4 sm:w-auto sm:flex-col sm:items-end">
                      <span className="font-display text-[1.3rem] tabular-nums text-ink">
                        {formatUSD(item.priceUSD)}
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
                  className="font-mono text-label uppercase tracking-wider text-stone underline decoration-1 underline-offset-[6px] transition-colors hover:text-ink"
                >
                  Keep browsing
                </Link>
              </p>
            </section>

            {/* ── Summary ── */}
            <aside className="lg:sticky lg:top-28 lg:self-start">
              <div className="border-t border-ink/15 pt-6">
                <h2 className="font-mono text-label uppercase tracking-wider text-stone">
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
                  <LinkButton href="/checkout" size="lg" className="w-full">
                    Proceed to checkout
                  </LinkButton>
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
            </aside>
          </div>
        )}
      </Container>
    </>
  );
}
