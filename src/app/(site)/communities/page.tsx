import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import { getAllCommunities, getCommunityMakerCounts } from "@/lib/queries/community";
import { Container, Section } from "@/components/ui/Container";
import { PageHeader } from "@/components/ui/PageHeader";
import { Photo } from "@/components/media/Photo";
import { Arrow } from "@/components/ui/SectionHeader";
import { EmptyState } from "@/components/ui/EmptyState";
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

const FILTERS = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "future", label: "Documented for later" }
] as const;

export default async function CommunitiesPage({
  searchParams
}: {
  searchParams: { q?: string; status?: string };
}) {
  const [all, makers] = await Promise.all([getAllCommunities(), getCommunityMakerCounts()]);
  const q = searchParams.q?.trim().toLowerCase() ?? "";
  const status = FILTERS.some((f) => f.key === searchParams.status) ? (searchParams.status as string) : "all";

  const matches = all.filter((c) => {
    const text = `${c.name} ${c.county} ${c.summary}`.toLowerCase();
    return (!q || text.includes(q)) && (status === "all" || c.status === status.toUpperCase());
  });
  const active = matches.filter((c) => c.status === "ACTIVE");
  const future = matches.filter((c) => c.status === "FUTURE");
  const totalActive = all.filter((c) => c.status === "ACTIVE").length;
  const totalFuture = all.filter((c) => c.status === "FUTURE").length;

  const href = (s: string) => {
    const p = new URLSearchParams();
    if (s !== "all") p.set("status", s);
    if (q) p.set("q", searchParams.q ?? "");
    const qs = p.toString();
    return `/communities${qs ? `?${qs}` : ""}`;
  };

  return (
    <>
      <PageHeader
        eyebrow="Where it begins"
        title="Real people. Rich traditions. Thriving communities."
        lede="Discover the communities behind each piece, where culture, craftsmanship and opportunity come together. Not a fixed list: participation, authenticity, readiness, quality, demand, consent and feasibility decide who joins next."
        meta={
          <>
            {totalActive} active · {totalFuture} documented for later
          </>
        }
        photo={<Photo name="hero-sunset-woman" ratio="panorama" priority sizes="(min-width: 1024px) 68vw, 100vw" className="!h-full !aspect-auto" imgClassName="object-cover object-right" />}
      />

      <Section space="tight">
        <Container>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <nav aria-label="Filter communities" className="flex flex-wrap gap-2">
              {FILTERS.map((f) => (
                <Link
                  key={f.key}
                  href={href(f.key)}
                  aria-current={status === f.key ? "page" : undefined}
                  className={clsx(
                    "inline-flex min-h-11 items-center rounded-full border px-4 text-[0.8125rem] transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                    status === f.key
                      ? "border-brand bg-brand text-bone"
                      : "border-ink/20 text-ink/80 hover:border-ink/50 hover:text-ink"
                  )}
                >
                  {f.label}
                </Link>
              ))}
            </nav>

            <form method="get" action="/communities" role="search" className="relative w-full sm:w-72">
              {status !== "all" && <input type="hidden" name="status" value={status} />}
              <label htmlFor="community-search" className="sr-only">
                Search communities
              </label>
              <input
                id="community-search"
                type="search"
                name="q"
                defaultValue={searchParams.q ?? ""}
                placeholder="Search communities…"
                className="min-h-11 w-full rounded-full border border-ink/15 bg-white pl-5 pr-14 text-base text-ink placeholder:text-stone focus:border-brand focus:outline-none sm:text-[0.875rem]"
              />
              <button type="submit" aria-label="Search" className="absolute right-0 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full text-ink/60 transition-colors hover:text-brand">
                <svg viewBox="0 0 24 24" className="h-[1.05rem] w-[1.05rem]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></svg>
              </button>
            </form>
          </div>

          {matches.length === 0 ? (
            <div className="mt-12">
              <EmptyState
                title="No community matches that"
                body="Try a different name or county, or clear the filter."
                action={<Link href="/communities" className="text-brand underline underline-offset-4">Show all communities</Link>}
              />
            </div>
          ) : (
            <>
              {active.length > 0 && (
                <Group title="Active communities" note="Documented, with named makers and available work.">
                  {active.map((c, i) => (
                    <CommunityCard key={c.id} community={c} makers={makers.get(c.id) ?? 0} index={i} />
                  ))}
                </Group>
              )}

              {future.length > 0 && (
                <div className="mt-20">
                  <Group
                    title="Documented for later"
                    note="Joining the active network in due course."
                  >
                    {future.map((c, i) => (
                      <CommunityCard key={c.id} community={c} makers={makers.get(c.id) ?? 0} index={i} />
                    ))}
                  </Group>
                </div>
              )}
            </>
          )}

          <p className="mt-16 max-w-prose border-t border-ink/15 pt-6 text-meta leading-relaxed text-stone">
            Photography here documents <em>places</em> and living craft. It is never used as a
            stand-in portrait of a named artisan — the makers are identified in text, from what they
            have told us. Image credits are on the{" "}
            <Link href="/credits" className="hit-inline text-brand underline underline-offset-4 hover:decoration-brand">
              photography credits
            </Link>{" "}
            page.
          </p>
        </Container>
      </Section>
    </>
  );
}

function Group({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="mt-12">
      <div className="flex flex-wrap items-baseline justify-between gap-3 pb-5">
        <h2 className="font-display text-title-sm text-ink">{title}</h2>
        <p className="text-meta text-stone">{note}</p>
      </div>
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{children}</ul>
    </section>
  );
}

function CommunityCard({ community, makers, index }: { community: Community; makers: number; index: number }) {
  const isActive = community.status === "ACTIVE";
  const photoKey = COMMUNITY_PHOTOS[community.slug];

  const inner = (
    <>
      <div className={clsx("media aspect-[4/3] overflow-hidden", !isActive && "opacity-80 saturate-[0.7]")}>
        <Photo
          name={photoKey ?? "hero-savanna"}
          ratio="land"
          zoom
          sizes="(min-width: 1280px) 23vw, (min-width: 640px) 45vw, 92vw"
        />
      </div>

      <div className="flex flex-1 flex-col px-5 pb-5 pt-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display text-[1.3rem] leading-tight text-ink transition-colors duration-200 group-hover:text-brand">
            {community.name}
          </h3>
          <span
            className={clsx(
              "flex-none rounded-full px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.08em]",
              isActive ? "bg-[#def3e5] text-[#1c6b3a]" : "bg-[#fbe0e0] text-[#9a1520]"
            )}
          >
            {isActive ? "Active" : "Upcoming"}
          </span>
        </div>
        <p className="mt-2 text-[0.85rem] text-stone">{community.county}</p>
        <p className="mt-2 flex-1 text-[0.875rem] leading-relaxed text-stone">{community.summary}</p>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-ink/10 pt-4 text-[0.82rem]">
          <span className="text-stone">
            {makers} {makers === 1 ? "maker" : "makers"}
          </span>
          {isActive ? (
            <span className="inline-flex items-center gap-2 font-semibold text-brand">
              View community
              <Arrow />
            </span>
          ) : (
            <span className="font-semibold text-brand/70">Learn more</span>
          )}
        </div>
      </div>
    </>
  );

  const shell =
    "flex h-full flex-col overflow-hidden rounded-[18px] border border-[rgb(236_221_215)] bg-white shadow-[0_20px_40px_-34px_rgb(120_40_40/0.4)] transition-[transform,box-shadow,border-color] duration-300 ease-editorial";
  return (
    <li>
      {isActive ? (
        <Link
          href={`/communities/${community.slug}`}
          className={clsx(shell, "group hover:-translate-y-1 hover:border-brand/40 hover:shadow-[0_26px_44px_-30px_rgb(20_18_15/0.55)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand motion-reduce:hover:translate-y-0")}
        >
          {inner}
        </Link>
      ) : (
        <div className={shell}>{inner}</div>
      )}
    </li>
  );
}
