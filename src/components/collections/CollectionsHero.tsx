import Link from "next/link";
import { Photo } from "@/components/media/Photo";
import { Container } from "@/components/ui/Container";

const Arrow = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="flex-none">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

/**
 * The masthead of the collections page: a flanked red eyebrow, the headline
 * with its italic red word, two actions, and a photograph that bleeds off the
 * right edge and fades into the white page. The photograph is decorative (the
 * page's own pieces are the content), so it is hidden from assistive tech.
 */
export function CollectionsHero() {
  return (
    <header className="relative isolate overflow-hidden">
      <div aria-hidden="true" className="absolute inset-y-0 right-0 -z-10 w-full opacity-[0.22] lg:w-[68%] lg:opacity-100">
        <Photo
          name="feat-beadwork-set"
          ratio="panorama"
          priority
          sizes="(min-width: 1024px) 68vw, 100vw"
          className="!h-full !w-full !aspect-auto"
          imgClassName="object-cover object-[60%_50%]"
        />
        <div className="absolute inset-0 hidden bg-[linear-gradient(90deg,#fff_0%,rgb(255_255_255/0.82)_26%,rgb(255_255_255/0.28)_50%,transparent_70%)] lg:block" />
        <div className="absolute inset-0 bg-[linear-gradient(0deg,#fff_0%,transparent_14%)]" />
      </div>

      <Container className="flex min-h-[30rem] items-center py-14 sm:min-h-[34rem] lg:min-h-[40rem] lg:py-24">
        <div className="min-w-0 max-w-[40rem]">
          <p className="eyebrow flex items-center gap-4">
            <span aria-hidden="true" className="h-[3px] w-14 flex-none rounded-full bg-brand max-[379px]:hidden sm:w-[4.5rem]" />
            <span className="min-w-0 [overflow-wrap:anywhere]">One of a kind &middot; Made in Kenya</span>
          </p>

          <h1 className="mt-6 [overflow-wrap:anywhere] font-display text-[clamp(2.9rem,1.1rem+7vw,6.25rem)] font-semibold leading-[0.98] tracking-[-0.025em] text-ink">
            The <span className="italic text-brand">Collection</span>
          </h1>

          <p className="mt-6 max-w-[34rem] text-[1.0625rem] leading-relaxed text-ink/85 sm:text-[1.1875rem]">
            Each bracelet is made once, carries a digital passport, and names the maker and community behind it. Choose a piece to see its story and price.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-4">
            <Link
              href="/shop"
              className="inline-flex min-h-[56px] max-w-full items-center gap-3 rounded-full bg-brand px-8 py-2 text-[1.0625rem] font-medium text-bone shadow-[0_14px_28px_-14px_rgb(var(--brand-deep-rgb)/0.75)] transition-colors duration-200 hover:bg-brand-deep"
            >
              <span className="min-w-0 leading-tight">Shop Available Pieces</span>
              <Arrow />
            </Link>
            <Link
              href="/passports"
              className="inline-flex min-h-[44px] items-center border-b-2 border-brand text-[1.0625rem] font-medium text-ink transition-colors hover:text-brand-deep"
            >
              Learn More
            </Link>
          </div>
        </div>
      </Container>
    </header>
  );
}

/** The line under the hero: what the page is for, and the way into the full shop. */
export function CollectionsStrip() {
  return (
    <Container className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6 pb-10 pt-8 sm:pt-10">
      <div className="min-w-0">
        <p className="eyebrow flex items-center gap-4">
          <span aria-hidden="true" className="h-[3px] w-14 flex-none rounded-full bg-brand max-[379px]:hidden" />
          <span className="min-w-0 [overflow-wrap:anywhere]">Shop the collection</span>
        </p>
        <h2 className="mt-3 max-w-xl [overflow-wrap:anywhere] font-display text-[clamp(1.7rem,1.2rem+1.8vw,2.6rem)] font-semibold leading-[1.1] text-ink">
          Find the piece that speaks to you.
        </h2>
      </div>
      <Link
        href="/shop"
        className="inline-flex min-h-[52px] max-w-full items-center gap-3 rounded-full border-2 border-brand bg-white px-7 py-2 text-[1.0625rem] font-medium text-brand-deep transition-colors duration-200 hover:bg-brand-tint/40"
      >
        <span className="min-w-0 leading-tight">Browse the Collection</span>
        <Arrow />
      </Link>
    </Container>
  );
}
