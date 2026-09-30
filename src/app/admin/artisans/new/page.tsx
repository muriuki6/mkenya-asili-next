import type { Metadata } from "next";
import { createArtisanAction } from "@/lib/admin-actions/artisans";
import { getCommunityOptions } from "@/lib/queries/admin";
import ArtisanForm from "@/components/admin/ArtisanForm";
import { requirePermission } from "@/lib/admin/actor";

export const metadata: Metadata = { title: "New artisan" };

export default async function NewArtisanPage({ searchParams }: { searchParams: { error?: string } }) {
  await requirePermission("artisans.manage", "/admin/artisans");
  const communities = await getCommunityOptions();
  return (
    <div>
      <h1 className="text-2xl font-bold">New artisan</h1>
      <ArtisanForm action={createArtisanAction} communities={communities} error={searchParams.error} />
    </div>
  );
}
