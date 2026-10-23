import { PageHeader } from "@/components/ui/PageHeader";
import { Container } from "@/components/ui/Container";
import { BUSINESS, LEGAL_UPDATED } from "@/lib/site";

export function LegalPage({ eyebrow, title, lede, children }: { eyebrow: string; title: string; lede: string; children: React.ReactNode }) {
  return (
    <>
      <PageHeader eyebrow={eyebrow} title={title} lede={lede} meta={<>Last updated {LEGAL_UPDATED}</>} />
      <Container width="narrow" className="pb-20 pt-4">
        <div className="legal max-w-3xl space-y-10 text-[1rem] leading-[1.75] text-ink/85 [&_a]:text-brand [&_a]:underline [&_h2]:mb-3 [&_h2]:font-display [&_h2]:text-[1.4rem] [&_h2]:leading-tight [&_h2]:text-ink [&_li]:mt-1.5 [&_ul]:list-disc [&_ul]:pl-5 [&_p+p]:mt-3">
          {children}
          <section>
            <h2>Who is responsible</h2>
            <p>
              {BUSINESS.legalName ?? BUSINESS.name} operates this website.
              {BUSINESS.email ? <> You can reach us at <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a>.</> : null}
              {BUSINESS.address ? <> Address: {BUSINESS.address}.</> : null}
            </p>
          </section>
        </div>
      </Container>
    </>
  );
}
