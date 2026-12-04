import Link from "next/link";
import { Container } from "@/components/ui/Container";

/**
 * The desktop (md and up) top of /shop: a breadcrumb pill, then one compact
 * rounded card. Headline, a two-line lede and the two actions sit on the left;
 * the bracelet photograph in an oval, with three red ticks and a thin red
 * swoosh, on the right. Behind them, two cut-outs of acacia trees (transparent
 * images in /img, taken from the design reference) sit along the bottom of the
 * card. Phones have their own hero in the page; this one is hidden below 768px.
 */
export function ShopDesktopHero() {
  return (
    <section aria-labelledby="shop-hero-title-desktop" className="max-md:hidden">
      <Container className="pt-3 md:pt-4">
        <nav aria-label="Breadcrumb">
          <ol className="inline-flex items-center gap-2 rounded-full bg-bone-dim/70 px-4 py-2 text-[0.8125rem] text-ink">
            <li className="flex items-center gap-2">
              <Link href="/" aria-label="Home" className="grid place-items-center text-ink hover:text-brand">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
                  <path d="M12 3 2.500 11.500h2.700V20h5v-5.500h3.600V20h5v-8.500h2.700L12 3Z" />
                </svg>
              </Link>
              <Link href="/shop" className="font-medium hover:text-brand">The Collection</Link>
            </li>
            <li aria-hidden="true" className="text-stone">&rsaquo;</li>
            <li aria-current="page" className="text-stone">Shop the Collection</li>
          </ol>
        </nav>

        <div className="relative isolate mt-3 overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-[#fff8f4] via-[#fdf2ef] to-[#fbe9e6] shadow-[0_26px_56px_-42px_rgb(var(--hair-rgb)/0.5)] ring-1 ring-brand/10">
          {/* A pale sweep behind the photograph, and the acacia silhouettes (cut out of the design reference) behind it. */}
          <div aria-hidden="true" className="pointer-events-none absolute -z-10 right-[4%] top-[-14%] h-[128%] w-[42%] rounded-[50%] bg-white/45" />
          {/* eslint-disable @next/next/no-img-element */}
          <img
            src="/img/hero-acacia-left.webp"
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="pointer-events-none absolute bottom-0 left-[47%] -z-10 w-[20%] max-w-none select-none"
          />
          <img
            src="/img/hero-acacia-right.webp"
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="pointer-events-none absolute bottom-0 right-0 -z-10 w-[12%] max-w-none select-none"
          />
          {/* eslint-enable @next/next/no-img-element */}

          <div className="grid items-center gap-x-[clamp(24px,4vw,64px)] gap-y-5 px-[clamp(20px,3.4vw,52px)] py-[clamp(14px,1.6vw,22px)] md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <div className="min-w-0">
              <p className="eyebrow flex items-center gap-4 text-[13px] tracking-[0.2em]">
                <span aria-hidden="true" className="h-[2px] w-[clamp(32px,4vw,44px)] flex-none bg-brand" />
                <span className="min-w-0 [overflow-wrap:anywhere]">The Collection</span>
              </p>

              <h1
                id="shop-hero-title-desktop"
                className="mt-3 [overflow-wrap:anywhere] text-[clamp(28px,3vw,44px)] font-bold leading-[1.06] tracking-[-0.015em] text-ink"
              >
                <span className="block">Authentic Kenyan Crafts,</span>
                <span className="block text-brand">Timeless Beauty</span>
              </h1>

              <p className="mt-3 max-w-[30rem] [overflow-wrap:anywhere] text-[clamp(15px,0.4vw+10px,18px)] leading-[1.55] text-ink/75">
                Discover exquisite handmade pieces that celebrate Kenya&rsquo;s rich culture and heritage.
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-x-8 gap-y-3">
                <Link
                  href="#pieces"
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-brand px-6 text-[0.9375rem] font-medium text-bone shadow-[0_14px_28px_-14px_rgb(var(--brand-deep-rgb)/0.8)] transition-colors hover:bg-brand-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  Shop the Collection
                  <span aria-hidden="true">&rarr;</span>
                </Link>
                <Link
                  href="/passports"
                  className="text-[0.9375rem] font-semibold text-ink underline decoration-brand decoration-2 underline-offset-[7px] hover:text-brand"
                >
                  Learn More
                </Link>
              </div>
            </div>

            <div className="min-w-0">
              <div className="relative mx-auto aspect-[1.22/1] w-full max-w-[clamp(220px,26vw,370px)]">
                <div className="absolute inset-0 overflow-hidden rounded-[50%] shadow-[0_26px_44px_-28px_rgb(var(--brand-deep-rgb)/0.45)] ring-4 ring-white/70">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/img/record-pattern.webp"
                    alt="A beaded bracelet in red, blue, white and yellow on a wooden surface, with acacia trees behind."
                    fetchPriority="high"
                    className="h-full w-full object-cover object-[52%_50%]"
                  />
                </div>

                {/* Three small red ticks at the top right. */}
                <svg
                  aria-hidden="true"
                  focusable="false"
                  viewBox="0 0 40 40"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  className="absolute -top-[4%] right-[-2%] aspect-square w-[13%] text-brand"
                >
                  <path d="M6 24 L12 6" />
                  <path d="M16 28 L31 15" />
                  <path d="M20 37 L37 33" />
                </svg>

                {/* A thin red swoosh under the lower right of the oval. */}
                <svg
                  aria-hidden="true"
                  focusable="false"
                  viewBox="0 0 200 60"
                  preserveAspectRatio="none"
                  className="absolute -bottom-[2%] right-[2%] h-[17%] w-[44%] text-brand"
                >
                  <path d="M0 56 C70 62 150 48 196 6 C158 38 80 52 0 56 Z" fill="currentColor" />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
