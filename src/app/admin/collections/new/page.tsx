import type { Metadata } from "next";
import { requirePermission } from "@/lib/admin/actor";
import { listPickerDesigns } from "@/lib/queries/collections";
import TaxonomyForm from "@/components/admin/TaxonomyForm";

export const metadata: Metadata = { title: "Admin · New collection" };

export default async function NewCollectionPage({ searchParams }: { searchParams: { error?: string } }) {
  await requirePermission("collections.manage", "/admin/collections/new");
  const designs = await listPickerDesigns();
  return <TaxonomyForm kind="collection" designs={designs} covers={[]} error={searchParams.error} />;
}
