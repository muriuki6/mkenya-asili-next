import type { Metadata } from "next";
import { requirePermission } from "@/lib/admin/actor";
import { listAdminTaxonomy } from "@/lib/queries/collections";
import TaxonomyAdminList from "@/components/admin/TaxonomyAdminList";

export const metadata: Metadata = { title: "Admin · Categories" };

export default async function AdminCategoriesPage({ searchParams }: { searchParams: { saved?: string; error?: string } }) {
  await requirePermission("categories.view", "/admin/categories");
  const rows = await listAdminTaxonomy("category");
  return <TaxonomyAdminList kind="category" rows={rows} saved={!!searchParams.saved} error={searchParams.error} />;
}
