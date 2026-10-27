import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getCommunityBySlug } from "@/lib/queries/community";
import { Chip } from "@/components/ui/SectionHeader";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Container, Section } from "@/components/ui/Container";
import { Photo } from "@/components/media/Photo";
import { CtaLink } from "@/components/ui/Button";
import { formatUSD } from "@/lib/money";
import { COMMUNITY_PHOTOS } from "@/lib/media";

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const data = await getCommunityBySlug(params.slug);
  if (!data) return { title: "Community not found" };
  return { title: data.community.name, description: data.community.summary };
}

export default async function CommunityDetailPage({ params }: { params: { slug: string } }) {
  const data = await getCommunityBySlug(params.slug);
  if (!data) notFound();

  const { community, artisans, designs, inStockCount, initiatives, members } = data;
  const isActive = community.status === "ACTIVE";
  const photoKey = COMMUNITY_PHOTOS[community.slug];

  return (
    <>
      {/* ── Masthead: the place ── */}
      <header className="relative isolate grain bg-ink text-bone on-dark">
        <Photo
          name={photoKey ?? "hero-savanna"}
          alt={`${community.name}, ${community.county}, Kenya.`}
          ratio="wide"
          priority
          sizes="100vw"
          className="h-[58vh] min-h-[380px] w-full"
          imgClassName="object-cover opacity-60"
        />
        <div aria-hidden="true" className="scrim absolute inset-0" />

        <Container className="absolute inset-x-0 bottom-0 pb-12">
          <nav aria-label="Breadcrumb" className="mb-6">
            <ol className="flex flex-wrap items-center gap-2 font-mono text-label uppercase tracking-wider">
              <li>
                <Link href="/communities" className="hit-link text-bone/60 transition-colors hover:text-bone">
                  Communities
                </Link>
              </li>
              <li aria-hidden="true" className="text-bone/60">
                /
              </li>
              <li aria-current="page" className="text-brand-tint">
                {community.name}
              </li>
            </ol>
          </nav>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <h1 className="text-display-2 text-bone">{community.name}</h1>
            <Chip tone="inv">{isActive ? "Active partner" : "Future partner"}</Chip>
          </div>

          <p className="mt-4 font-mono text-label uppercase tracking-wider text-brand-tint">
            {community.county}, Kenya
          </p>
          <p className="mt-7 max-w-prose text-[1.05rem] leading-relaxed text-bone/75">
            {community.description}
          </p>

          {inStockCount > 0 && (
            <div className="mt-9">
              <CtaLink href={`/shop?community=${community.slug}`} tone="dark">
                {inStockCount} {inStockCount === 1 ? "piece" : "pieces"} available from {community.name}
              </CtaLink>
            </div>
          )}
        </Container>
      </header>

      {/* ── Makers ── */}
      <Section>
        <Container>
          <SectionHeader
            eyebrow="The makers"
            title={artisans.length > 0 ? `${artisans.length} documented ${artisans.length === 1 ? "artisan" : "artisans"}` : "No artisans documented yet"}
            lede="Named people, in their own words. Every profile here is recorded from the artisan, not written for them."
          />

          {artisans.length > 0 ? (
            <ul className="mt-14 grid gap-x-10 gap-y-12 md:grid-cols-2">
              {artisans.map((a) => (
                <li key={a.id} className="border-t border-ink/15 pt-7">
                  <h3 className="font-display text-title-sm text-ink">{a.name}</h3>
                  <p className="mt-2 font-mono text-label uppercase tracking-wider text-brand">
                    {a.specialization}
                  </p>
                  <p className="mt-5 max-w-prose text-[1.05rem] leading-relaxed text-stone">{a.bio}</p>

                  <blockquote className="mt-6 border-l-2 border-brand-deep pl-5">
                    <p className="font-display text-[1.15rem] leading-snug text-ink">
                      &ldquo;{a.quote}&rdquo;
                    </p>
                    <footer className="mt-2.5 font-mono text-label uppercase tracking-wider text-stone">
                      &mdash; {a.name}
                    </footer>
                  </blockquote>

                  <dl className="mt-7 flex flex-wrap gap-x-8 gap-y-3 border-t border-ink/12 pt-4">
                    {[
                      { k: "Years active", v: a.yearsActive },
                      { k: "Pieces made", v: `${a.piecesMade}+` },
                      { k: "Countries reached", v: a.countriesReached }
                    ].map((s) => (
                      <div key={s.k}>
                        <dt className="font-mono text-label uppercase tracking-wider text-stone">
                          {s.k}
                        </dt>
                        <dd className="mt-1 font-display text-[1.35rem] tabular-nums text-ink">{s.v}</dd>
                      </div>
                    ))}
                  </dl>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-10 text-[0.9375rem] text-stone">
              The makers of {community.name} are being documented. Profiles are published as each
              one is completed.
            </p>
          )}
        </Container>
      </Section>

      {/* ── People ──
          Only the members who have agreed to be named are in `members` — the
          query filters on consent, so there is nothing on this page to switch
          off. A community works with many people and publishes the few who said
          yes; that is the honest version, and the count here is the count of
          people who chose to appear, not the size of the community. */}
      {members.length > 0 && (
        <Section>
          <Container>
            <SectionHeader
              eyebrow="The people"
              title={`${members.length} ${members.length === 1 ? "person who has" : "people who have"} asked to be named here`}
              lede="Only people who have agreed to be named publicly are listed on this page. The community works with many more."
            />
            <ul className="mt-14 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {members.map((m) => (
                <li key={m.name} className="border-t border-ink/15 pt-6">
                  <h3 className="font-display text-title-sm text-ink">{m.name}</h3>
                  {m.role !== "MEMBER" && (
                    <p className="mt-1.5 font-mono text-label uppercase tracking-wider text-brand">
                      {m.role.toLowerCase()}
                    </p>
                  )}
                  {m.bio && (
                    <p className="mt-3 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
                      {m.bio}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </Container>
        </Section>
      )}

      {/* ── Designs ── */}
      {designs.length > 0 && (
        <Section tone="bone" className="border-y border-ink/12 bg-bone-dim">
          <Container>
            <SectionHeader
              eyebrow="The designs"
              title={`Patterns from ${community.name}`}
              lede="Each design records what its colours and pattern mean, as told by the maker's community."
            />
            <ul className="mt-14 grid gap-x-10 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
              {designs.map((d) => (
                <li key={d.id} className="border-t border-ink/15 pt-6">
                  <h3 className="font-display text-title-sm text-ink">{d.name}</h3>
                  <p className="mt-3.5 text-[0.9375rem] leading-relaxed text-stone">{d.story}</p>
                </li>
              ))}
            </ul>
          </Container>
        </Section>
      )}

      {/* ── Local impact ── */}
      {initiatives.length > 0 && (
        <Section>
          <Container>
            <SectionHeader
              eyebrow="Community impact"
              title="What the ring-fenced share funds here"
              lede="The community share of every sale from this place, recorded against the initiatives the community itself agreed to."
            />
            <ul className="mt-14 border-t border-ink/15">
              {initiatives.map((i) => (
                <li
                  key={i.id}
                  className="grid gap-4 border-b border-ink/15 py-7 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start sm:gap-8"
                >
                  <div>
                    <h3 className="font-display text-[1.2rem] text-ink">{i.title}</h3>
                    <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
                      {i.description}
                    </p>
                    <p className="mt-3 font-mono text-label uppercase tracking-wider text-stone">
                      Partner &middot; {i.partner}
                    </p>
                  </div>
                  <div className="sm:text-right">
                    <Chip tone={i.status === "ACTIVE" ? "brand" : "ink"}>{i.status}</Chip>
                    <p className="mt-2.5 font-display text-[1.5rem] tabular-nums text-ink">
                      {formatUSD(i.amountUSD)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-10">
              <CtaLink href="/impact">See the full impact ledger</CtaLink>
            </div>
          </Container>
        </Section>
      )}
    </>
  );
}
