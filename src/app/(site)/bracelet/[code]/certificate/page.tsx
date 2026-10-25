import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBraceletByCode } from "@/lib/queries/bracelet";
import NotClaimedNotice from "@/components/bracelet/NotClaimedNotice";
import PrintButton from "@/components/bracelet/PrintButton";
import { CertificateSeal } from "@/components/ui/Seal";
import { Container } from "@/components/ui/Container";
import { formatDate } from "@/lib/money";
import { getSiteUrl } from "@/lib/site-url";

export async function generateMetadata({ params }: { params: { code: string } }): Promise<Metadata> {
  const bracelet = await getBraceletByCode(params.code);
  return { title: bracelet ? `Certificate — ${bracelet.design.name}` : "Certificate" };
}

export default async function CertificatePage({ params }: { params: { code: string } }) {
  const bracelet = await getBraceletByCode(params.code);
  if (!bracelet) notFound();

  if (bracelet.status === "IN_STOCK") {
    return (
      <Container>
        <NotClaimedNotice
          code={bracelet.code}
          priceUSD={bracelet.priceUSD}
          message="A certificate of authenticity is issued once this bracelet has an owner. The document is drawn from the passport record, so it can never claim more than the record holds."
        />
      </Container>
    );
  }

  const verificationUrl = `${getSiteUrl()}/bracelet/${bracelet.code}`;

  return (
    <Container>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_16rem] lg:items-start lg:gap-14">
        <div>
          {/* The document itself. Landscape on paper, portrait here. */}
          <article className="print-target relative isolate overflow-hidden bg-bone px-7 py-10 text-ink sm:px-11 sm:py-14">
            <span aria-hidden="true" className="pointer-events-none absolute inset-3 border border-ink/25" />
            <span aria-hidden="true" className="pointer-events-none absolute inset-4 border border-ink/12" />

            <div className="relative flex items-start justify-between gap-6">
              <div>
                <p className="font-mono text-label uppercase tracking-wider text-stone">
                  Republic of Kenya
                </p>
                <p className="mt-1.5 font-display text-[1.55rem] leading-none tracking-tight">
                  Mkenya Asili
                </p>
                <p className="mt-2 font-mono text-label uppercase tracking-wider text-brand">
                  Certificate of authenticity
                </p>
              </div>
              <span className="hidden w-24 flex-none text-brand sm:block">
                <CertificateSeal className="w-full" />
              </span>
            </div>

            <hr className="relative my-8 border-ink/25" />

            <p className="relative max-w-prose text-[1rem] leading-relaxed text-stone">
              This certifies that the digital bracelet recorded below is a genuine piece of Kenyan
              craft, made by the named artisan, in the named community, and registered to this
              unique record.
            </p>

            <p className="relative mt-8 font-display text-[clamp(1.4rem,1.1rem+1.2vw,2rem)] leading-tight">
              {bracelet.design.name}
            </p>

            <dl className="relative mt-6 border-t border-ink/15">
              <Row k="Bracelet ID" v={bracelet.code} mono />
              <Row k="Collection" v={bracelet.collection || "The Collection"} />
              <Row k="Artisan" v={bracelet.artisan.name} />
              <Row k="Community" v={bracelet.community.name} />
              <Row k="County" v={`${bracelet.community.county}, Kenya`} />
              <Row k="Edition" v={`${bracelet.editionNumber} of ${bracelet.editionSize}`} />
              <Row k="Registered" v={formatDate(bracelet.createdAt)} />
              {bracelet.activatedAt && <Row k="Activated" v={formatDate(bracelet.activatedAt)} />}
            </dl>

            <div className="relative mt-9 grid gap-7 sm:grid-cols-2">
              <div>
                <p className="font-display text-[1.15rem] leading-tight">{bracelet.artisan.name}</p>
                <p className="mt-1 font-mono text-label uppercase tracking-wider text-stone">
                  {bracelet.artisan.specialization}
                </p>
                <div className="mt-6 border-t border-ink/30 pt-2">
                  <p className="font-mono text-label uppercase tracking-wider text-stone">
                    Artisan
                  </p>
                </div>
              </div>
              <div className="sm:text-right">
                <p className="font-display text-[1.15rem] leading-tight">Mkenya Asili</p>
                <p className="mt-1 font-mono text-label uppercase tracking-wider text-stone">
                  Digital passport record
                </p>
                <div className="mt-6 border-t border-ink/30 pt-2 sm:pl-6">
                  <p className="font-mono text-label uppercase tracking-wider text-stone">
                    Authorised seal
                  </p>
                </div>
              </div>
            </div>

            <p className="relative mt-8 font-mono text-label uppercase tracking-wider text-stone">
              Verify at {verificationUrl}
            </p>
          </article>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            <PrintButton />
            <p className="max-w-sm text-meta text-stone">
              Unique to this piece. It is drawn from the passport record and updated only by it.
            </p>
          </div>
        </div>

        <aside className="lg:pt-4">
          <div className="border-t border-ink/15 pt-6">
            <h2 className="font-mono text-label uppercase tracking-wider text-stone">
              What this claims
            </h2>
            <ul className="mt-4 space-y-3.5 text-[0.9375rem] leading-relaxed text-stone">
              <li>
                That a named artisan of {bracelet.community.name} made this piece.
              </li>
              <li>That its pattern carries the meaning the community recorded for it.</li>
              <li>That it is edition {bracelet.editionNumber} of {bracelet.editionSize}.</li>
              <li>
                That it is the same physical object as record{" "}
                <span className="font-mono text-ink">{bracelet.code}</span>.
              </li>
            </ul>
          </div>

          <div className="mt-9 border-t border-ink/15 pt-6">
            <h2 className="font-mono text-label uppercase tracking-wider text-stone">
              What it does not claim
            </h2>
            <ul className="mt-4 space-y-3.5 text-[0.9375rem] leading-relaxed text-stone">
              <li>That the materials carry any third-party certification.</li>
              <li>That the artisan holds a state-issued maker&rsquo;s licence.</li>
              <li>That ownership transfers with the bracelet.</li>
            </ul>
          </div>
        </aside>
      </div>
    </Container>
  );
}

function Row({ k, v, mono = false }: { k: string; v: string; mono?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-6 border-b border-ink/12 py-2.5">
      <dt className="font-mono text-label uppercase tracking-wider text-stone">{k}</dt>
      <dd className={mono ? "text-right font-mono text-[0.8125rem] tracking-wide text-ink" : "text-right text-[0.9375rem] text-ink"}>
        {v}
      </dd>
    </div>
  );
}
