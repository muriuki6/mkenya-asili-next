import type { Metadata } from "next";
import { requirePermission } from "@/lib/admin/actor";
import { listPickerDesigns } from "@/lib/queries/collections";
import TaxonomyForm from "@/components/admin/TaxonomyForm";

export const metadata: Metadata = { title: "Admin · New category" };

export default async function NewCategoryPage({ searchParams }: { searchParams: { error?: string } }) {
  await requirePermission("categories.manage", "/admin/categories/new");
  const designs = await listPickerDesigns();
  return <TaxonomyForm kind="category" designs={designs} covers={[]} error={searchParams.error} />;
}
