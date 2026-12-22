import StoryHome, { generateMetadata as storyMetadata } from "../../story/[code]/page";
import { NfcStoryTopBar, NfcStoryBottomNav } from "./NfcStoryChrome";

/** Render the bracelet's real story page at its NFC tag address. */
export const dynamic = "force-dynamic";

/** The tag address carries the same title as the story page it shows (it had none). */
export function generateMetadata({ params }: { params: { code: string } }) {
  return storyMetadata({ params });
}

export default async function NfcStoryPage({
  params
}: {
  params: { code: string };
}) {
  // Keep the stored code's case intact. The Pieces admin screen writes the
  // database value into the NFC URL, and the story lookup uses exact matching.
  const code = params.code;
  const story = await StoryHome({ params: { code } });

  return (
    <div className="sp min-h-screen bg-white">
      <NfcStoryTopBar code={code} />
      <main>{story}</main>
      <NfcStoryBottomNav code={code} />
    </div>
  );
}
