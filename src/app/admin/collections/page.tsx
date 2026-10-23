import type { Metadata } from "next";
import { requirePermission } from "@/lib/admin/actor";
import { listAdminTaxonomy } from "@/lib/queries/collections";
import TaxonomyAdminList from "@/components/admin/TaxonomyAdminList";

export const metadata: Metadata = { title: "Admin · Collections" };

export default async function AdminCollectionsPage({ searchParams }: { searchParams: { saved?: string; error?: string } }) {
  await requirePermission("collections.view", "/admin/collections");
  const rows = await listAdminTaxonomy("collection");
  return <TaxonomyAdminList kind="collection" rows={rows} saved={!!searchParams.saved} error={searchParams.error} />;
}
