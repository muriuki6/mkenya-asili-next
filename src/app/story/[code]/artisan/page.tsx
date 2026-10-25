import Link from "next/link";
import { notFound } from "next/navigation";
import { getPassportView, getMoreFromArtisan } from "@/lib/queries/passport-view";
import { passportMetadata } from "@/lib/passport-meta";
import { formatUSD, LEDGER_SPLIT } from "@/lib/money";
import { parseVideo, parseImageUrl, parseLines, pick } from "@/lib/story-content";
import { Screen, Portrait, SoftTile, Heading, Body, GradBlock } from "@/components/story/Bits";
import { IconAward, IconScissors, IconHeart, IconPin, IconChat, IconPlay, IconChevron } from "@/components/story/icons";

export function generateMetadata({ params }: { params: { code: string } }) {
  return passportMetadata(params.code, "Artisan");
}

export default async function ArtisanPage({ params }: { params: { code: string } }) {
  const view = await getPassportView(params.code);
  if (!view) notFound();
  const { bracelet, content: c } = view;
  const a = bracelet.artisan;
  const name = String(pick(c?.artisanName, a.name));
  const first = name.split(" ")[0];
  const photo = parseImageUrl(c?.artisanPhotoUrl);
  const video = parseVideo(c?.artisanVideoUrl);
  const years = pick(c?.artisanYears, a.yearsActive);
  const specialisation = String(pick(c?.artisanTitle, a.specialization));
  const quote = String(pick(c?.artisanQuote, a.quote));
  const bio = String(pick(c?.artisanBio, a.bio));
  const story = String(pick(c?.artisanStory, a.craftHistory));
  const techniques = parseLines(c?.techniques);
  const community = bracelet.community;
  const more = await getMoreFromArtisan(a.id, bracelet.design.id);
  const split = {
    artisan: Math.round(LEDGER_SPLIT.ARTISAN * 100),
    platform: Math.round(LEDGER_SPLIT.PLATFORM * 100),
    community: Math.round(LEDGER_SPLIT.COMMUNITY * 100)
  };

  const stats = [
    { value: years, label: "Years", Icon: IconAward, tint: "text-amber-500" },
    { value: a.piecesMade, label: "Pieces", Icon: IconScissors, tint: "text-sp-red" },
    { value: a.countriesReached, label: "Countries", Icon: IconHeart, tint: "text-pink-500" }
  ];

  return (
    <Screen bg="bg-sp-cream">
      <div className="mx-auto max-w-[672px]">
        {/* ── Portrait ── */}
        <div className="relative overflow-hidden bg-sp-dark">
          <Portrait src={photo} alt={`Portrait of ${name}`} colors={bracelet.design.colors} swatchSize={240} className="aspect-[4/3] w-full" />
          <span className="absolute left-3 top-3 rounded-full bg-amber-500 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wide text-white">Meet your maker</span>
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent px-4 pb-7 pt-24">
            <p className="text-[9px] font-semibold uppercase tracking-[0.25em] text-sp-gold">Mkenya Asili Artisan</p>
            <h1 className="mt-1 font-display text-[24px] leading-tight text-white">{name}</h1>
            <p className="mt-1 flex items-center gap-1 text-[11px] text-white/85">
              <IconPin className="h-3 w-3 text-sp-gold" />
              {a.origin}
            </p>
          </div>
        </div>

        <div className="space-y-4 px-3 pb-6">
          {/* ── Stats overlap the portrait ── */}
          <ul className="relative z-10 -mt-5 grid grid-cols-3 gap-3">
            {stats.map(({ value, label, Icon, tint }) => (
              <li key={label} className="rounded-xl bg-white px-2 py-3 text-center shadow-lg shadow-black/10">
                <Icon className={`mx-auto h-4 w-4 ${tint}`} />
                <p className="mt-2 text-[17px] font-semibold leading-none text-sp-red">{value}</p>
                <p className="mt-1.5 text-[8.5px] font-medium uppercase tracking-[0.12em] text-gray-400">{label}</p>
              </li>
            ))}
          </ul>

          {bio && (
            <section className="sp-card-shadow rounded-2xl border border-gray-100 bg-white p-4" aria-labelledby="about">
              <Heading id="about" className="!text-[15px]">About {first}</Heading>
              <Body className="mt-2">{bio}</Body>
            </section>
          )}

          <div className="flex items-center gap-3 rounded-xl border border-amber-100 bg-amber-50 p-3">
            <SoftTile tone="amber" size={32}><IconScissors className="h-4 w-4" /></SoftTile>
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-amber-700">Craft specialisation</p>
              <p className="mt-0.5 text-[12px] font-semibold text-gray-900">{specialisation}</p>
            </div>
          </div>

          {quote && (
            <section className="sp-card-shadow rounded-2xl border border-gray-100 bg-white p-4">
              <p className="text-[9px] font-medium uppercase tracking-[0.14em] text-gray-400">In their own words</p>
              <blockquote className="mt-3 border-l-[3px] border-amber-400 pl-3.5">
                <p className="font-display text-[13px] italic leading-relaxed text-gray-700">&ldquo;{quote}&rdquo;</p>
              </blockquote>
              <p className="mt-4 text-[11px] font-medium text-sp-red">&mdash; {name}</p>
            </section>
          )}

          {/* ── Video ── */}
          <section aria-labelledby="mym">
            <div className="flex items-center gap-2">
              <SoftTile tone="rose" size={26}><IconChat className="h-3.5 w-3.5" /></SoftTile>
              <div>
                <Heading id="mym" className="!text-[14px]">Meet Your Maker</Heading>
                <p className="text-[9.5px] text-gray-400">{video ? "Artisan story" : "Artisan video coming soon"}</p>
              </div>
            </div>
            <div className="sp-card-shadow mt-2.5 overflow-hidden rounded-2xl bg-sp-dark">
              {video ? (
                <div className="aspect-video">
                  {video.kind === "iframe" ? (
                    <iframe src={video.src} title={`${name} on video`} className="h-full w-full" allow="encrypted-media; picture-in-picture" allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />
                  ) : (
                    <video src={video.src} controls preload="metadata" playsInline className="h-full w-full" />
                  )}
                </div>
              ) : (
                <div className="relative aspect-video">
                  <Portrait src={photo} alt="" colors={bracelet.design.colors} swatchSize={150} className="h-full w-full opacity-50" />
                  <div className="absolute inset-0 flex flex-col items-center justify-between py-4 text-center text-white">
                    <div>
                      <p className="text-[8.5px] font-semibold uppercase tracking-[0.25em] text-sp-gold">Meet your maker</p>
                      <p className="mt-1 text-[11px] font-semibold">{name}</p>
                      <p className="text-[9.5px] text-white/70">{community.name} Community</p>
                    </div>
                    <div>
                      <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-white/90 text-sp-red opacity-80"><IconPlay className="h-5 w-5" /></span>
                      <p className="mt-2 text-[10px] font-medium text-white/90">Video coming soon</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
            {video && <p className="mt-2 px-1 text-[10.5px] text-gray-400">{name}, in their own words.</p>}
          </section>

          {story && (
            <section className="sp-card-shadow rounded-2xl border border-gray-100 bg-white p-4" aria-labelledby="story">
              <Heading id="story" className="!text-[15px]">{first}&rsquo;s Story</Heading>
              <Body className="mt-2">{story}</Body>
            </section>
          )}

          {techniques.length > 0 && (
            <section className="sp-card-shadow rounded-2xl border border-gray-100 bg-white p-4" aria-labelledby="tech">
              <Heading id="tech" className="!text-[15px]">Traditional Techniques</Heading>
              <ol className="mt-4 space-y-3">
                {techniques.map((t, i) => (
                  <li key={i} className="flex items-center gap-3 text-[12px] text-gray-700">
                    <span className="grid h-[22px] w-[22px] flex-none place-items-center rounded-full bg-sp-red text-[10px] font-semibold text-white">{i + 1}</span>
                    {t}
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* ── Purchase matters (the real split) ── */}
          <GradBlock>
            <Heading className="!text-[15px] !text-white">Your Purchase Matters</Heading>
            <p className="mt-3 text-[12px] text-white/90">
              By choosing this bracelet, you directly support {name} and the {community.name} Community.
            </p>
            <ul className="mt-4 space-y-2 text-[11.5px] text-white/90">
              {[
                `${split.artisan}% of each sale is allocated to the artisan who made it`,
                `${split.community}% goes toward agreed community initiatives`,
                `${split.platform}% covers the platform: storytelling, technology and quality control`
              ].map((t) => (
                <li key={t} className="flex gap-2"><span aria-hidden="true" className="mt-[7px] h-1 w-1 flex-none rounded-full bg-sp-gold" />{t}</li>
              ))}
            </ul>
            <Link href={`/story/${bracelet.code}/impact`} className="mt-5 inline-flex min-h-[40px] items-center rounded-lg bg-white px-4 text-[12px] font-semibold text-sp-red">
              See where it goes
            </Link>
          </GradBlock>

          <Link href={`/communities/${community.slug}`} className="sp-card-shadow flex min-h-[52px] items-center justify-between rounded-xl border border-gray-100 bg-white px-4 text-[12.5px] font-medium text-gray-900">
            About the {community.name} community <IconChevron className="h-4 w-4 text-gray-400" />
          </Link>

          {more.length > 0 && (
            <section aria-labelledby="more">
              <Heading id="more" className="!text-[15px]">More from {first}</Heading>
              <ul className="sp-scroll mt-3 flex gap-3 overflow-x-auto pb-2">
                {more.map((m) => (
                  <li key={m.code} className="w-36 flex-none">
                    <Link href={`/shop/${m.code}`} className="sp-card-shadow block overflow-hidden rounded-xl border border-gray-100 bg-white">
                      {m.imageId ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={`/api/product-image/${m.imageId}?size=thumb`} alt={m.name} className="aspect-square w-full object-cover" loading="lazy" />
                      ) : (
                        <div className="grid aspect-square place-items-center bg-sp-dark text-[11px] text-white/70">{m.code}</div>
                      )}
                      <div className="p-2.5">
                        <p className="truncate text-[12px] font-semibold text-gray-900">{m.name}</p>
                        <p className="text-[11px] text-gray-500">{formatUSD(m.priceUSD)}</p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </Screen>
  );
}
