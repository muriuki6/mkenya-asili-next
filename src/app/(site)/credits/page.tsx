import type { Metadata } from "next";
import Link from "next/link";
import { allPhotos } from "@/lib/media";
import { Photo } from "@/components/media/Photo";
import { Container, Section } from "@/components/ui/Container";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata: Metadata = {
  title: "Photography credits",
  description:
    "Every photograph on this site, its author, its licence, and where it came from — with the reason it was chosen."
};

/** Group the register by photographer so the people who made the images are
 *  named as authors in aggregate, not buried once per thumbnail. */
function byAuthor(entries: ReturnType<typeof allPhotos>) {
  const map = new Map<string, { author: string; count: number; licenses: Set<string> }>();
  for (const { photo } of entries) {
    const row = map.get(photo.author) ?? { author: photo.author, count: 0, licenses: new Set<string>() };
    row.count += 1;
    row.licenses.add(photo.license);
    map.set(photo.author, row);
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.author.localeCompare(b.author));
}

export default function CreditsPage() {
  const entries = allPhotos();
  const authors = byAuthor(entries);
  const licenceCounts = new Map<string, number>();
  for (const { photo } of entries) {
    licenceCounts.set(photo.license, (licenceCounts.get(photo.license) ?? 0) + 1);
  }

  return (
    <>
      <PageHeader
        eyebrow="Attribution"
        title="Where the photographs come from."
        lede="Most images on this site are openly licensed photography of Kenya, downloaded from Wikimedia Commons, re-encoded to WebP, and credited to the person who took it. A few product and atmosphere images were supplied by Mkenya Asili itself and are marked as such. The register below is the licence record."
        meta={<>{entries.length} photographs &middot; {authors.length} photographers</>}
      />

      <Section space="tight">
        <Container>
          {/* ── The rule, stated up front ── */}
          <div className="grid gap-10 border-b border-ink/15 pb-12 lg:grid-cols-3 lg:gap-14">
            <div>
              <h2 className="font-mono text-label uppercase tracking-wider text-brand">
                Licences in use
              </h2>
              <ul className="mt-5 space-y-3">
                {[...licenceCounts.entries()]
                  .sort((a, b) => b[1] - a[1])
                  .map(([licence, n]) => (
                    <li key={licence} className="flex items-baseline justify-between gap-4 border-b border-ink/12 pb-2.5">
                      <span className="text-[0.9375rem] text-ink">{licence}</span>
                      <span className="font-mono text-label tabular-nums tracking-wider text-stone">
                        {n} {n === 1 ? "image" : "images"}
                      </span>
                    </li>
                  ))}
              </ul>
              <p className="mt-5 text-meta leading-relaxed text-stone">
                Attribution and share-alike terms require that both the author and the licence travel
                with the image, which is why this page exists and why it is linked from the footer
                of every page.
              </p>
            </div>

            <div className="lg:col-span-2">
              <h2 className="font-mono text-label uppercase tracking-wider text-brand">
                What the photographs are allowed to mean
              </h2>
              <div className="mt-5 space-y-5 text-[0.9375rem] leading-relaxed text-stone">
                <p>
                  These are photographs of Kenyan places and living craft. They are used to document
                  where a craft comes from and what a community looks like today.
                </p>
                <p>
                  <span className="text-ink">They are not portraits of the artisans in our
                  database.</span> Every maker named on this site is identified in text, from what
                  they have told us. No photograph is presented as the likeness of a specific
                  documented artisan, and no bracelet is shown as a stock photograph standing in
                  for a one-off piece — each piece is drawn as a diagram of its own actual bead
                  colours.
                </p>
                <p>
                  They have been re-encoded to WebP and cropped for layout. Beyond that they are
                  unaltered: crop, colour and composition are the photographer&rsquo;s.
                </p>
              </div>
            </div>
          </div>

          {/* ── Photographers, in aggregate ── */}
          <div className="mt-14">
            <h2 className="text-title-sm text-ink">Photographers</h2>
            <ul className="mt-7 flex flex-wrap gap-x-3 gap-y-2.5">
              {authors.map((a) => (
                <li
                  key={a.author}
                  className="border border-ink/15 px-3.5 py-2 text-[0.875rem] text-ink"
                >
                  {a.author}
                  <span className="ml-2 font-mono text-label tabular-nums tracking-wider text-stone">
                    {a.count}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* ── Full register ── */}
          <div className="mt-16">
            <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-ink/15 pb-5">
              <h2 className="text-title-sm text-ink">The full register</h2>
              <p className="text-meta text-stone">Each title links to its source on Wikimedia Commons.</p>
            </div>

            <ul className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {entries.map(({ key, photo }) => (
                <li key={key} className="flex flex-col">
                  <div className="media aspect-[4/3]">
                    <Photo
                      name={key}
                      ratio="land"
                      sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 92vw"
                    />
                  </div>

                  <div className="mt-4 flex flex-1 flex-col">
                    <p className="font-mono text-label uppercase tracking-wider text-brand">
                      {photo.place}
                    </p>
                    <h3 className="mt-2 text-[0.9375rem] leading-snug text-ink">{photo.title}</h3>

                    <dl className="mt-3 space-y-1 text-[0.8125rem] text-stone">
                      <div className="flex gap-1.5">
                        <dt className="font-mono uppercase tracking-wider text-stone">By</dt>
                        <dd className="text-ink">{photo.author}</dd>
                      </div>
                      <div className="flex gap-1.5">
                        <dt className="font-mono uppercase tracking-wider text-stone">
                          Licence
                        </dt>
                        <dd className="text-ink">{photo.license}</dd>
                      </div>
                    </dl>

                    <a
                      href={photo.page}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="mt-auto pt-4 font-mono text-label uppercase tracking-wider text-brand transition-colors hover:text-ink"
                    >
                      Source &nearr;
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-16 border-t border-ink/15 pt-8">
            <p className="max-w-prose text-meta leading-relaxed text-stone">
              An image is missing its credit, or the credit is wrong? That is a bug.{" "}
              <Link href="/credits" className="text-brand underline underline-offset-4 hover:decoration-brand">
                This register
              </Link>{" "}
              is generated directly from the metadata each photograph was downloaded with, so a
              correction belongs in the source data and propagates everywhere.
            </p>
          </div>
        </Container>
      </Section>
    </>
  );
}
