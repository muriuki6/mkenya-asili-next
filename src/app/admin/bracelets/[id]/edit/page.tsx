import { assignableNames } from "@/lib/queries/collections";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBracelet, getDesignOptions, getArtisanOptions, getCommunityOptions } from "@/lib/queries/admin";
import { updateBraceletAction } from "@/lib/admin-actions/bracelets";
import BraceletForm from "@/components/admin/BraceletForm";
import { requirePermission } from "@/lib/admin/actor";
import { getRequestSiteOrigin } from "../../../site-origin";

export const metadata: Metadata = { title: "Edit bracelet" };

export default async function EditBraceletPage({
  params,
  searchParams
}: {
  params: { id: string };
  searchParams: { error?: string };
}) {
  await requirePermission("products.update", "/admin/bracelets");
  const [bracelet, designs, artisans, communities, collections] = await Promise.all([
    getBracelet(params.id),
    getDesignOptions(),
    getArtisanOptions(),
    getCommunityOptions(),
    assignableNames("collection")
  ]);
  if (!bracelet) notFound();

  const siteOrigin = getRequestSiteOrigin();

  return (
    <div className="mx-auto max-w-[1440px]">
      <h1 className="text-2xl font-bold">Edit {bracelet.code}</h1>
      <section className="mt-3 rounded-lg border border-ink/10 bg-white p-4 text-sm">
        <h2 className="!font-sans !text-base font-semibold">NFC tag address</h2>
        <p className="mt-1"><a className="font-semibold underline" href={`/admin/stories/${bracelet.id}`}>Edit what customers see after tapping →</a></p>
        <p className="mt-1 text-stone">Write this address onto the tag with any NFC writer app. A tap opens the story page for this piece.</p>
        <p className="mt-2 break-all rounded bg-bone px-3 py-2 font-mono text-xs select-all">{`${siteOrigin}/nfc/${bracelet.code}`}</p>
        <p className="mt-2 text-xs text-stone">
          <a className="underline" href={`/nfc/${bracelet.code}`} target="_blank" rel="noreferrer">Preview the story page</a>
          {" · "}This is a plain link. Anyone can copy it, so it identifies the record but does not prove the physical item is genuine.
        </p>
      </section>
      <BraceletForm
        collections={collections}
        action={updateBraceletAction}
        bracelet={bracelet}
        designs={designs}
        artisans={artisans}
        communities={communities}
        error={searchParams.error}
      />
    </div>
  );
}
