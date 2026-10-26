import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { bracelets, designs, artisanProfiles, storyContent } from "@/db/schema";
import { requirePermission } from "@/lib/admin/actor";
import { saveStoryAction, resetStoryAction } from "@/lib/admin-actions/stories";
import { STORY_FIELDS } from "@/lib/story-content";
import { Alert } from "@/components/ui/Alert";
import { Field, TextInput, TextArea } from "@/components/ui/Field";
import { getRequestSiteOrigin } from "../../site-origin";

export const metadata: Metadata = { title: "Admin · Edit story page" };

export default async function EditStoryPage({ params, searchParams }: { params: { id: string }; searchParams: { error?: string; saved?: string } }) {
  await requirePermission("products.update", "/admin/stories");
  const siteOrigin = getRequestSiteOrigin();
  const [piece] = await db
    .select({ id: bracelets.id, code: bracelets.code, designName: designs.name, artisanName: artisanProfiles.name, story: designs.story, bio: artisanProfiles.bio })
    .from(bracelets)
    .innerJoin(designs, eq(bracelets.designId, designs.id))
    .innerJoin(artisanProfiles, eq(bracelets.artisanId, artisanProfiles.id))
    .where(eq(bracelets.id, params.id))
    .limit(1);
  if (!piece) notFound();
  const [row] = await db.select().from(storyContent).where(eq(storyContent.braceletId, piece.id)).limit(1);
  const current = (row ?? {}) as Record<string, unknown>;
  const fallbackHint: Record<string, string> = { itemName: piece.designName, artisanName: piece.artisanName };
  const groups = ["Item", "Artisan", "Culture", "Impact"] as const;

  return (
    <div className="mx-auto max-w-[900px]">
      <Link href="/admin/stories" className="text-sm underline">← All story pages</Link>
      <header className="mt-3 border-b border-ink/15 pb-5">
        <p className="eyebrow">Story page · {piece.code}</p>
        <h1 className="mt-2 font-display text-3xl">{piece.designName}</h1>
        <p className="mt-2 break-all font-mono text-xs text-stone select-all">NFC address: {`${siteOrigin}/nfc/${piece.code}`}</p>
        <p className="mt-2 text-sm"><a className="underline" href={`/nfc/${piece.code}`} target="_blank" rel="noreferrer">Open the live page</a></p>
      </header>
      {searchParams.saved && <div className="mt-5"><Alert tone="success">Saved. The page is updated.</Alert></div>}
      {searchParams.error && <div className="mt-5"><Alert tone="error">{searchParams.error}</Alert></div>}

      <form action={saveStoryAction} className="mt-6 space-y-10">
        <input type="hidden" name="id" value={piece.id} />
        {groups.map((g) => (
          <fieldset key={g} className="space-y-5">
            <legend className="font-display text-2xl">{g === "Item" ? "Item details" : g === "Artisan" ? "Artisan, video and story" : g === "Culture" ? "Culture" : "Impact"}</legend>
            {STORY_FIELDS.filter((f) => f.group === g).map((f) => (
              <Field key={f.key} label={f.label} htmlFor={f.key} hint={f.help ?? (fallbackHint[f.key] ? `Blank uses: ${fallbackHint[f.key]}` : "Blank uses the stored record.")}>
                {f.kind === "area" ? (
                  <TextArea id={f.key} name={f.key} defaultValue={String(current[f.key] ?? "")} maxLength={f.max} rows={f.max > 1500 ? 8 : 4} />
                ) : (
                  <TextInput id={f.key} name={f.key} defaultValue={String(current[f.key] ?? "")} maxLength={f.max} type={f.kind === "number" ? "number" : f.kind === "url" ? "url" : "text"} inputMode={f.kind === "number" ? "numeric" : undefined} />
                )}
              </Field>
            ))}
          </fieldset>
        ))}
        <div className="sticky bottom-0 -mx-2 flex flex-wrap items-center gap-3 border-t border-ink/10 bg-bone/95 p-3 backdrop-blur">
          <button type="submit" className="min-h-[46px] rounded-full bg-brand px-7 font-semibold text-white">Save story page</button>
          <span className="text-xs text-stone">{row?.updatedAt ? `Last saved ${row.updatedAt.toLocaleString("en-GB")}${row.updatedBy ? ` by ${row.updatedBy}` : ""}` : "Nothing customised yet."}</span>
        </div>
      </form>
      {row && (
        <form action={resetStoryAction} className="mt-8 border-t border-ink/10 pt-5">
          <input type="hidden" name="id" value={piece.id} />
          <button type="submit" className="text-sm text-danger underline">Remove all custom text and go back to the stored records</button>
        </form>
      )}
    </div>
  );
}
