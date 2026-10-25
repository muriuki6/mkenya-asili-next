import { notFound } from "next/navigation";
import { getPassportView } from "@/lib/queries/passport-view";
import { passportMetadata } from "@/lib/passport-meta";
import { parseColorway, beadHex } from "@/lib/bead-colors";
import { pick, parseColourMeanings, parseTopics } from "@/lib/story-content";
import { Screen, SoftTile, Heading, Body } from "@/components/story/Bits";
import { ProductImage } from "@/components/ui/ProductImage";
import { IconSpark, IconBulb, IconGrid, IconPalette } from "@/components/story/icons";

export function generateMetadata({ params }: { params: { code: string } }) {
  return passportMetadata(params.code, "Culture");
}

export default async function CulturePage({ params }: { params: { code: string } }) {
  const view = await getPassportView(params.code);
  if (!view) notFound();
  const { design, community } = view.bracelet;
  const { images } = view;
  const c = view.content;
  const name = String(pick(c?.itemName, design.name));
  const colours = parseColorway(design.colors);

  const cards = [
    { title: "The Story", text: String(pick(c?.cultureStory, design.story)), tone: "purple", Icon: IconSpark },
    { title: "Design Inspiration", text: String(pick(c?.cultureInspiration, design.designInspiration)), tone: "amber", Icon: IconBulb },
    { title: "Pattern & Meaning", text: String(c?.culturePatterns ?? ""), tone: "green", Icon: IconGrid }
  ] as const;

  const meanings = parseColourMeanings(c?.colourMeanings);
  const swatches = meanings.items.length > 0 ? meanings.items : colours.map((n) => ({ name: n, text: "" }));

  const topics = c?.traditionalContext
    ? parseTopics(c.traditionalContext)
    : [
        { heading: "Beadwork in Daily Life", body: design.dailyLifeContext },
        { heading: "Symbolic Patterns", body: design.symbolicPatterns },
        { heading: "Living Tradition", body: design.livingTradition }
      ].filter((t) => t.body && t.body.trim());

  return (
    <Screen bg="bg-neutral-50">
      <div className="mx-auto max-w-[672px]">
        {/* ── Hero ── */}
        <div className="relative overflow-hidden bg-sp-dark">
          {images[0] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/api/product-image/${images[0].id}`} alt={images[0].alt || `${name} bracelet`} className="aspect-[16/9] w-full object-cover" />
          ) : (
            <ProductImage imageId={null} alt={`${design.name} design`} size="full" placeholderSize="lg" className="aspect-[16/9] w-full" />
          )}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent px-4 pb-4 pt-20">
            <p className="text-[9px] font-semibold uppercase tracking-[0.3em] text-sp-gold">Discover the Culture</p>
            <h1 className="mt-1 font-display text-[22px] leading-tight text-white">{name}</h1>
            <p className="mt-0.5 text-[11px] text-white/80">{community.name} Community</p>
          </div>
        </div>

        <div className="space-y-3 px-3 pb-6 pt-4">
          {cards.filter((x) => x.text.trim()).map(({ title, text, tone, Icon }) => (
            <section key={title} className="sp-card-shadow rounded-2xl border border-gray-100 bg-white p-4" aria-label={title}>
              <div className="flex items-center gap-2.5">
                <SoftTile tone={tone} size={26}><Icon className="h-3.5 w-3.5" /></SoftTile>
                <Heading className="!text-[15px]">{title}</Heading>
              </div>
              <Body className="mt-3">{text}</Body>
            </section>
          ))}

          {swatches.length > 0 && (
            <section className="pt-2" aria-labelledby="cs">
              <div className="flex items-center gap-2 text-sp-red">
                <IconPalette className="h-4 w-4" />
                <Heading id="cs" className="!text-[15px]">{meanings.items.length > 0 ? "Colour Symbolism" : "Colourway"}</Heading>
              </div>
              <ul className="mt-3 space-y-2.5">
                {swatches.map((s) => (
                  <li key={s.name} className="sp-card-shadow flex items-center gap-3.5 rounded-2xl border border-gray-100 bg-white p-3">
                    <span className="h-[42px] w-[42px] flex-none rounded-xl border border-black/10" style={{ backgroundColor: beadHex(s.name) }} aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold capitalize text-gray-900">{s.name}</p>
                      {s.text && <p className="mt-0.5 text-[11.5px] leading-relaxed text-gray-600">{s.text}</p>}
                    </div>
                  </li>
                ))}
              </ul>
              {meanings.rest.length > 0 && <Body className="mt-3 px-1">{meanings.rest.join("\n")}</Body>}
            </section>
          )}

          {topics.length > 0 && (
            <section className="rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 via-orange-50 to-rose-50 p-4" aria-labelledby="tc">
              <Heading id="tc" className="!text-[15px]">Traditional Context</Heading>
              <div className="mt-4 space-y-4">
                {topics.map((t, i) => (
                  <div key={i}>
                    {t.heading && <h3 className="text-[12.5px] font-semibold text-sp-red">{t.heading}</h3>}
                    <Body className={t.heading ? "mt-1" : ""}>{t.body}</Body>
                  </div>
                ))}
              </div>
            </section>
          )}

          <p className="px-4 pt-2 text-center text-[9.5px] leading-relaxed text-gray-400">
            Cultural meanings presented here reflect the artisan&rsquo;s own community knowledge and context. Interpretations may vary across different communities and regions.
          </p>
        </div>
      </div>
    </Screen>
  );
}
