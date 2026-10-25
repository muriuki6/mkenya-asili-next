import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getBraceletByCode } from "@/lib/queries/bracelet";
import NotClaimedNotice from "@/components/bracelet/NotClaimedNotice";
import ShareButton from "@/components/bracelet/ShareButton";
import { getCurrentUser } from "@/lib/auth";
import { Swatch } from "@/components/ui/Swatch";
import { Container } from "@/components/ui/Container";
import { CtaLink } from "@/components/ui/Button";
import { getSiteUrl } from "@/lib/site-url";

export async function generateMetadata({ params }: { params: { code: string } }): Promise<Metadata> {
  const bracelet = await getBraceletByCode(params.code);
  return { title: bracelet ? `A gift for you — ${bracelet.design.name}` : "Gift story" };
}

export default async function GiftStoryPage({ params }: { params: { code: string } }) {
  const bracelet = await getBraceletByCode(params.code);
  if (!bracelet) notFound();

  if (bracelet.status === "IN_STOCK") {
    return (
      <Container>
        <NotClaimedNotice
          code={bracelet.code}
          priceUSD={bracelet.priceUSD}
          message="The gift story opens once this bracelet has been bought and sent. It is written for the person receiving it, not for the person who bought it."
        />
      </Container>
    );
  }

  const user = await getCurrentUser();
  const isOwner = Boolean(user && bracelet.ownerId === user.id);
  const shareUrl = `${getSiteUrl()}/bracelet/${bracelet.code}`;

  return (
    <Container>
      <div className="mx-auto max-w-2xl">
        {/* The reveal. Kept on paper, so the dark panel reads as an object laid
            on a page rather than a page that forgot its background. */}
        <article className="relative isolate grain overflow-hidden bg-ink px-7 py-12 text-bone on-dark sm:px-12 sm:py-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-brand-deep/12 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 -left-20 h-64 w-64 rounded-full bg-brand/25 blur-3xl"
          />

          <div className="relative flex justify-center">
            <div className="border border-bone/15 bg-bone/5 p-6">
              <Swatch
                colors={bracelet.design.colors}
                size={132}
                beads={30}
                label={`${bracelet.design.name}, a bracelet of ${bracelet.design.colors.replace(/,/g, ", ")} beads`}
              />
            </div>
          </div>

          <div className="relative mt-10 text-center">
            <p className="eyebrow-inv">A gift for you</p>
            <h1 className="mx-auto mt-5 max-w-measure text-title text-bone">
              Someone chose this for you.
            </h1>
            <p className="mx-auto mt-6 max-w-prose text-[1.0625rem] leading-relaxed text-bone/70">
              It was made by hand in {bracelet.community.name}, {bracelet.community.county}. It is
              yours, and it carries the story of the person who made it.
            </p>
          </div>

          <hr className="relative my-10 border-bone/15" />

          <dl className="relative grid gap-7 sm:grid-cols-2">
            <div>
              <dt className="font-mono text-label uppercase tracking-wider text-brand-tint/85">
                Made by
              </dt>
              <dd className="mt-2 font-display text-[1.3rem] leading-tight text-bone">
                {bracelet.artisan.name}
              </dd>
              <dd className="mt-1 text-[0.875rem] text-bone/55">{bracelet.artisan.specialization}</dd>
            </div>
            <div>
              <dt className="font-mono text-label uppercase tracking-wider text-brand/85">
                Your bracelet
              </dt>
              <dd className="mt-2 font-display text-[1.3rem] leading-tight text-bone">
                {bracelet.design.name}
              </dd>
              <dd className="mt-1 text-[0.875rem] text-bone/55">
                Edition {bracelet.editionNumber} of {bracelet.editionSize} &middot; {bracelet.collection || "The Collection"}
              </dd>
            </div>
          </dl>

          <div className="relative mt-10 flex justify-center">
            <CtaLink href={`/bracelet/${bracelet.code}`} tone="dark">
              Open your passport
            </CtaLink>
          </div>

          <nav aria-label="What is waiting for you" className="relative mt-12 border-t border-bone/15">
            {[
              { href: `/bracelet/${bracelet.code}`, t: "Meet the maker", s: "The person who made this, in their own words" },
              { href: `/bracelet/${bracelet.code}`, t: "Read the meaning", s: "What the colours and pattern stand for" },
              { href: `/bracelet/${bracelet.code}/certificate`, t: "See the certificate", s: "Proof of what this piece is" }
            ].map((row) => (
              <Link
                key={row.t}
                href={row.href}
                className="group flex items-baseline justify-between gap-6 border-b border-bone/12 py-4 transition-colors hover:bg-bone/5"
              >
                <span className="text-[0.9375rem] text-bone">{row.t}</span>
                <span className="text-right text-[0.8125rem] text-bone/50">{row.s}</span>
              </Link>
            ))}
          </nav>

          <p className="relative mt-8 text-center font-mono text-label uppercase tracking-wider text-bone/60">
            Rooted in Kenya &middot; connected to the world
          </p>
        </article>

        <div className="mt-8 flex justify-center">
          <ShareButton braceletId={bracelet.id} url={shareUrl} isOwner={isOwner} />
        </div>
      </div>
    </Container>
  );
}
