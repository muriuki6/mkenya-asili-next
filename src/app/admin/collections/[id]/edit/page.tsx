import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/admin/actor";
import { getAdminTaxonomy, listCoverCandidates, listPickerDesigns } from "@/lib/queries/collections";
import TaxonomyForm from "@/components/admin/TaxonomyForm";

export const metadata: Metadata = { title: "Admin · Edit collection" };

export default async function EditCollectionPage({
  params,
  searchParams
}: {
  params: { id: string };
  searchParams: { error?: string; saved?: string };
}) {
  await requirePermission("collections.manage", `/admin/collections/${params.id}/edit`);
  const row = await getAdminTaxonomy("collection", params.id);
  if (!row) notFound();
  const designs = await listPickerDesigns();
  const memberIds = designs.filter((d) => d.collection === row.label).map((d) => d.id);
  const covers = await listCoverCandidates(memberIds);
  return <TaxonomyForm kind="collection" row={row} designs={designs} covers={covers} error={searchParams.error} saved={!!searchParams.saved} />;
}
