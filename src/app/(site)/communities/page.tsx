import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import { getAllCommunities, getCommunityMakerCounts } from "@/lib/queries/community";
import { Container, Section } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { CommunitiesHero } from "@/components/communities/CommunitiesHero";
import { CommunityCard } from "@/components/communities/CommunityCard";
import { SearchMark } from "@/components/communities/CommunityMarks";

export const metadata: Metadata = {
  title: "Communities",
  description:
    "The Kenyan communities whose craft this platform documents. Each names its makers, its designs and the place it comes from."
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
      <CommunitiesHero activeCount={totalActive} laterCount={totalFuture} />

      <Section space="tight" id="community-list" className="scroll-mt-24">
        <Container>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <nav aria-label="Filter communities" className="flex min-w-0 max-w-full flex-wrap gap-2">
              {FILTERS.map((f) => (
                <Link
                  key={f.key}
                  href={href(f.key)}
                  aria-current={status === f.key ? "page" : undefined}
                  className={clsx(
                    "inline-flex min-h-[46px] max-w-full items-center rounded-full border px-5 py-2 text-center text-[0.9375rem] leading-tight [overflow-wrap:anywhere] font-medium transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                    status === f.key
                      ? "border-brand bg-brand text-bone shadow-[0_12px_24px_-14px_rgb(var(--brand-deep-rgb)/0.75)]"
                      : "border-ink/15 bg-white text-ink/80 hover:border-brand/40 hover:text-brand-deep"
                  )}
                >
                  {f.label}
                </Link>
              ))}
            </nav>

            <form method="get" action="/communities" role="search" className="relative w-full sm:w-80">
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
                className="min-h-[46px] w-full rounded-full border border-ink/15 bg-white pl-5 pr-14 text-base text-ink placeholder:text-stone focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15 sm:text-[0.9375rem]"
              />
              <button type="submit" aria-label="Search" className="absolute right-0 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full text-brand transition-colors hover:text-brand-deep">
                <SearchMark size={19} />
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
                  {active.map((c) => (
                    <CommunityCard key={c.id} community={c} makers={makers.get(c.id) ?? 0} />
                  ))}
                </Group>
              )}

              {future.length > 0 && (
                <div className="mt-16 sm:mt-20">
                  <Group
                    title="Documented for later"
                    note="Joining the active network in due course."
                  >
                    {future.map((c) => (
                      <CommunityCard key={c.id} community={c} makers={makers.get(c.id) ?? 0} />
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
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 pb-6">
        <div className="min-w-0">
          <h2 className="[overflow-wrap:anywhere] font-display text-[clamp(1.6rem,1.3rem+1.2vw,2.3rem)] font-semibold leading-tight text-ink">{title}</h2>
          <span aria-hidden="true" className="mt-3 block h-[3px] w-12 rounded-full bg-brand" />
        </div>
        <p className="min-w-0 [overflow-wrap:anywhere] text-[0.9375rem] text-stone">{note}</p>
      </div>
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{children}</ul>
    </section>
  );
}
