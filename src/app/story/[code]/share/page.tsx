import { notFound } from "next/navigation";
import { getPassportView } from "@/lib/queries/passport-view";
import { passportMetadata } from "@/lib/passport-meta";
import { getCurrentUser } from "@/lib/auth";
import { staticSiteUrl } from "@/lib/site";
import { WAYS_TO_EARN } from "@/lib/circle";
import { pick } from "@/lib/story-content";
import SharePanel from "@/components/story/SharePanel";
import { Screen, GradBlock } from "@/components/story/Bits";

export function generateMetadata({ params }: { params: { code: string } }) {
  return passportMetadata(params.code, "Share");
}

export default async function SharePage({ params }: { params: { code: string } }) {
  const view = await getPassportView(params.code);
  if (!view) notFound();
  const { bracelet, images, content: c } = view;
  const user = await getCurrentUser();
  const isOwner = Boolean(user && bracelet.ownerId === user.id);
  const url = `${staticSiteUrl()}/nfc/${bracelet.code}`;
  const d = String(pick(c?.itemName, bracelet.design.name));
  const a = String(pick(c?.artisanName, bracelet.artisan.name));
  const comm = bracelet.community.name;
  const years = pick(c?.artisanYears, bracelet.artisan.yearsActive);
  const reward = WAYS_TO_EARN.find((w) => w.name === "Share your story")?.points ?? 50;
  const captions = [
    "I just discovered the story behind my Mkenya Asili bracelet. Carrying Kenyan culture wherever I go. #MkenyaAsili #CarryTheCulture",
    `This isn't just a bracelet, it's a connection to the ${comm} Community. Handcrafted by ${a}${years ? ` with ${years} years of tradition` : ""}. #MkenyaAsili`,
    `Tap the bracelet. Discover the story. My Mkenya Asili "${d}" was made by ${a} in Kenya. Rooted in Kenya. Connected to the World. #MkenyaAsili`
  ];
  const hashtags = ["#MkenyaAsili", "#CarryTheCulture", "#DiscoverTheStory", "#KenyanHeritage", "#SupportArtisans", "#EthicalFashion", "#RootedInKenya"];
  const hero = images[0] ? { src: `/api/product-image/${images[0].id}`, alt: images[0].alt || `${d} bracelet` } : null;

  return (
    <Screen bg="bg-white">
      <div className="mx-auto max-w-[720px] px-4 pb-6 pt-6">
        <header className="text-center">
          <p className="text-[9.5px] font-medium uppercase tracking-[0.3em] text-gray-400">Mkenya Asili</p>
          <h1 className="mt-2 font-display text-[26px] leading-tight text-sp-red">Share Your Story</h1>
          <p className="mt-1.5 text-[11.5px] text-gray-500">Spread the culture. Inspire others.</p>
        </header>

        <div className="mt-6">
          <SharePanel
            url={url}
            title={`${d} — Mkenya Asili`}
            hero={hero}
            itemName={d}
            byline={`${a} · ${comm} Community`}
            captions={captions}
            hashtags={hashtags}
            braceletId={bracelet.id}
            isOwner={isOwner}
          />
        </div>

        <GradBlock className="mt-6">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-sp-gold">Why share?</p>
          <h2 className="mt-1.5 font-display text-[18px] text-white">More Than a Post</h2>
          <p className="mt-3 text-[11.5px] text-white/85">When you share your Mkenya Asili story, you become part of a global movement.</p>
          <ul className="mt-4 space-y-2 text-[11.5px] text-white/90">
            {[
              "Raises awareness for handmade Kenyan artisan crafts",
              "Helps preserve traditional Kenyan heritage",
              "Supports economic opportunities for rural communities",
              `Earns bracelet owners ${reward} Mkenya Asili points, once`
            ].map((t) => (
              <li key={t} className="flex gap-2"><span aria-hidden="true" className="mt-[7px] h-1 w-1 flex-none rounded-full bg-sp-gold" />{t}</li>
            ))}
          </ul>
        </GradBlock>
      </div>
    </Screen>
  );
}
