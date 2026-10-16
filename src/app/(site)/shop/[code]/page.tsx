import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getBraceletByCode } from "@/lib/queries/bracelet";
import { Swatch } from "@/components/ui/Swatch";
import { Chip } from "@/components/ui/SectionHeader";
import { Stat } from "@/components/ui/Stat";
import { Container, Section } from "@/components/ui/Container";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { CtaLink } from "@/components/ui/Button";
import { formatUSD, formatKes, usdToKes, availablePieceLabel } from "@/lib/money";
import AddToCartButton from "@/components/shop/AddToCartButton";
import { WishlistButton } from "@/components/shop/WishlistButton";

export async function generateMetadata({ params }: { params: { code: string } }): Promise<Metadata> {
  const bracelet = await getBraceletByCode(params.code);
  if (!bracelet) return { title: "Bracelet not found" };
  return {
    title: bracelet.design.name,
    description: `${bracelet.design.name}, made by ${bracelet.artisan.name} in ${bracelet.community.name}, Kenya. One-off, registered, with a digital passport.`
  };
}

export default async function ProductDetailPage({ params }: { params: { code: string } }) {
  const bracelet = await getBraceletByCode(params.code);
  if (!bracelet) notFound();

  const colors = bracelet.design.colors.split(",").map((c) => c.trim());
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
            <div className="media relative aspect-[4/3] bg-bone-dim">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/img/NFC%20bracelet.jpg"
                alt="Hand-strung Kenyan beaded bracelet with its NFC passport tag"
                fetchPriority="high"
                className="h-full w-full object-cover"
              />
              <div className="absolute bottom-4 right-4 grid h-24 w-24 place-items-center rounded-full border border-ink/10 bg-bone shadow-xl sm:h-28 sm:w-28">
                <Swatch colors={bracelet.design.colors} size={82} beads={28} label={`Exact registered colourway: ${colors.join(", ")}`} />
              </div>
              <p className="absolute bottom-4 left-4 max-w-[16rem] bg-ink/75 px-3 py-2 font-mono text-label uppercase tracking-wider text-bone">Collection photograph · exact colourway at right</p>
              <div className="absolute left-4 top-4 rounded-full bg-bone/95 px-3 py-1.5 font-mono text-label tabular-nums text-ink">
                {String(stock).padStart(2, "0")} / 01
              </div>
            </div>
            <div className="flex items-center justify-between border-b border-ink/12 px-1 py-3.5">
              <span className="font-mono text-label uppercase tracking-wider text-stone">
                {bracelet.collection}
              </span>
              <span className="font-mono text-label uppercase tracking-wider text-stone">Unique, one-off work</span>
            </div>

            <p className="mt-4 font-mono text-label tabular-nums tracking-wider text-stone">
              {bracelet.code}
            </p>
            <p className="mt-3 text-meta leading-relaxed text-stone">
              The photograph shows a bracelet from the collection. The swatch records the exact colours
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
                </p>
                <p className="mt-2 font-mono text-label tabular-nums text-stone">
                  {formatKes(usdToKes(bracelet.priceUSD))} · indicative Kenya retail
                </p>
                <p className="mt-2 font-mono text-label uppercase tracking-wider text-brand">
                  {availablePieceLabel(stock)}
                </p>
              </div>
              <div className="w-full sm:w-auto sm:min-w-[220px] space-y-2">
                <AddToCartButton braceletId={bracelet.id} disabled={!inStock} />
                <WishlistButton designId={bracelet.design.id} />
              </div>
            </div>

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
