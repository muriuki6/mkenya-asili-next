import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getBraceletByCode } from "@/lib/queries/bracelet";
import { Swatch } from "@/components/ui/Swatch";
import { Container, Section } from "@/components/ui/Container";
import { PillCta } from "@/components/home/PillCta";
import { formatUSD, formatKes, usdToKes, availablePieceLabel } from "@/lib/money";
import { ProductGallery } from "@/components/shop/ProductGallery";
import { getDesignImages } from "@/lib/queries/design-images";
import AddToCartButton from "@/components/shop/AddToCartButton";
import { WishlistButton } from "@/components/shop/WishlistButton";
import { StickyBuyBar } from "@/components/shop/StickyBuyBar";
import { getCurrentUser } from "@/lib/auth";
import { isDesignInWishlist } from "@/lib/queries/wishlist";
import { rethrowIfDynamic } from "@/lib/dynamic";

export async function generateMetadata({ params }: { params: { code: string } }): Promise<Metadata> {
  const bracelet = await getBraceletByCode(params.code);
  if (!bracelet) return { title: "Bracelet not found" };
  return {
    title: bracelet.design.name,
    description: `${bracelet.design.name}, made by ${bracelet.artisan.name} in ${bracelet.community.name}, Kenya. One-off, registered, with a digital passport.`
  };
}

const PILL =
  "inline-flex max-w-full items-center rounded-full border border-brand/25 bg-brand-tint/40 px-3 py-1 font-mono text-label uppercase tracking-wider text-brand-deep [overflow-wrap:anywhere]";
const PILL_PLAIN =
  "inline-flex max-w-full items-center rounded-full border border-ink/12 bg-white px-3 py-1 font-mono text-label uppercase tracking-wider text-stone [overflow-wrap:anywhere]";

function Crumb() {
  return (
    <li aria-hidden="true" className="text-stone/60">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="m9 5 7 7-7 7" />
      </svg>
    </li>
  );
}

/** The mockup's culture cards: each carries its own extracted icon. The text is the design's own record. */
const CULTURE_ICONS = {
  story: "/img/ref/icon-story.webp",
  inspiration: "/img/ref/icon-bulb.webp",
  daily: "/img/ref/icon-people.webp",
  symbols: "/img/ref/icon-pattern.webp",
  tradition: "/img/ref/icon-tree.webp"
} as const;

export default async function ProductDetailPage({ params }: { params: { code: string } }) {
  const bracelet = await getBraceletByCode(params.code);
  if (!bracelet) notFound();

  const images = await getDesignImages(bracelet.design.id);
  const viewer = await getCurrentUser();
  let saved = false;
  if (viewer) {
    try {
      saved = await isDesignInWishlist(viewer.id, bracelet.design.id);
    } catch (error) {
    rethrowIfDynamic(error);
      console.error("[shop] Wishlist state could not be loaded for the product page.", error);
    }
  }
  const colors = bracelet.design.colors.split(",").map((c) => c.trim());
  const stock = bracelet.status === "IN_STOCK" ? 1 : 0;
  const inStock = stock > 0;
  const initial = bracelet.artisan.name.trim().charAt(0).toUpperCase();

  const culture = [
    { icon: CULTURE_ICONS.story, title: "The story", body: bracelet.design.story },
    { icon: CULTURE_ICONS.inspiration, title: "Design inspiration", body: bracelet.design.designInspiration },
    { icon: CULTURE_ICONS.daily, title: "Beadwork in daily life", body: bracelet.design.dailyLifeContext },
    { icon: CULTURE_ICONS.symbols, title: "Symbolic patterns", body: bracelet.design.symbolicPatterns },
    { icon: CULTURE_ICONS.tradition, title: "Living tradition", body: bracelet.design.livingTradition }
  ];

  return (
    <>
      {/* ── The object and the person ── */}
      <Container className="pb-8 pt-5 sm:pb-10 lg:pt-8">
        <nav aria-label="Breadcrumb" className="mb-5 sm:mb-6">
          <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.8125rem] text-stone">
            <li>
              <Link href="/" aria-label="Home" className="grid h-6 w-6 place-items-center text-stone transition-colors hover:text-brand">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M3.500 11 12 3.800 20.500 11M5.500 9.500V20h13V9.500M10 20v-5.500h4V20" />
                </svg>
              </Link>
            </li>
            <Crumb />
            <li>
              <Link href="/shop" className="transition-colors hover:text-brand">
                The Collection
              </Link>
            </li>
            <Crumb />
            <li className="min-w-0">
              <Link href={`/communities/${bracelet.community.slug}`} className="transition-colors hover:text-brand [overflow-wrap:anywhere]">
                {bracelet.community.name}
              </Link>
            </li>
            <Crumb />
            <li aria-current="page" className="min-w-0 font-medium text-ink [overflow-wrap:anywhere]">
              {bracelet.design.name}
            </li>
          </ol>
        </nav>

        <div className="grid gap-7 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-10 lg:gap-14">
          {/* the object */}
          <div className="min-w-0 md:sticky md:top-28 md:self-start">
            <ProductGallery
              images={images}
              name={bracelet.design.name}
              colors={bracelet.design.colors}
              colorLabel={`Exact registered colourway: ${colors.join(", ")}`}
              badge={`${String(stock).padStart(2, "0")} / 01`}
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-ink/10 px-1 pb-3">
              <span className="font-mono text-label uppercase tracking-wider text-stone [overflow-wrap:anywhere]">
                {bracelet.collection || "The Collection"}
              </span>
              <span className="font-mono text-label uppercase tracking-wider text-stone">Unique, one-off work</span>
            </div>

            <p className="mt-3 font-mono text-label tabular-nums tracking-wider text-stone [overflow-wrap:anywhere]">
              {bracelet.code}
            </p>
            <p className="mt-2 text-meta leading-relaxed text-stone">
              {images.length > 0 ? "Photographs of this design. " : ""}The swatch records the exact colours
              registered to this one-off piece.
            </p>
          </div>

          {/* the person, then the price */}
          <div className="min-w-0">
            <div className="flex flex-wrap gap-2">
              <span className={PILL}>{bracelet.community.name}</span>
              {bracelet.collection && <span className={PILL_PLAIN}>{bracelet.collection}</span>}
            </div>

            <h1 className="mt-3 font-display text-[clamp(1.9rem,1.2rem+2.4vw,3rem)] font-semibold leading-[1.05] tracking-[-0.02em] text-ink [overflow-wrap:anywhere]">
              {bracelet.design.name}
            </h1>

            <div className="mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-t border-ink/10 pt-4">
              <div className="min-w-0">
                <p className="font-display text-[2.1rem] font-semibold leading-none lining-nums tabular-nums text-ink">
                  {formatUSD(bracelet.priceUSD)}
                </p>
                <p className="mt-2 font-mono text-label tabular-nums text-stone [overflow-wrap:anywhere]">
                  {formatKes(usdToKes(bracelet.priceUSD))} · indicative Kenya retail
                </p>
              </div>
              <p className="inline-flex items-center gap-2 font-mono text-label uppercase tracking-wider text-brand">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-brand" />
                {availablePieceLabel(stock)}
              </p>
            </div>

            <div id="buy" className="mt-4 grid scroll-mt-24 gap-3 sm:grid-cols-2">
              <AddToCartButton braceletId={bracelet.id} disabled={!inStock} />
              <WishlistButton designId={bracelet.design.id} isInWishlist={saved} returnTo={`/shop/${bracelet.code}`} />
            </div>

            <StickyBuyBar targetId="buy" name={bracelet.design.name} price={formatUSD(bracelet.priceUSD)} available={inStock} />

            <div className="mt-6 rounded-[1.25rem] bg-white p-4 ring-1 ring-brand/10 shadow-[0_24px_50px_-36px_rgb(var(--hair-rgb)/0.5)] sm:p-5">
              <div className="flex items-center gap-3.5">
                <span aria-hidden="true" className="grid h-14 w-14 flex-none place-items-center rounded-full bg-brand-tint/60 font-display text-[1.5rem] font-semibold text-brand-deep ring-2 ring-white">
                  {initial}
                </span>
                <div className="min-w-0">
                  <p className="eyebrow">The maker</p>
                  <h2 className="font-display text-[1.35rem] font-semibold leading-tight text-ink [overflow-wrap:anywhere]">{bracelet.artisan.name}</h2>
                  <p className="text-[0.875rem] text-stone [overflow-wrap:anywhere]">{bracelet.artisan.origin}</p>
                </div>
              </div>

              <dl className="mt-4 grid grid-cols-3 divide-x divide-ink/10 overflow-hidden rounded-2xl bg-brand-tint/25 ring-1 ring-brand/10">
                {[
                  [bracelet.artisan.yearsActive, "Years"],
                  [`${bracelet.artisan.piecesMade}+`, "Pieces"],
                  [bracelet.artisan.countriesReached, "Countries"]
                ].map(([v, k]) => (
                  <div key={k} className="flex min-w-0 flex-col-reverse px-2 py-3 text-center sm:px-3">
                    <dt className="mt-1 font-mono text-label uppercase tracking-wider text-stone [overflow-wrap:anywhere]">{k}</dt>
                    <dd className="font-display text-[1.6rem] font-semibold leading-none lining-nums tabular-nums text-brand-deep">{v}</dd>
                  </div>
                ))}
              </dl>

              <p className="mt-4 font-mono text-label uppercase tracking-wider text-stone">Specialisation</p>
              <p className="mt-1 text-[1rem] leading-relaxed text-ink">{bracelet.artisan.specialization}</p>

              <blockquote className="mt-4 border-l-2 border-brand pl-4">
                <p className="font-display text-[1.15rem] leading-snug text-ink [overflow-wrap:anywhere]">
                  &ldquo;{bracelet.artisan.quote}&rdquo;
                </p>
                <footer className="mt-2 font-mono text-label uppercase tracking-wider text-stone">
                  &mdash; {bracelet.artisan.name}
                </footer>
              </blockquote>

              <p className="mt-4 max-w-prose text-[0.9375rem] leading-relaxed text-stone">{bracelet.artisan.bio}</p>
            </div>
          </div>
        </div>
      </Container>

      {/* ── The culture ── */}
      <Section tone="bone" className="border-y border-ink/10 bg-bone-dim !py-8 sm:!py-10 lg:!py-12">
        <Container>
          <div className="grid items-center gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-10">
            <div className="min-w-0">
              <p className="eyebrow mb-3 flex items-center gap-3">
                <span aria-hidden="true" className="h-px w-8 bg-brand/40" />
                The culture
              </p>
              <h2 className="text-title text-ink">
                What the <span className="text-brand">pattern</span> means
              </h2>
              <p className="lede mt-3 max-w-[34rem] text-stone">
                Recorded with the artisan&rsquo;s community, not invented afterwards. Interpretations can differ between communities and regions — this is the maker&rsquo;s account.
              </p>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/img/ref/culture-hero.webp"
              alt=""
              width={566}
              height={232}
              loading="lazy"
              className="hidden aspect-[566/232] w-full rounded-[1.25rem] object-cover ring-1 ring-brand/10 sm:block"
            />
          </div>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/ref/orn.webp" alt="" aria-hidden="true" width={410} height={40} loading="lazy" className="mx-auto mt-6 h-6 w-auto max-w-full mix-blend-multiply sm:h-7" />

          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
            {culture.map((c, idx) => (
              <li
                key={c.title}
                className={`min-w-0 rounded-[1.25rem] bg-white p-4 ring-1 ring-brand/10 shadow-[0_16px_34px_-26px_rgb(var(--hair-rgb)/0.5)] sm:p-5 ${idx < 3 ? "lg:col-span-2" : "lg:col-span-3"} ${idx === 4 ? "sm:col-span-2 lg:col-span-3" : ""}`}
              >
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.icon} alt="" aria-hidden="true" width={220} height={220} loading="lazy" className="h-12 w-12 flex-none mix-blend-multiply" />
                  <h3 className="min-w-0 font-display text-[1.2rem] font-semibold leading-tight text-ink [overflow-wrap:anywhere]">{c.title}</h3>
                </div>
                <p className="mt-3 text-[0.9375rem] leading-relaxed text-stone [overflow-wrap:anywhere]">{c.body}</p>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      {/* ── The product ── */}
      <Section space="tight" className="!py-8 sm:!py-10 lg:!py-12">
        <Container>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-10">
            <div className="min-w-0">
              <p className="eyebrow mb-3 flex items-center gap-3">
                <span aria-hidden="true" className="h-px w-8 bg-brand/40" />
                The product
              </p>
              <h2 className="text-title text-ink">
                One piece. One <span className="text-brand">passport.</span>
              </h2>

              <div className="mt-4 flex flex-wrap gap-2">
                {colors.map((c) => (
                  <span key={c} className={PILL_PLAIN}>
                    {c}
                  </span>
                ))}
              </div>

              <div className="mt-5 overflow-hidden rounded-[1.25rem] ring-1 ring-brand/10">
                {images.length > 0 ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`/api/product-image/${images[0].id}`}
                    alt={images[0].alt}
                    width={images[0].width}
                    height={images[0].height}
                    loading="lazy"
                    className="aspect-[16/9] w-full object-cover"
                  />
                ) : (
                  <div className="grid aspect-[2/1] place-items-center bg-bone-dim sm:aspect-[5/2]">
                    <Swatch colors={bracelet.design.colors} size={180} beads={32} label={`Exact registered colourway: ${colors.join(", ")}`} className="max-h-[80%] w-auto" />
                  </div>
                )}
              </div>

              <p className="mt-5 max-w-prose text-[1rem] leading-relaxed text-stone">
                After checkout, tap the bracelet with a phone — no app needed — to meet the maker again,
                read the piece&rsquo;s story, follow its journey, and see exactly where your purchase&rsquo;s
                money went.
              </p>
              <div className="mt-5">
                <PillCta href={`/bracelet/${bracelet.code}`}>View the passport</PillCta>
              </div>
            </div>

            <div className="relative min-w-0 overflow-hidden rounded-[1.5rem] bg-white p-5 ring-1 ring-brand/10 shadow-[0_30px_70px_-44px_rgb(var(--hair-rgb)/0.55)] sm:p-6">
              <div className="relative z-10 grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-[minmax(0,1fr)_9.5rem]">
                <div className="min-w-0">
                  <p className="font-mono text-label uppercase tracking-wider text-brand">A piece with a record</p>
                  <h3 className="mt-2 font-display text-title-sm text-ink">The bracelet goes further.</h3>
                  <p className="mt-3 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
                    Its NFC tag opens the digital passport: the maker, the community, the story of the pattern,
                    and the journey of this one-off piece.
                  </p>
                  <ul className="mt-4 space-y-3">
                    {[
                      ["/img/ref/pp-fp.webp", "One piece, one record", "Each bracelet is registered once, under its own code."],
                      ["/img/ref/pp-pin.webp", "Where it was made", "The maker, the community and the origin of the pattern."],
                      ["/img/ref/pp-shield.webp", "Where the money went", "How the sale was split between the artisan, the platform and the community."]
                    ].map(([icon, t, d]) => (
                      <li key={t} className="flex items-start gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={icon} alt="" aria-hidden="true" width={40} height={40} loading="lazy" className="h-10 w-10 flex-none mix-blend-multiply" />
                        <div className="min-w-0">
                          <p className="font-display text-[1.05rem] font-semibold leading-tight text-ink [overflow-wrap:anywhere]">{t}</p>
                          <p className="mt-0.5 text-[0.875rem] leading-relaxed text-stone [overflow-wrap:anywhere]">{d}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/img/ref/pp-phone.webp" alt="" aria-hidden="true" width={275} height={425} loading="lazy" className="mx-auto hidden w-[9.5rem] self-start mix-blend-multiply sm:block" />
              </div>

              {!inStock && (
                <p className="relative z-10 mt-5 text-[0.9375rem] leading-relaxed text-stone">
                  This exact piece has found a home. Browse{" "}
                  <Link
                    href={`/shop?community=${bracelet.community.slug}`}
                    className="text-brand underline decoration-1 underline-offset-4 hover:decoration-brand"
                  >
                    more from {bracelet.community.name}
                  </Link>
                  .
                </p>
              )}

              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/img/ref/pp-hills.webp"
                alt=""
                aria-hidden="true"
                width={371}
                height={117}
                loading="lazy"
                className="pointer-events-none relative z-0 -mx-5 -mb-5 mt-4 block w-[calc(100%+2.5rem)] max-w-none opacity-90 mix-blend-multiply [mask-image:linear-gradient(to_top,black_55%,transparent)] sm:-mx-6 sm:-mb-6 sm:w-[calc(100%+3rem)]"
              />
            </div>
          </div>
        </Container>
      </Section>
    </>
  );
}
