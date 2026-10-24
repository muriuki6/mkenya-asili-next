import Link from "next/link";
import { notFound } from "next/navigation";
import { getPassportView, getMoreFromArtisan } from "@/lib/queries/passport-view";
import { passportMetadata } from "@/lib/passport-meta";
import { formatUSD } from "@/lib/money";
import { Swatch } from "@/components/ui/Swatch";
import { PageTitle, Card, Stat, Prose } from "@/components/story/Bits";
import { parseVideo } from "@/lib/story-content";

export function generateMetadata({ params }: { params: { code: string } }) {
  return passportMetadata(params.code, "Artisan");
}

export default async function ArtisanPage({ params }: { params: { code: string } }) {
  const view = await getPassportView(params.code);
  if (!view) notFound();
  const { bracelet, content: c } = view;
  const a = bracelet.artisan;
  const name = c?.artisanName || a.name;
  const video = parseVideo(c?.artisanVideoUrl);
  const more = await getMoreFromArtisan(a.id, bracelet.design.id);

  return (
    <div className="space-y-5">
      <PageTitle eyebrow="Handcrafted by" title={name} lede={`${bracelet.community.name} · ${bracelet.community.county}, Kenya`} />
      <div className="pp-card flex justify-center bg-ink p-6">
        <Swatch colors={bracelet.design.colors} size={190} beads={30} label={`${bracelet.design.name} bead colourway`} />
      </div>
      <div className="grid grid-cols-3 gap-3">
        <Stat value={c?.artisanYears ?? a.yearsActive} label="Years active" />
        <Stat value={a.piecesMade} label="Pieces made" />
        <Stat value={a.countriesReached} label="Countries reached" />
      </div>
      <Card title="Craft specialisation"><Prose>{c?.artisanTitle || a.specialization}</Prose></Card>
      {video && (
        <section className="pp-card overflow-hidden" aria-label="Artisan video">
          <div className="aspect-video bg-ink">
            {video.kind === "iframe" ? (
              <iframe src={video.src} title={`${name} on video`} className="h-full w-full" allow="encrypted-media; picture-in-picture" allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />
            ) : (
              <video src={video.src} controls preload="metadata" playsInline className="h-full w-full" />
            )}
          </div>
          <p className="p-3 text-[0.8125rem] text-ink/60">{name}, in their own words.</p>
        </section>
      )}
      <Card title="Artisan details"><Prose>{c?.artisanBio || a.bio}</Prose></Card>
      <Card title="Their story"><Prose>{c?.artisanStory || a.craftHistory}</Prose></Card>
      {c?.techniques && <Card title="Techniques"><Prose>{c.techniques}</Prose></Card>}
      {(c?.artisanQuote || a.quote) && (
        <blockquote className="pp-card pp-gold-bg border-l-4 border-brand p-5">
          <p className="font-display text-[1.2rem] leading-snug text-ink">&ldquo;{c?.artisanQuote || a.quote}&rdquo;</p>
          <footer className="mt-2 text-[0.8125rem] text-ink/60">{name}</footer>
        </blockquote>
      )}
      <Card title="Your purchase matters">
        <Prose>
          A fixed share of every sale goes directly to the maker. See the split on the impact page.
        </Prose>
        <Link href={`/story/${bracelet.code}/impact`} className="mt-3 inline-flex min-h-[44px] items-center font-semibold text-brand-deep">See where it goes →</Link>
      </Card>
      <Link href={`/communities/${bracelet.community.slug}`} className="pp-card flex min-h-[56px] items-center justify-between p-4 text-[0.9375rem] font-medium text-ink">
        About {bracelet.community.name} <span aria-hidden="true">→</span>
      </Link>
      {more.length > 0 && (
        <section aria-labelledby="more">
          <h2 id="more" className="font-display text-[1.3rem] text-brand-deep">More from {name.split(" ")[0]}</h2>
          <ul className="pp-scroll mt-3 flex gap-3 overflow-x-auto pb-2">
            {more.map((m) => (
              <li key={m.code} className="w-40 flex-none">
                <Link href={`/shop/${m.code}`} className="pp-card block overflow-hidden">
                  {m.imageId ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`/api/product-image/${m.imageId}?size=thumb`} alt={m.name} className="aspect-square w-full object-cover" loading="lazy" />
                  ) : (
                    <div className="grid aspect-square place-items-center bg-ink text-[0.75rem] text-white/70">{m.code}</div>
                  )}
                  <div className="p-3">
                    <p className="truncate text-[0.875rem] font-semibold text-ink">{m.name}</p>
                    <p className="text-[0.8125rem] text-ink/60">{formatUSD(m.priceUSD)}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
