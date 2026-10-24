import { assignableNames } from "@/lib/queries/collections";
import type { Metadata } from "next";
import { createBraceletAction } from "@/lib/admin-actions/bracelets";
import { getDesignOptions, getArtisanOptions, getCommunityOptions } from "@/lib/queries/admin";
import BraceletForm from "@/components/admin/BraceletForm";
import { can } from "@/lib/admin/permissions";
import { requirePermission } from "@/lib/admin/actor";

export const metadata: Metadata = { title: "New bracelet" };

export default async function NewBraceletPage({ searchParams }: { searchParams: { error?: string } }) {
  const actor = await requirePermission("products.create", "/admin/bracelets");
  const [designs, artisans, communities] = await Promise.all([
    getDesignOptions(),
    getArtisanOptions(),
    getCommunityOptions()
  ]);
  return (
    <div>
      <h1 className="text-2xl font-bold">New bracelet</h1>
      <BraceletForm showCost={can(actor.roles, "finance.view")} collections={await assignableNames("collection")} action={createBraceletAction} designs={designs} artisans={artisans} communities={communities} error={searchParams.error} />
    </div>
  );
}
