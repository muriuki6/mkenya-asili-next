import { isDesignLive } from "@/lib/catalogue";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getBraceletByCode, getRelatedPieces } from "@/lib/queries/bracelet";
import { Swatch } from "@/components/ui/Swatch";
import { Chip } from "@/components/ui/SectionHeader";
import { Stat } from "@/components/ui/Stat";
import { Container, Section } from "@/components/ui/Container";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { CtaLink } from "@/components/ui/Button";
import { formatUSD, formatKes, usdToKes, availablePieceLabel } from "@/lib/money";
import { ProductGallery } from "@/components/shop/ProductGallery";
import { getDesignImages } from "@/lib/queries/design-images";
import AddToCartButton from "@/components/shop/AddToCartButton";
import { WishlistButton } from "@/components/shop/WishlistButton";
import { StickyBuyBar } from "@/components/shop/StickyBuyBar";

export async function generateMetadata({ params }: { params: { code: string } }): Promise<Metadata> {
  const bracelet = await getBraceletByCode(params.code);
  if (!bracelet) return { title: "Bracelet not found" };
  return {
    title: bracelet.design.seoTitle || bracelet.design.name,
    description: bracelet.design.metaDescription || `${bracelet.design.name}, made by ${bracelet.artisan.name} in ${bracelet.community.name}, Kenya. One-off, registered, with a digital passport.`
  };
}

export default async function ProductDetailPage({ params }: { params: { code: string } }) {
  const bracelet = await getBraceletByCode(params.code);
  if (!bracelet || (bracelet.status === "IN_STOCK" && !isDesignLive(bracelet.design))) notFound();

  const images = await getDesignImages(bracelet.design.id);
  const colors = bracelet.design.colors.split(",").map((c) => c.trim());
  const related = await getRelatedPieces(bracelet.design.id);
  const specs = [["Size", bracelet.size], ["Material", bracelet.material], ["Dimensions", bracelet.dimensions], ["Weight", bracelet.weightGrams ? `${bracelet.weightGrams} g` : null]].filter((r): r is [string, string] => Boolean(r[1]));
  const stock = bracelet.status === "IN_STOCK" ? 1 : 0;
  const inStock = stock > 0;

  return (
    <>
      {/* ── The object and the person ── */}
      <Container className="pb-16 pt-10 lg:pt-14">
        <nav aria-label="Breadcrumb" className="mb-10">
          <ol className="flex flex-wrap items-center gap-2 font-mono text-label uppercase tracking-wider">
            <li>
              <Link href="/shop" className="text-stone transition-colors hover:text-brand">
                The Collection
              </Link>
            </li>
            <li aria-hidden="true" className="text-stone">
              /
            </li>
            <li>
              <Link
                href={`/communities/${bracelet.community.slug}`}
                className="text-stone transition-colors hover:text-brand"
              >
                {bracelet.community.name}
              </Link>
            </li>
            <li aria-hidden="true" className="text-stone">
              /
            </li>
            <li aria-current="page" className="text-ink">
              {bracelet.design.name}
            </li>
          </ol>
        </nav>

        <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-20">
          {/* the object */}
          <div className="lg:sticky lg:top-28 lg:self-start">
            <ProductGallery
              images={images}
              name={bracelet.design.name}
              colors={bracelet.design.colors}
              colorLabel={`Exact registered colourway: ${colors.join(", ")}`}
              badge={`${String(stock).padStart(2, "0")} / 01`}
            />
            <div className="flex items-center justify-between border-b border-ink/12 px-1 py-3.5">
              <span className="font-mono text-label uppercase tracking-wider text-stone">
                {bracelet.collection || "The Collection"}
              </span>
              <span className="font-mono text-label uppercase tracking-wider text-stone">Unique, one-off work</span>
            </div>

            <p className="mt-4 font-mono text-label tabular-nums tracking-wider text-stone">
              {bracelet.code}
            </p>
            <p className="mt-3 text-meta leading-relaxed text-stone">
              {images.length > 0 ? "Photographs of this design. " : ""}The swatch records the exact colours
              registered to this one-off piece.
            </p>
          </div>

          {/* the person, then the price */}
          <div>
            <Chip tone="brand">{bracelet.community.name}</Chip>

            <h1 className="mt-5 text-display-2 text-ink">{bracelet.design.name}</h1>

            <div className="mt-7 flex flex-wrap items-center justify-between gap-5 border-y border-ink/15 py-5">
              <div>
                <p className="font-display text-[2rem] font-medium leading-none tabular-nums text-ink">
                  {formatUSD(bracelet.priceUSD)}
                  {bracelet.compareAtPriceUSD && bracelet.compareAtPriceUSD > bracelet.priceUSD && (
                    <s className="ml-3 text-[1.1rem] font-normal text-stone">{formatUSD(bracelet.compareAtPriceUSD)}</s>
                  )}
                </p>
                <p className="mt-2 font-mono text-label tabular-nums text-stone">
                  {formatKes(usdToKes(bracelet.priceUSD))} · indicative Kenya retail
                </p>
                <p className="mt-2 font-mono text-label uppercase tracking-wider text-brand">
                  {availablePieceLabel(stock)}
                </p>
              </div>
              <div id="buy" className="w-full scroll-mt-24 sm:w-auto sm:min-w-[220px] space-y-2">
                <AddToCartButton braceletId={bracelet.id} disabled={!inStock} />
                <WishlistButton designId={bracelet.design.id} />
              </div>
            </div>

            <StickyBuyBar targetId="buy" name={bracelet.design.name} price={formatUSD(bracelet.priceUSD)} available={inStock} />

            <div className="mt-8 border-t border-ink/15 pt-8">
              <p className="eyebrow">The maker</p>
              <h2 className="mt-3 font-display text-title text-ink">{bracelet.artisan.name}</h2>
              <p className="mt-1.5 text-[0.9375rem] text-stone">{bracelet.artisan.origin}</p>

              <dl className="mt-8 grid grid-cols-3 gap-6 border-y border-ink/15 py-6">
                <Stat value={bracelet.artisan.yearsActive} label="Years" />
                <Stat value={`${bracelet.artisan.piecesMade}+`} label="Pieces" />
                <Stat value={bracelet.artisan.countriesReached} label="Countries" />
              </dl>

              <p className="mt-8 font-mono text-label uppercase tracking-wider text-stone">
                Specialisation
              </p>
              <p className="mt-2 text-[1.05rem] leading-relaxed text-ink">
                {bracelet.artisan.specialization}
              </p>

              <blockquote className="mt-8 border-l-2 border-brand-deep pl-6">
                <p className="font-display text-[1.3rem] leading-snug text-ink">
                  &ldquo;{bracelet.artisan.quote}&rdquo;
                </p>
                <footer className="mt-3 font-mono text-label uppercase tracking-wider text-stone">
                  &mdash; {bracelet.artisan.name}
                </footer>
              </blockquote>

              <p className="mt-8 max-w-prose text-[1.05rem] leading-relaxed text-stone">
                {bracelet.artisan.bio}
              </p>
            </div>
          </div>
        </div>
      </Container>

      {/* ── The culture ── */}
      <Section tone="bone" className="border-y border-ink/12 bg-bone-dim">
        <Container>
          <SectionHeader
            eyebrow="The culture"
            title="What the pattern means"
            lede="Recorded with the artisan's community, not invented afterwards. Interpretations can differ between communities and regions — this is the maker's account."
          />

          <div className="mt-14 grid gap-x-14 gap-y-12 md:grid-cols-2">
            <Prose title="The story" body={bracelet.design.story} />
            <Prose title="Design inspiration" body={bracelet.design.designInspiration} />
            <Prose title="Beadwork in daily life" body={bracelet.design.dailyLifeContext} />
            <Prose title="Symbolic patterns" body={bracelet.design.symbolicPatterns} />
            <Prose title="Living tradition" body={bracelet.design.livingTradition} />
          </div>
        </Container>
      </Section>

      {/* ── The product ── */}
      <Section space="tight">
        <Container>
          <div className="grid gap-12 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-20">
            <div>
              <p className="eyebrow">The product</p>
              <h2 className="mt-4 text-title text-ink">One piece. One passport.</h2>

              <div className="mt-8 flex flex-wrap gap-2">
                {colors.map((c) => (
                  <Chip key={c} tone="neutral">
                    {c}
                  </Chip>
                ))}
              </div>

              <p className="mt-10 max-w-prose text-[1.05rem] leading-relaxed text-stone">
                After checkout, tap the bracelet with a phone — no app needed — to meet the maker again,
                read the piece&rsquo;s story, follow its journey, and see exactly where your purchase&rsquo;s
                money went.
              </p>
              <div className="mt-7">
                <CtaLink href={`/bracelet/${bracelet.code}`}>View the passport</CtaLink>
              </div>
            </div>

            <div className="border-t border-ink/15 pt-8 lg:border-l lg:border-t-0 lg:pl-14 lg:pt-0">
              <p className="font-mono text-label uppercase tracking-wider text-brand">A piece with a record</p>
              <h3 className="mt-3 font-display text-title-sm text-ink">The bracelet goes further.</h3>
              <p className="mt-4 max-w-prose text-[1.05rem] leading-relaxed text-stone">
                Its NFC tag opens the digital passport: the maker, the community, the story of the pattern,
                and the journey of this one-off piece.
              </p>
              {!inStock && (
                <p className="mt-6 text-[0.9375rem] leading-relaxed text-stone">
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
            </div>
          </div>
        </Container>
      </Section>

      {specs.length > 0 && (
        <Container className="pb-10">
          <dl className="grid max-w-xl grid-cols-2 gap-x-8 gap-y-3 border-t border-ink/15 pt-6 text-[0.9375rem]">
            {specs.map(([k, v]) => (<div key={k} className="contents"><dt className="text-stone">{k}</dt><dd className="text-ink">{v}</dd></div>))}
          </dl>
        </Container>
      )}

      {related.length > 0 && (
        <Container className="pb-20">
          <h2 className="border-t border-ink/15 pt-8 font-display text-title-sm text-ink">You may also like</h2>
          <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((r) => (
              <li key={r.code}><Link href={`/shop/${r.code}`} className="block border border-ink/12 bg-white p-5 transition-colors hover:border-brand-deep"><span className="block font-display text-lg text-ink">{r.name}</span><span className="mt-1 block font-mono text-label text-stone">{formatUSD(r.priceUSD)}</span></Link></li>
            ))}
          </ul>
        </Container>
      )}
    </>
  );
}

function Prose({ title, body }: { title: string; body: string }) {
  return (
    <div>
      <h3 className="border-t border-ink/15 pt-5 font-display text-title-sm text-ink">{title}</h3>
      <p className="mt-3 max-w-prose text-[1.05rem] leading-relaxed text-stone">{body}</p>
    </div>
  );
}
