import { notFound } from "next/navigation";
import { getPassportView } from "@/lib/queries/passport-view";
import { passportMetadata } from "@/lib/passport-meta";
import { getCurrentUser } from "@/lib/auth";
import { SITE_URL } from "@/lib/site";
import SharePanel from "@/components/story/SharePanel";
import { PageTitle } from "@/components/story/Bits";

export function generateMetadata({ params }: { params: { code: string } }) {
  return passportMetadata(params.code, "Share");
}

export default async function SharePage({ params }: { params: { code: string } }) {
  const view = await getPassportView(params.code);
  if (!view) notFound();
  const { bracelet, images, content: c } = view;
  const user = await getCurrentUser();
  const isOwner = Boolean(user && bracelet.ownerId === user.id);
  const url = `${SITE_URL}/story/${bracelet.code}`;
  const d = c?.itemName || bracelet.design.name, a = c?.artisanName || bracelet.artisan.name, comm = bracelet.community.name;
  const captions = [
    `I just discovered the story behind my Mkenya Asili bracelet. Carrying Kenyan culture wherever I go. #MkenyaAsili #CarryTheCulture`,
    `This isn't just a bracelet, it's a connection to ${comm}. Handcrafted by ${a}${(c?.artisanYears ?? bracelet.artisan.yearsActive) ? ` with ${c?.artisanYears ?? bracelet.artisan.yearsActive} years of craft` : ""}. #MkenyaAsili`,
    `Tap the bracelet. Discover the story. My Mkenya Asili "${d}" was made by ${a} in Kenya. #MkenyaAsili`
  ];
  const hashtags = ["#MkenyaAsili", "#CarryTheCulture", "#DiscoverTheStory", "#KenyanHeritage", "#SupportArtisans", "#EthicalFashion", "#RootedInKenya"];
  return (
    <div className="space-y-5">
      <PageTitle eyebrow="Mkenya Asili" title="Share your story" lede="Spread the culture. Inspire others." />
      <div className="pp-card overflow-hidden">
        {images[0] ? (
          <div className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/product-image/${images[0].id}`} alt={images[0].alt || `${d} bracelet`} className="aspect-[4/3] w-full object-cover" />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-4 text-white">
              <p className="pp-eyebrow !text-white/80">Mkenya Asili</p>
              <p className="font-display text-[1.3rem]">{d}</p>
              <p className="text-[0.8125rem] text-white/80">{a} · {comm}</p>
            </div>
          </div>
        ) : (
          <div className="bg-ink p-5 text-white">
            <p className="pp-eyebrow !text-white/70">Mkenya Asili</p>
            <p className="font-display text-[1.4rem]">{d}</p>
            <p className="text-[0.8125rem] text-white/70">{a} · {comm}</p>
          </div>
        )}
      </div>
      <SharePanel url={url} title={`${d} — Mkenya Asili`} captions={captions} hashtags={hashtags} braceletId={bracelet.id} isOwner={isOwner} />
      {isOwner && <p className="text-center text-[0.8125rem] text-ink/60">Sharing your story earns 50 points the first time.</p>}
    </div>
  );
}
