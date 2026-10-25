import { assignableNames } from "@/lib/queries/collections";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { storyContent } from "@/db/schema";
import { getBracelet, getPassportEditorOptions } from "@/lib/queries/admin";
import { loadPassportExtras } from "@/lib/queries/passport-doc";
import { updateBraceletAction } from "@/lib/admin-actions/bracelets";
import PassportEditor from "@/components/admin/PassportEditor";
import { can } from "@/lib/admin/permissions";
import { requirePermission } from "@/lib/admin/actor";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = { title: "Edit passport" };

export default async function EditBraceletPage({
  params,
  searchParams
}: {
  params: { id: string };
  searchParams: { error?: string; saved?: string };
}) {
  const actor = await requirePermission("products.update", "/admin/bracelets");
  const [bracelet, options, collections] = await Promise.all([
    getBracelet(params.id),
    getPassportEditorOptions(),
    assignableNames("collection")
  ]);
  if (!bracelet) notFound();

  const [content] = await db
    .select({ artisanVideoUrl: storyContent.artisanVideoUrl })
    .from(storyContent)
    .where(eq(storyContent.braceletId, bracelet.id))
    .limit(1);
  // Real states for this piece; an admin may see the owner's progress.
  const live = await loadPassportExtras({
    braceletId: bracelet.id,
    status: bracelet.status,
    videoUrl: content?.artisanVideoUrl,
    rewardsFor: bracelet.ownerId
  });

  return (
    <div className="mx-auto max-w-[1440px]">
      <h1 className="text-2xl font-bold">Edit passport &middot; {bracelet.code}</h1>
      <section className="mt-3 rounded-lg border border-ink/10 bg-white p-4 text-sm">
        <h2 className="!font-sans !text-base font-semibold">NFC tag address</h2>
        <p className="mt-1"><a className="font-semibold underline" href={`/admin/stories/${bracelet.id}`}>Edit what customers see after tapping →</a></p>
        <p className="mt-1 text-stone">Write this address onto the tag with any NFC writer app. A tap opens the story page for this piece.</p>
        <p className="mt-2 break-all rounded bg-bone px-3 py-2 font-mono text-xs select-all">{`${SITE_URL}/nfc/${bracelet.code}`}</p>
        <p className="mt-2 text-xs text-stone">
          <a className="underline" href={`/story/${bracelet.code}`} target="_blank" rel="noreferrer">Preview the story page</a>
          {" · "}This is a plain link. Anyone can copy it, so it identifies the record but does not prove the physical item is genuine.
        </p>
      </section>
      <PassportEditor
        action={updateBraceletAction}
        bracelet={{
          ...bracelet,
          createdAt: bracelet.createdAt.toISOString(),
          activatedAt: bracelet.activatedAt ? bracelet.activatedAt.toISOString() : null
        }}
        designs={options.designs}
        artisans={options.artisans}
        communities={options.communities}
        collections={collections}
        live={live}
        siteHost={SITE_URL.replace(/^https?:\/\//, "")}
        showCost={can(actor.roles, "finance.view")}
        error={searchParams.error}
        saved={Boolean(searchParams.saved)}
      />
    </div>
  );
}
