import { notFound } from "next/navigation";
import { NfcStoryTopBar, NfcStoryBottomNav } from "../NfcStoryChrome";
import ArtisanPage, { generateMetadata as artisanMetadata } from "../../../story/[code]/artisan/page";
import CertificatePage, { generateMetadata as certificateMetadata } from "../../../story/[code]/certificate/page";
import CulturePage, { generateMetadata as cultureMetadata } from "../../../story/[code]/culture/page";
import ImpactPage, { generateMetadata as impactMetadata } from "../../../story/[code]/impact/page";
import MapPage, { generateMetadata as mapMetadata } from "../../../story/[code]/map/page";
import PassportPage, { generateMetadata as passportMetadata } from "../../../story/[code]/passport/page";
import RewardsPage, { generateMetadata as rewardsMetadata } from "../../../story/[code]/rewards/page";
import SharePage, { generateMetadata as shareMetadata } from "../../../story/[code]/share/page";

const pages = {
  artisan: ArtisanPage,
  certificate: CertificatePage,
  culture: CulturePage,
  impact: ImpactPage,
  map: MapPage,
  passport: PassportPage,
  rewards: RewardsPage,
  share: SharePage
} as const;

type Section = keyof typeof pages;

const titles = {
  artisan: artisanMetadata,
  certificate: certificateMetadata,
  culture: cultureMetadata,
  impact: impactMetadata,
  map: mapMetadata,
  passport: passportMetadata,
  rewards: rewardsMetadata,
  share: shareMetadata
} as const;

/** Each section keeps the title of the story page it shows (the tag address had none). */
export function generateMetadata({ params }: { params: { code: string; section: string } }) {
  const meta = titles[params.section as Section];
  return meta ? meta({ params: { code: params.code } }) : {};
}

/** Serve the existing story section pages under the NFC tag address. */
export const dynamic = "force-dynamic";

export default async function NfcStorySectionPage({
  params
}: {
  params: { code: string; section: string };
}) {
  const section = params.section as Section;
  const Page = pages[section];
  if (!Page) notFound();

  const code = params.code;
  const content = await Page({ params: { code } });

  return (
    <div className="sp min-h-screen bg-white">
      <NfcStoryTopBar code={code} />
      <main>{content}</main>
      <NfcStoryBottomNav code={code} />
    </div>
  );
}
