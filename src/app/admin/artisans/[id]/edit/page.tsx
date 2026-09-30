import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getArtisan, getCommunityOptions } from "@/lib/queries/admin";
import { updateArtisanAction } from "@/lib/admin-actions/artisans";
import ArtisanForm from "@/components/admin/ArtisanForm";
import { requirePermission } from "@/lib/admin/actor";

export const metadata: Metadata = { title: "Edit artisan" };

export default async function EditArtisanPage({
  params,
  searchParams
}: {
  params: { id: string };
  searchParams: { error?: string };
}) {
  await requirePermission("artisans.manage", "/admin/artisans");
  const [artisan, communities] = await Promise.all([getArtisan(params.id), getCommunityOptions()]);
  if (!artisan) notFound();

  return (
    <div>
      <h1 className="text-2xl font-bold">Edit {artisan.name}</h1>
      <ArtisanForm action={updateArtisanAction} artisan={artisan} communities={communities} error={searchParams.error} />
    </div>
  );
}
