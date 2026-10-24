import { notFound } from "next/navigation";
import { getPassportView } from "@/lib/queries/passport-view";
import { passportMetadata } from "@/lib/passport-meta";
import { parseColorway, beadHex } from "@/lib/bead-colors";
import { PageTitle, Card, Prose } from "@/components/story/Bits";

export function generateMetadata({ params }: { params: { code: string } }) {
  return passportMetadata(params.code, "Culture");
}

export default async function CulturePage({ params }: { params: { code: string } }) {
  const view = await getPassportView(params.code);
  if (!view) notFound();
  const { design } = view.bracelet;
  const c = view.content;
  const community = view.bracelet.community;
  const colours = parseColorway(design.colors);
  const sections: [string, string][] = [
    ["The story", c?.cultureStory || design.story],
    ["Design inspiration", c?.cultureInspiration || design.designInspiration],
    ["Pattern meaning", c?.culturePatterns || design.symbolicPatterns],
    ...(c?.traditionalContext
      ? ([["Traditional context", c.traditionalContext]] as [string, string][])
      : ([["In daily life", design.dailyLifeContext], ["A living tradition", design.livingTradition]] as [string, string][]))
  ];
  return (
    <div className="space-y-5">
      <PageTitle eyebrow="Cultural heritage" title={c?.itemName || design.name} lede={`From ${community.name}, ${community.county}`} />
      {sections.filter(([, t]) => t && t.trim()).map(([h, t]) => (
        <Card key={h} title={h}><Prose>{t}</Prose></Card>
      ))}
      <Card title="Colourway">
        <ul className="grid grid-cols-2 gap-2">
          {colours.map((c) => (
            <li key={c} className="flex items-center gap-3 rounded-xl border border-ink/10 bg-ivory-dim p-3 text-[0.9375rem] capitalize text-ink">
              <span className="h-8 w-8 flex-none rounded-full border border-ink/15" style={{ backgroundColor: beadHex(c) }} aria-hidden="true" />
              {c}
            </li>
          ))}
        </ul>
        {c?.colourMeanings && <div className="mt-4 border-t border-ink/10 pt-4"><Prose>{c.colourMeanings}</Prose></div>}
      </Card>
    </div>
  );
}
