import type { Metadata } from "next";
import Link from "next/link";
import { getAllCommunities } from "@/lib/queries/community";
import { Chip } from "@/components/ui/SectionHeader";
import { Container, Section } from "@/components/ui/Container";
import { PageHeader } from "@/components/ui/PageHeader";
import { Photo } from "@/components/media/Photo";
import { Arrow } from "@/components/ui/SectionHeader";
import { COMMUNITY_PHOTOS } from "@/lib/media";

export const metadata: Metadata = {
  title: "Communities",
  description:
    "The Kenyan communities whose craft this platform documents. Each names its makers, its designs and the place it comes from."
};

type Community = {
  id: string;
  slug: string;
  name: string;
  county: string;
  status: string;
  summary: string;
};

export default async function CommunitiesPage() {
  const communities = await getAllCommunities();
  const active = communities.filter((c) => c.status === "ACTIVE");
  const future = communities.filter((c) => c.status === "FUTURE");

  return (
    <>
      <PageHeader
        eyebrow="Where it begins"
        title="Kenyan communities, each with its own craft."
        lede="Not a fixed list. Participation, authenticity, readiness, quality, demand, consent and feasibility decide which communities join the network next."
        meta={
          <>
            {active.length} active · {future.length} documented for later
          </>
        }
      />

      <Section space="tight">
        <Container>
          <Group title="Active communities" note="Documented, with named makers and available work.">
            {active.map((c) => (
              <CommunityCard key={c.id} community={c} />
            ))}
          </Group>

          {future.length > 0 && (
            <div className="mt-20">
              <Group
                title="Future communities"
                note="Documented, and joining the active network in due course."
                muted
              >
                {future.map((c) => (
                  <CommunityCard key={c.id} community={c} />
                ))}
              </Group>
            </div>
          )}

          <p className="mt-16 max-w-prose border-t border-ink/15 pt-6 text-meta leading-relaxed text-stone">
            Photography here documents <em>places</em> and living craft. It is never used as a
            stand-in portrait of a named artisan — the makers are identified in text, from what they
            have told us. Image credits are on the{" "}
            <Link href="/credits" className="text-brand underline underline-offset-4 hover:decoration-brand">
              photography credits
            </Link>{" "}
            page.
          </p>
        </Container>
      </Section>
    </>
  );
}

function Group({
  title,
  note,
  children,
  muted
}: {
  title: string;
  note: string;
  children: React.ReactNode;
  muted?: boolean;
}) {
  return (
    <section aria-label={title}>
      <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-ink/15 pb-5">
        <h2 className="font-display text-title-sm text-ink">{title}</h2>
        <p className="text-meta text-stone">{note}</p>
      </div>
      <ul
        className={
          muted
            ? "mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3"
            : "mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3"
        }
      >
        {children}
      </ul>
    </section>
  );
}

function CommunityCard({ community }: { community: Community }) {
  const isActive = community.status === "ACTIVE";
  const photoKey = COMMUNITY_PHOTOS[community.slug];

  const inner = (
    <>
      <div className={isActive ? "media aspect-[4/3]" : "media aspect-[4/3] opacity-60 saturate-[0.6]"}>
        <Photo
          name={photoKey ?? "hero-savanna"}
          ratio="land"
          sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 92vw"
        />
      </div>

      <div className="mt-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h3 className="font-display text-[1.3rem] leading-tight text-ink transition-colors duration-200 group-hover:text-brand">
            {community.name}
          </h3>
          <Chip tone={isActive ? "brand" : "ink"}>{isActive ? "Active" : "Future"}</Chip>
        </div>

        <p className="mt-1.5 font-mono text-label uppercase tracking-wider text-stone">
          {community.county}
        </p>
        <p className="mt-3.5 text-[0.9375rem] leading-relaxed text-stone">{community.summary}</p>

        {isActive && (
          <span className="mt-5 inline-flex items-center gap-2 font-mono text-label uppercase tracking-wider text-brand">
            Enter
            <Arrow />
          </span>
        )}
      </div>
    </>
  );

  return (
    <li>
      {isActive ? (
        <Link href={`/communities/${community.slug}`} className="group block">
          {inner}
        </Link>
      ) : (
        <div className="block">{inner}</div>
      )}
    </li>
  );
}
