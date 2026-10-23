import { assignableNames } from "@/lib/queries/collections";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBracelet, getDesignOptions, getArtisanOptions, getCommunityOptions } from "@/lib/queries/admin";
import { updateBraceletAction } from "@/lib/admin-actions/bracelets";
import BraceletForm from "@/components/admin/BraceletForm";
import { requirePermission } from "@/lib/admin/actor";

export const metadata: Metadata = { title: "Edit bracelet" };

export default async function EditBraceletPage({
  params,
  searchParams
}: {
  params: { id: string };
  searchParams: { error?: string };
}) {
  await requirePermission("products.update", "/admin/bracelets");
  const [bracelet, designs, artisans, communities] = await Promise.all([
    getBracelet(params.id),
    getDesignOptions(),
    getArtisanOptions(),
    getCommunityOptions()
  ]);
  if (!bracelet) notFound();

  return (
    <div>
      <h1 className="text-2xl font-bold">Edit {bracelet.code}</h1>
      <BraceletForm collections={await assignableNames("collection")} action={updateBraceletAction} bracelet={bracelet} designs={designs} artisans={artisans} communities={communities} error={searchParams.error} />
    </div>
  );
}
