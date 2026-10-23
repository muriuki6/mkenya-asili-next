import { assignableNames } from "@/lib/queries/collections";
import type { Metadata } from "next";
import { createDesignAction } from "@/lib/admin-actions/designs";
import { getCommunityOptions, getArtisanOptions } from "@/lib/queries/admin";
import DesignForm from "@/components/admin/DesignForm";
import { requirePermission } from "@/lib/admin/actor";

export const metadata: Metadata = { title: "New design" };

export default async function NewDesignPage({ searchParams }: { searchParams: { error?: string } }) {
  await requirePermission("products.create", "/admin/designs");
  const [communities, artisans] = await Promise.all([getCommunityOptions(), getArtisanOptions()]);
  return (
    <div>
      <h1 className="text-2xl font-bold">New design</h1>
      <DesignForm categories={await assignableNames("category")} action={createDesignAction} communities={communities} artisans={artisans} error={searchParams.error} />
    </div>
  );
}
