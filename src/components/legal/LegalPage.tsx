import { Container } from "@/components/ui/Container";
import { BUSINESS, LEGAL_UPDATED } from "@/lib/site";
import { LegalIcon } from "@/components/legal/LegalGlyphs";
import { LegalSection } from "@/components/legal/LegalSection";

/**
 * The frame of every legal page: a compact light masthead (eyebrow, title,
 * one line of lede, the date, and an illustration), then the text in one
 * white card. `art` picks the illustration; pages that do not name one get the
 * sheet-and-check.
 */
export function LegalPage({
  eyebrow,
  title,
  lede,
  art = "terms",
  children
}: {
  eyebrow: string;
  title: React.ReactNode;
  lede: string;
  art?: "terms" | "privacy";
  children: React.ReactNode;
}) {
  const artSrc = art === "privacy" ? "/img/ref/privacy-art.webp" : "/img/ref/terms-art.webp";
  const artSize = art === "privacy" ? { w: 345, h: 225 } : { w: 482, h: 410 };
  return (
    <>
      <header className="relative overflow-hidden">
        <Container className="grid items-center gap-4 py-7 sm:py-9 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-10 lg:py-11">
          <div className="min-w-0">
            <p className="eyebrow flex items-center gap-3 sm:gap-4">
              <span aria-hidden="true" className="h-px w-8 flex-none bg-brand/60 max-[379px]:hidden sm:w-12" />
              <span className="min-w-0 [overflow-wrap:anywhere]">{eyebrow}</span>
            </p>
            <h1 className="mt-3 [overflow-wrap:anywhere] font-display text-[clamp(2.1rem,1.2rem+3.6vw,3.8rem)] font-semibold leading-[1.02] tracking-[-0.02em] text-ink">
              {title}
            </h1>
            <p className="mt-3 max-w-[36rem] text-[1.0625rem] leading-relaxed text-ink/85">{lede}</p>
            <p className="mt-4 inline-flex items-center gap-2 font-mono text-label uppercase tracking-wider text-brand-deep [overflow-wrap:anywhere]">
              <LegalIcon name="clock" size={16} />
              <span className="min-w-0">Last updated {LEGAL_UPDATED}</span>
            </p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={artSrc}
            alt=""
            width={artSize.w}
            height={artSize.h}
            className={`mx-auto hidden h-auto w-full mix-blend-multiply lg:block ${art === "privacy" ? "max-w-[21.5rem]" : "max-w-[18.5rem]"}`}
          />
        </Container>
      </header>

      <Container width="narrow" className="pb-12 pt-1 sm:pb-14">
        <div className="legal rounded-[1.5rem] bg-white p-5 text-[1rem] leading-[1.7] text-ink/85 ring-1 ring-brand/10 shadow-[0_30px_70px_-40px_rgb(var(--hair-rgb)/0.55)] sm:p-8 lg:p-10 [&_a]:text-brand [&_a]:underline [&_li]:mt-1.5 [&_p+p]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
          {children}
          <LegalSection icon="building" title="Who is responsible">
            <p>
              {BUSINESS.legalName ?? BUSINESS.name} operates this website.
              {BUSINESS.email ? <> You can reach us at <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a>.</> : null}
              {BUSINESS.address ? <> Address: {BUSINESS.address}.</> : null}
            </p>
          </LegalSection>
        </div>
      </Container>
    </>
  );
}
