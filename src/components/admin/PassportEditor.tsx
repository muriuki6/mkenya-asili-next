"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { ProductImage } from "@/components/ui/ProductImage";
import clsx from "clsx";
import { Field, TextInput, Select } from "@/components/ui/Field";
import { Alert } from "@/components/ui/Alert";
import PassportCard from "@/components/story/PassportCard";
import CertificateCard from "@/components/story/CertificateCard";
import {
  collectionLabel,
  communityLabel,
  originLine,
  shortDate,
  longDate,
  mrzLines,
  storyRows,
  rewardRows,
  type PassportDocData,
  type StoryRow,
  type RewardRow
} from "@/lib/passport-doc";

type Bracelet = {
  id?: string;
  code?: string;
  designId?: string;
  artisanId?: string;
  communityId?: string;
  collection?: string;
  editionNumber?: number;
  editionSize?: number;
  priceUSD?: number;
  status?: string;
  compareAtPriceUSD?: number | null;
  costUSD?: number | null;
  size?: string | null;
  material?: string | null;
  dimensions?: string | null;
  weightGrams?: number | null;
  /** ISO timestamps. */
  createdAt?: string;
  activatedAt?: string | null;
};

type DesignOpt = { id: string; name: string; communityId: string | null; artisanId: string | null; imageId: string | null };
type ArtisanOpt = { id: string; name: string; origin: string; communityId: string | null };
type CommunityOpt = { id: string; name: string; county: string };

/**
 * One form, in the order a passport reads, with the passport drawn beside it
 * and redrawn as you type. The preview is the same component the public pages
 * use, so what you see here is what customers see.
 */
export default function PassportEditor({
  action,
  bracelet,
  designs,
  artisans,
  communities,
  collections,
  live,
  siteHost,
  error,
  saved = false,
  showCost = false
}: {
  action: (formData: FormData) => void;
  bracelet?: Bracelet;
  designs: DesignOpt[];
  artisans: ArtisanOpt[];
  communities: CommunityOpt[];
  collections?: string[];
  /** Real stories and rewards for an existing piece; omitted for a new one. */
  live?: { stories: StoryRow[]; rewards: RewardRow[] };
  /** The site's address without the scheme, for the certificate's printed link. */
  siteHost: string;
  error?: string;
  saved?: boolean;
  showCost?: boolean;
}) {
  const isEdit = Boolean(bracelet?.id);
  const [code, setCode] = useState(bracelet?.code ?? "");
  const [designId, setDesignId] = useState(bracelet?.designId ?? "");
  const [artisanId, setArtisanId] = useState(bracelet?.artisanId ?? "");
  const [communityId, setCommunityId] = useState(bracelet?.communityId ?? "");
  const [collection, setCollection] = useState(bracelet?.collection ?? collections?.[0] ?? "Heritage Collection");
  const [editionNumber, setEditionNumber] = useState(String(bracelet?.editionNumber ?? ""));
  const [editionSize, setEditionSize] = useState(String(bracelet?.editionSize ?? 100));
  const today = new Date().toISOString().slice(0, 10);
  const [madeOn, setMadeOn] = useState((bracelet?.createdAt ?? new Date().toISOString()).slice(0, 10));
  const [tab, setTab] = useState<"passport" | "certificate">("passport");

  const doc: PassportDocData = useMemo(() => {
    const design = designs.find((d) => d.id === designId);
    const artisan = artisans.find((a) => a.id === artisanId);
    const community = communities.find((c) => c.id === communityId);
    const number = Math.max(0, Math.trunc(Number(editionNumber) || 0));
    const size = Math.max(0, Math.trunc(Number(editionSize) || 0));
    const shownCode = (code.trim().toUpperCase() || "MB000").replace(/[^A-Z0-9]/g, "");
    const artisanName = artisan?.name ?? "Choose an artisan";
    const made = new Date(`${madeOn || today}T12:00:00Z`);
    return {
      code: shownCode,
      designName: design?.name ?? "Choose a design",
      imageId: design?.imageId ?? null,
      collection: collectionLabel(collection),
      editionNumber: number,
      editionSize: size,
      origin: originLine(artisan?.origin, community?.county),
      artisanName,
      community: community ? communityLabel(community.name) : "Choose a community",
      created: shortDate(made),
      createdLong: longDate(made),
      activated: bracelet?.activatedAt ? shortDate(bracelet.activatedAt) : null,
      stories: live?.stories ?? storyRows(new Set(), false, false),
      rewards: live?.rewards ?? rewardRows(null),
      mrz: mrzLines(artisanName, shownCode, number, size),
      displayUrl: `${siteHost}/story/${shownCode}`
    };
  }, [code, designId, artisanId, communityId, collection, editionNumber, editionSize, madeOn, today, designs, artisans, communities, live, siteHost, bracelet?.activatedAt]);

  const artisan = artisans.find((a) => a.id === artisanId);

  function chooseDesign(id: string) {
    setDesignId(id);
    const d = designs.find((x) => x.id === id);
    // A design already names its maker and community: start from those.
    if (d?.artisanId) setArtisanId(d.artisanId);
    if (d?.communityId) setCommunityId(d.communityId);
  }
  function chooseArtisan(id: string) {
    setArtisanId(id);
    const a = artisans.find((x) => x.id === id);
    if (a?.communityId) setCommunityId(a.communityId);
  }

  return (
    <div className="mt-6 grid gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,500px)] xl:items-start">
      <form action={action} className="space-y-6">
        {error && <Alert tone="error">{error}</Alert>}
        {saved && <Alert tone="success">Saved. The passport and certificate are updated.</Alert>}
        {bracelet?.id && <input type="hidden" name="id" value={bracelet.id} />}

        <Section title="Passport" note="The identity at the top of the passport.">
          <Field label="Bracelet ID" htmlFor="code" hint="Unique, letters and numbers, e.g. MB013. This is the code in the NFC address.">
            <TextInput id="code" name="code" required value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" />
          </Field>
          <Field label="Design" htmlFor="designId" hint="Choosing a design fills in its artisan and community.">
            <Select id="designId" name="designId" required value={designId} onChange={(e) => chooseDesign(e.target.value)}>
              <option value="">Choose</option>
              {designs.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </Select>
          </Field>
          {designId && (() => {
            const selectedDesign = designs.find((d) => d.id === designId);
            return selectedDesign ? (
              <div className="rounded border border-line p-3">
                <p className="text-sm font-medium">Photos for this design</p>
                <p className="mt-1 text-xs text-stone">Photos are shared by every piece of this design.</p>
                <p className="mt-1 font-mono text-[0.65rem] uppercase tracking-wider text-stone">{selectedDesign.imageId ? "Primary photo" : "No photo"}</p>
                <ProductImage imageId={selectedDesign.imageId} alt={`${selectedDesign.name} design`} placeholderSize="sm" className="mt-3 h-14 w-20 rounded" />
                <Link href={`/admin/designs/${selectedDesign.id}/edit#photos`} className="mt-2 inline-block text-xs font-medium text-brand underline underline-offset-4">Manage design photos →</Link>
              </div>
            ) : null;
          })()}
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Edition number" htmlFor="editionNumber">
              <TextInput id="editionNumber" name="editionNumber" type="number" min={1} required value={editionNumber} onChange={(e) => setEditionNumber(e.target.value)} />
            </Field>
            <Field label="Edition size" htmlFor="editionSize">
              <TextInput id="editionSize" name="editionSize" type="number" min={1} required value={editionSize} onChange={(e) => setEditionSize(e.target.value)} />
            </Field>
          </div>
        </Section>

        <Section title="Bracelet details" note="The rows under “Bracelet details” on the passport, and on the certificate.">
          <Field label="Collection" htmlFor="collection">
            {collections && collections.length > 0 ? (
              <Select id="collection" name="collection" required value={collection} onChange={(e) => setCollection(e.target.value)}>
                {collection && !collections.includes(collection) && <option value={collection}>{collection}</option>}
                {collections.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            ) : (
              <TextInput id="collection" name="collection" required value={collection} onChange={(e) => setCollection(e.target.value)} />
            )}
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Artisan" htmlFor="artisanId">
              <Select id="artisanId" name="artisanId" required value={artisanId} onChange={(e) => chooseArtisan(e.target.value)}>
                <option value="">Choose</option>
                {artisans.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </Select>
            </Field>
            <Field label="Community" htmlFor="communityId">
              <Select id="communityId" name="communityId" required value={communityId} onChange={(e) => setCommunityId(e.target.value)}>
                <option value="">Choose</option>
                {communities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </Field>
          </div>
          <Field label="Created" htmlFor="madeOn" hint="The day the piece was made. Printed as “Created” on the passport and certificate.">
            <TextInput id="madeOn" name="madeOn" type="date" max={today} value={madeOn} onChange={(e) => setMadeOn(e.target.value)} />
          </Field>
          <dl className="space-y-2.5 rounded-lg bg-bone px-4 py-3 text-sm">
            <ReadOnly k="Origin">
              {doc.origin}
              {artisanId && (
                <>
                  {" "}
                  <Link className="underline" href={`/admin/artisans/${artisanId}/edit`}>Edit on the artisan&rsquo;s record</Link>
                </>
              )}
              <span className="block text-xs text-stone">Taken from {artisan ? `${artisan.name}’s` : "the artisan’s"} “from” line, so it is the same everywhere it appears.</span>
            </ReadOnly>
            <ReadOnly k="Activated">
              {doc.activated ?? "Not yet activated"}
              <span className="block text-xs text-stone">Written by the owner&rsquo;s first tap. It is never typed in, so it always records a real activation.</span>
            </ReadOnly>
          </dl>
        </Section>

        <Section title="Stories & rewards" note="Unlocked automatically; shown on the passport as they happen.">
          <p className="text-sm text-stone">
            The four stories unlock when the owner activates. <strong className="text-ink">Artisan Video</strong> unlocks once the piece is activated and a video has been added to its story pages. Rewards show as Earned for the signed-in owner only.
          </p>
          {isEdit && (
            <p className="text-sm">
              <Link className="font-semibold underline" href={`/admin/stories/${bracelet!.id}`}>Edit the story pages, add the artisan video →</Link>
            </p>
          )}
        </Section>

        <Section title="Shop details" note="Not shown on the passport.">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Price (USD)" htmlFor="priceUSD">
              <TextInput id="priceUSD" name="priceUSD" type="number" min={0} step="0.01" required defaultValue={bracelet?.priceUSD} />
            </Field>
            <Field label="Previous price (USD)" htmlFor="compareAtPriceUSD" hint="Optional. Shown struck through when higher than the price.">
              <TextInput id="compareAtPriceUSD" name="compareAtPriceUSD" type="number" min={0} step="0.01" defaultValue={bracelet?.compareAtPriceUSD ?? ""} />
            </Field>
            {showCost && (
              <Field label="Cost price (USD)" htmlFor="costUSD" hint={bracelet?.costUSD != null && bracelet?.priceUSD ? `Margin at the current price: $${(bracelet.priceUSD - bracelet.costUSD).toFixed(2)} (${(((bracelet.priceUSD - bracelet.costUSD) / bracelet.priceUSD) * 100).toFixed(0)}%). Visible to finance only.` : "Visible to finance only."}>
                <TextInput id="costUSD" name="costUSD" type="number" min={0} step="0.01" defaultValue={bracelet?.costUSD ?? ""} />
              </Field>
            )}
            <Field label="Size" htmlFor="size"><TextInput id="size" name="size" maxLength={40} defaultValue={bracelet?.size ?? ""} placeholder="e.g. Medium, adjustable" /></Field>
            <Field label="Material" htmlFor="material"><TextInput id="material" name="material" maxLength={80} defaultValue={bracelet?.material ?? ""} /></Field>
            <Field label="Dimensions" htmlFor="dimensions"><TextInput id="dimensions" name="dimensions" maxLength={60} defaultValue={bracelet?.dimensions ?? ""} placeholder="e.g. 18 cm × 3 cm" /></Field>
            <Field label="Weight (grams)" htmlFor="weightGrams"><TextInput id="weightGrams" name="weightGrams" type="number" min={0} defaultValue={bracelet?.weightGrams ?? ""} /></Field>
          </div>
          <Field label="Status" htmlFor="status" hint="Normally moves on its own: Sold at checkout, Activated by the owner's tap. Changing it here does not award points or write the journey.">
            <Select id="status" name="status" defaultValue={bracelet?.status ?? "IN_STOCK"}>
              <option value="IN_STOCK">In stock</option>
              <option value="SOLD">Sold</option>
              <option value="ACTIVATED">Activated</option>
            </Select>
          </Field>
        </Section>

        <button type="submit" className="min-h-[46px] rounded-full bg-brand px-7 text-sm font-semibold text-bone">
          {isEdit ? "Save passport" : "Create passport"}
        </button>
      </form>

      {/* ── Live preview ── */}
      <aside className="xl:sticky xl:top-6" aria-label="Live preview">
        <div className="flex items-center justify-between gap-3">
          <p className="font-mono text-label uppercase tracking-wider text-stone">Live preview</p>
          <div role="tablist" aria-label="Document" className="inline-flex rounded-full border border-ink/15 bg-white p-0.5 text-sm">
            {(["passport", "certificate"] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={clsx("min-h-[36px] rounded-full px-4 font-medium capitalize", tab === t ? "bg-ink text-bone" : "text-stone hover:text-ink")}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="sp mt-3 overflow-hidden rounded-2xl">
          {tab === "passport" ? (
            <div className="bg-[#262221] px-4 py-6">
              <PassportCard d={doc} interactive={false} />
            </div>
          ) : (
            <div className="bg-[#faf9f7] px-4 py-6">
              <CertificateCard d={doc} />
            </div>
          )}
        </div>

        <p className="mt-3 text-xs text-stone">
          Drawn by the same component as the public pages. Until the owner activates, the stories show as locked and rewards show without progress.
        </p>
        {isEdit && bracelet?.code && (
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <a className="underline" href={`/story/${bracelet.code}/passport`} target="_blank" rel="noreferrer">Open public passport ↗</a>
            <a className="underline" href={`/story/${bracelet.code}/certificate`} target="_blank" rel="noreferrer">Open public certificate ↗</a>
          </p>
        )}
      </aside>
    </div>
  );
}

function Section({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-5 rounded-xl border border-ink/10 bg-white p-5">
      <legend className="px-2 font-display text-lg">{title}</legend>
      <p className="!-mt-1 text-xs text-stone">{note}</p>
      {children}
    </fieldset>
  );
}

function ReadOnly({ k, children }: { k: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[110px_1fr]">
      <dt className="font-mono text-label uppercase tracking-wider text-stone">{k}</dt>
      <dd>{children}</dd>
    </div>
  );
}
