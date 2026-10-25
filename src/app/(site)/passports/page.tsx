import type { Metadata } from "next";
import Link from "next/link";
import { getPassportRegistry, getPassportCommunities } from "@/lib/queries/passport";
import { ProductImage } from "@/components/ui/ProductImage";
import { Container, Section } from "@/components/ui/Container";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/Button";
import { Photo } from "@/components/media/Photo";
import { formatDate } from "@/lib/money";
import { getPrimaryImageIdsByDesignIds } from "@/lib/queries/design-images";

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
  const photos = await getPrimaryImageIdsByDesignIds([...new Set(registry.items.map((p) => p.design.id))]);

  return (
    <>
      <PageHeader
        photo={<Photo name="craft-hands-beading" ratio="panorama" priority sizes="(min-width: 1024px) 68vw, 100vw" className="!h-full !aspect-auto" imgClassName="object-cover object-center" />}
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
        aside={
          <div className="relative">
            <Photo
              name="craft-bracelet"
              ratio="wide"
              priority
              sizes="(min-width: 1024px) 42vw, 92vw"
              className="rounded-[14px] shadow-[0_30px_60px_-40px_rgb(20_18_15/0.6)]"
            />
            {registry.items[0] && (
              <Link
                href={`/bracelet/${registry.items[0].code}`}
                className="absolute -bottom-6 left-4 right-4 rounded-[12px] border border-ink/12 bg-bone/95 p-4 shadow-[0_20px_40px_-26px_rgb(20_18_15/0.6)] backdrop-blur-sm transition-transform duration-300 hover:-translate-y-1 sm:left-auto sm:right-6 sm:w-72 motion-reduce:hover:translate-y-0"
              >
                <p className="font-mono text-label uppercase tracking-wider text-brand">Latest passport · {registry.items[0].code}</p>
                <p className="mt-1.5 font-display text-[1.15rem] leading-tight text-ink">{registry.items[0].design.name}</p>
                <p className="mt-1 text-[0.8125rem] text-stone">
                  {registry.items[0].artisan.name} · {registry.items[0].community.name}
                </p>
              </Link>
            )}
          </div>
        }
      />

      {/* Privacy, stated on the page itself rather than buried. A register is
          only worth publishing if it is clear what it does not contain. */}
      <Container>
        <div className="grid gap-4 rounded-2xl border border-[rgb(236_221_215)] bg-white p-5 text-[0.875rem] leading-relaxed text-stone shadow-[0_20px_40px_-34px_rgb(120_40_40/0.4)] sm:grid-cols-2 sm:p-6">
          <p><strong className="font-semibold text-ink">What this is.</strong> A public record of pieces and their makers.</p>
          <p><strong className="font-semibold text-ink">What it is not.</strong> Buyers are never named here, and neither are orders, addresses or journeys. The register queries no owner data at all, so there is nothing on this page to leak.</p>
        </div>
      </Container>

      <Section space="tight">
        <Container>
          <form method="get" action="/passports" className="flex flex-wrap items-end gap-4">
            <div className="min-w-[14rem] flex-1">
              <label htmlFor="search" className="font-display text-[1.5rem] text-ink">
                Search the passport register
              </label>
              <input
                id="search"
                type="search"
                name="search"
                defaultValue={searchParams.search ?? ""}
                placeholder="Code, design, maker, community or county"
                className="mt-4 min-h-[52px] w-full rounded-xl border border-ink/15 bg-white px-4 text-[0.9375rem] text-ink placeholder:text-stone focus:border-brand focus:outline-none"
              />
            </div>

            <div className="min-w-[12rem]">
              <label htmlFor="community" className="block font-display text-[1.5rem] text-transparent select-none" aria-hidden="false">
                <span className="sr-only">Community</span>&nbsp;
              </label>
              <select
                id="community"
                name="community"
                defaultValue={community ?? ""}
                className="mt-4 min-h-[52px] w-full appearance-none rounded-xl border border-ink/15 bg-white px-4 text-[0.9375rem] text-ink focus:border-brand focus:outline-none"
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
              className="min-h-[48px] rounded-full bg-brand px-7 text-[0.875rem] font-medium text-bone transition-colors duration-200 hover:bg-brand-deep"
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
              <ul className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {registry.items.map((p) => (
                  <li key={p.id}>
                    <Link
                      href={`/bracelet/${p.code}`}
                      className="group flex h-full flex-col rounded-[14px] border border-ink/12 bg-bone p-6 transition-[transform,box-shadow,border-color] duration-300 ease-editorial hover:-translate-y-1 hover:border-brand/40 hover:shadow-[0_26px_44px_-30px_rgb(20_18_15/0.55)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand motion-reduce:hover:translate-y-0"
                    >
                      <div className="flex items-start justify-between gap-5">
                        <div>
                          <p className="font-mono text-label uppercase tracking-wider text-brand">
                            {p.code}
                          </p>
                          <h2 className="mt-2.5 font-display text-[1.3rem] leading-tight text-ink transition-colors duration-200 group-hover:text-brand">
                            {p.design.name}
                          </h2>
                          <p className="mt-1.5 text-[0.875rem] text-stone">
                            {p.artisan.name} &middot; {p.community.name}
                          </p>
                        </div>
                        <ProductImage imageId={photos.get(p.design.id)?.id} alt={`${p.design.name} design`} placeholderSize="sm" className="h-[54px] w-[54px] shrink-0 rounded" />
                      </div>

                      <p className="mt-4 line-clamp-3 flex-1 text-[0.9375rem] leading-relaxed text-stone">
                        {p.design.story}
                      </p>

                      <dl className="mt-5 flex flex-wrap gap-x-6 gap-y-1.5 font-mono text-label uppercase tracking-wider text-stone">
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
