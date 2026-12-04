import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { Photo } from "@/components/media/Photo";
import { PillCta } from "@/components/home/PillCta";
import { GroupMark, ShareMark, SproutMark } from "@/components/communities/CommunityMarks";

const FEATURES = [
  { Icon: GroupMark, title: "Vibrant Communities", text: "Real people and living traditions." },
  { Icon: ShareMark, title: "Shared Opportunities", text: "Craft that earns for the maker." },
  { Icon: SproutMark, title: "Sustainable Growth", text: "Value that stays in the community." }
];

/**
 * The masthead of /communities: a flanked eyebrow, the headline with its last
 * word in red, a lede, three short ideas, two actions, and a photograph that
 * fades into the page on the right. The photograph shows a place and living
 * craft; it is not presented as a portrait of any named maker.
 */
export function CommunitiesHero({ activeCount, laterCount }: { activeCount: number; laterCount: number }) {
  return (
    <header className="photo-hero">
      <div aria-hidden="true" className="photo-hero__img">
        <Photo
          name="hero-sunset-woman"
          ratio="panorama"
          priority
          sizes="(min-width: 1024px) 68vw, 100vw"
          className="!h-full !aspect-auto"
          imgClassName="object-cover object-right"
        />
      </div>
      <Container className="pb-14 pt-12 lg:pb-24 lg:pt-20">
        <div className="max-w-[40rem]">
          <p className="eyebrow flex items-center gap-4">
            <span aria-hidden="true" className="h-px w-8 flex-none bg-brand/60 max-[379px]:hidden sm:w-12" />
            <span className="min-w-0 [overflow-wrap:anywhere]">Where it begins</span>
            <span aria-hidden="true" className="h-px w-8 flex-none bg-brand/60 max-[379px]:hidden sm:w-12" />
          </p>

          <h1 className="mt-6 [overflow-wrap:anywhere] text-balance text-display-2 font-semibold text-ink">
            Real people. Rich traditions. Thriving <span className="text-brand">communities.</span>
          </h1>

          <p className="lede mt-6 max-w-[34rem]">
            Discover the communities behind each piece, where culture, craftsmanship and opportunity come together. Not a
            fixed list: participation, authenticity, readiness, quality, demand, consent and feasibility decide who joins next.
          </p>

          <ul className="mt-9 flex flex-wrap gap-y-5">
            {FEATURES.map(({ Icon, title, text }, i) => (
              <li
                key={title}
                className={
                  "flex min-w-0 basis-[10.5rem] flex-1 items-start gap-3 pr-4 " +
                  (i > 0 ? "sm:border-l sm:border-ink/10 sm:pl-5" : "")
                }
              >
                <span aria-hidden="true" className="grid h-[48px] w-[48px] flex-none place-items-center rounded-full bg-brand-tint/60 text-brand">
                  <Icon size={24} />
                </span>
                <span className="min-w-0">
                  <b className="block [overflow-wrap:anywhere] text-[0.9375rem] font-semibold leading-tight text-ink">{title}</b>
                  <span className="mt-1 block [overflow-wrap:anywhere] text-[0.875rem] leading-snug text-stone">{text}</span>
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-4">
            <PillCta href="#community-list">Explore Communities</PillCta>
            <Link
              href="/impact"
              className="inline-flex min-h-11 items-center border-b border-ink/70 text-[1.0625rem] font-medium text-ink transition-colors hover:border-brand hover:text-brand"
            >
              Learn More
            </Link>
          </div>

          <p className="mt-7 font-mono text-label uppercase tracking-wider text-stone">
            {activeCount} active &middot; {laterCount} documented for later
          </p>
        </div>
      </Container>
    </header>
  );
}
