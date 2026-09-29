import type { Metadata } from "next";
import Link from "next/link";
import { getPassportRegistry, getPassportCommunities } from "@/lib/queries/passport";
import { Swatch } from "@/components/ui/Swatch";
import { Container, Section } from "@/components/ui/Container";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/Button";
import { formatDate } from "@/lib/money";

export const metadata: Metadata = {
  title: "Passport register",
  description:
    "The public register of digital passports issued by Mkenya Asili — one entry per activated bracelet, naming its maker, its community and its design."
};

export default async function PassportsPage({
  searchParams
}: {
  searchParams: { search?: string; community?: string; page?: string };
}) {
  const search = searchParams.search?.trim() || undefined;
  const community = searchParams.community || undefined;
  const page = Number(searchParams.page) || 1;

  const [registry, communities] = await Promise.all([
    getPassportRegistry({ search, community, page }),
    getPassportCommunities()
  ]);

  const filtered = Boolean(search || community);

  return (
    <>
      <PageHeader
        eyebrow="The register"
        title="Every passport we have issued."
        lede="A passport is the record of a piece: who made it, which community it belongs to, what its pattern means, and that it is genuine. This register lists every activated bracelet in the order they were activated."
        meta={
          registry.issuedTotal > 0 ? (
            <>
              {registry.issuedTotal} {registry.issuedTotal === 1 ? "passport" : "passports"} issued
              &middot; {registry.artisanTotal}{" "}
              {registry.artisanTotal === 1 ? "maker" : "makers"}&middot; {registry.communityTotal}{" "}
              {registry.communityTotal === 1 ? "community" : "communities"}
            </>
          ) : (
            <>Register opens with the first activation</>
          )
        }
      />

      {/* Privacy, stated on the page itself rather than buried. A register is
          only worth publishing if it is clear what it does not contain. */}
      <div className="border-y border-ink/12 bg-bone-dim">
        <Container className="py-6">
          <p className="max-w-prose text-meta leading-relaxed text-stone">
            <span className="font-mono uppercase tracking-wider text-moss">What this is</span> — a
            public record of pieces and their makers.{" "}
            <span className="font-mono uppercase tracking-wider text-moss">What it is not</span> —{" "}
            buyers are never named here, and neither are orders, addresses or journeys. The register
            queries no owner data at all, so there is nothing on this page to leak.
          </p>
        </Container>
      </div>

      <Section space="tight">
        <Container>
          <form method="get" action="/passports" className="flex flex-wrap items-end gap-4">
            <div className="min-w-[14rem] flex-1">
              <label
                htmlFor="search"
                className="font-mono text-label uppercase tracking-wider text-stone"
              >
                Find a passport
              </label>
              <input
                id="search"
                type="search"
                name="search"
                defaultValue={searchParams.search ?? ""}
                placeholder="Code, design, maker, community or county"
                className="mt-2 min-h-[46px] w-full border border-hair/40 bg-bone px-4 text-[0.9375rem] text-ink placeholder:text-stone-faint focus:border-ink focus:outline-none"
              />
            </div>

            <div className="min-w-[12rem]">
              <label
                htmlFor="community"
                className="font-mono text-label uppercase tracking-wider text-stone"
              >
                Community
              </label>
              <select
                id="community"
                name="community"
                defaultValue={community ?? ""}
                className="mt-2 min-h-[46px] w-full appearance-none border border-hair/40 bg-bone px-4 text-[0.9375rem] text-ink focus:border-ink focus:outline-none"
              >
                <option value="">All communities</option>
                {communities.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="min-h-[46px] bg-ink px-6 text-[0.875rem] font-medium text-bone transition-colors duration-200 hover:bg-moss"
            >
              Search
            </button>

            {filtered && (
              <Link
                href="/passports"
                className="min-h-[46px] py-3 font-mono text-label uppercase tracking-wider text-stone underline decoration-1 underline-offset-[6px] transition-colors hover:text-ink"
              >
                Clear
              </Link>
            )}
          </form>

          {registry.items.length === 0 ? (
            <div className="mt-14">
              <EmptyState
                title={filtered ? "No passport matches that" : "No passports issued yet"}
                body={
                  filtered
                    ? "Try a different code, maker, community or county."
                    : "The register opens with the first activated bracelet. Every piece gets a passport, and every passport appears here."
                }
                action={
                  filtered ? <LinkButton href="/passports">Clear the search</LinkButton> : undefined
                }
              />
            </div>
          ) : (
            <>
              <ul className="mt-14 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                {registry.items.map((p) => (
                  <li key={p.id}>
                    <Link
                      href={`/bracelet/${p.code}`}
                      className="group flex h-full flex-col border-t border-ink/15 pt-7"
                    >
                      <div className="flex items-start justify-between gap-5">
                        <div>
                          <p className="font-mono text-label uppercase tracking-wider text-moss">
                            {p.code}
                          </p>
                          <h2 className="mt-2.5 font-display text-[1.3rem] leading-tight text-ink transition-colors duration-200 group-hover:text-moss">
                            {p.design.name}
                          </h2>
                          <p className="mt-1.5 text-[0.875rem] text-stone">
                            {p.artisan.name} &middot; {p.community.name}
                          </p>
                        </div>
                        <Swatch
                          colors={p.design.colors}
                          size={54}
                          beads={20}
                          className="text-ink/25"
                        />
                      </div>

                      <p className="mt-4 line-clamp-3 flex-1 text-[0.9375rem] leading-relaxed text-stone">
                        {p.design.story}
                      </p>

                      <dl className="mt-5 flex flex-wrap gap-x-6 gap-y-1.5 font-mono text-label uppercase tracking-wider text-stone-faint">
                        <div className="flex gap-1.5">
                          <dt className="sr-only">Edition</dt>
                          <dd>
                            {p.editionNumber} / {p.editionSize}
                          </dd>
                        </div>
                        <div className="flex gap-1.5">
                          <dt className="sr-only">Activated</dt>
                          <dd>{p.activatedAt ? formatDate(p.activatedAt) : "Recorded"}</dd>
                        </div>
                        <div className="flex gap-1.5">
                          <dt className="sr-only">County</dt>
                          <dd>{p.community.county}</dd>
                        </div>
                      </dl>
                    </Link>
                  </li>
                ))}
              </ul>

              <Pagination
                page={registry.page}
                totalPages={registry.totalPages}
                basePath="/passports"
                searchParams={{ search, community }}
              />
            </>
          )}
        </Container>
      </Section>
    </>
  );
}
