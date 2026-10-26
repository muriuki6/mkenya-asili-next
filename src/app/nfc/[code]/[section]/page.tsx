import { notFound } from "next/navigation";
import { NfcStoryTopBar, NfcStoryBottomNav } from "../NfcStoryChrome";
import ArtisanPage from "../../../story/[code]/artisan/page";
import CertificatePage from "../../../story/[code]/certificate/page";
import CulturePage from "../../../story/[code]/culture/page";
import ImpactPage from "../../../story/[code]/impact/page";
import MapPage from "../../../story/[code]/map/page";
import PassportPage from "../../../story/[code]/passport/page";
import RewardsPage from "../../../story/[code]/rewards/page";
import SharePage from "../../../story/[code]/share/page";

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
