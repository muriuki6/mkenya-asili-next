import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDesign, getCommunityOptions, getArtisanOptions } from "@/lib/queries/admin";
import { updateDesignAction } from "@/lib/admin-actions/designs";
import DesignForm from "@/components/admin/DesignForm";
import { requirePermission } from "@/lib/admin/actor";

export const metadata: Metadata = { title: "Edit design" };

export default async function EditDesignPage({
  params,
  searchParams
}: {
  params: { id: string };
  searchParams: { error?: string };
}) {
  await requirePermission("products.update", "/admin/designs");
  const [design, communities, artisans] = await Promise.all([
    getDesign(params.id),
    getCommunityOptions(),
    getArtisanOptions()
  ]);
  if (!design) notFound();

  return (
    <div>
      <h1 className="text-2xl font-bold">Edit {design.name}</h1>
      <DesignForm action={updateDesignAction} design={design} communities={communities} artisans={artisans} error={searchParams.error} />
    </div>
  );
}
