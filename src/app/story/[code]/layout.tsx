import { notFound } from "next/navigation";
import { getPassportView } from "@/lib/queries/passport-view";
import { StoryTopBar, StoryBottomNav } from "@/components/story/StoryChrome";

/**
 * The story shell. Deliberately outside the (site) group: a person who has
 * just tapped a bracelet gets a focused, app-like page with its own bottom
 * navigation, not the shop's header and footer. Each page paints its own
 * background, as the prototype does.
 */
export default async function StoryLayout({
  children,
  params
}: {
  children: React.ReactNode;
  params: { code: string };
}) {
  const view = await getPassportView(params.code);
  if (!view) notFound();
  const code = view.bracelet.code;
  return (
    <div className="sp min-h-screen bg-white">
      <StoryTopBar code={code} />
      <main>{children}</main>
      <StoryBottomNav code={code} />
    </div>
  );
}
