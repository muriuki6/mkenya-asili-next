import { assignableNames } from "@/lib/queries/collections";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDesign, getCommunityOptions, getArtisanOptions } from "@/lib/queries/admin";
import { updateDesignAction } from "@/lib/admin-actions/designs";
import DesignForm from "@/components/admin/DesignForm";
import { requirePermission } from "@/lib/admin/actor";
import { getDesignImages } from "@/lib/queries/design-images";
import { DesignGalleryManager } from "@/components/admin/DesignGalleryManager";

export const metadata: Metadata = { title: "Edit design" };

export default async function EditDesignPage({
  params,
  searchParams
}: {
  params: { id: string };
  searchParams: { error?: string; created?: string };
}) {
  await requirePermission("products.update", "/admin/designs");
  const [design, communities, artisans, images] = await Promise.all([
    getDesign(params.id),
    getCommunityOptions(),
    getArtisanOptions(),
    getDesignImages(params.id)
  ]);
  if (!design) notFound();

  return (
    <div>
      <h1 className="text-2xl font-bold">Edit {design.name}</h1>
      {searchParams.created && (
        <p role="status" className="mt-4 border border-ink/20 bg-ink/[0.04] px-3 py-2 text-sm">
          Design created. Add its photographs below to put it in the shop.
        </p>
      )}
      <DesignForm categories={await assignableNames("category")} action={updateDesignAction} design={design} communities={communities} artisans={artisans} error={searchParams.error} />
      <DesignGalleryManager designId={design.id} designName={design.name} images={images} />
    </div>
  );
}
