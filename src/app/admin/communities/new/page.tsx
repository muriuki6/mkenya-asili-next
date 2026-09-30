import type { Metadata } from "next";
import { createCommunityAction } from "@/lib/admin-actions/communities";
import CommunityForm from "@/components/admin/CommunityForm";
import { requirePermission } from "@/lib/admin/actor";

export const metadata: Metadata = { title: "New community" };

export default async function NewCommunityPage({
  searchParams
}: {
  searchParams: { error?: string };
}) {
  await requirePermission("communities.manage", "/admin/communities");
  return (
    <div>
      <h1 className="text-2xl font-bold">New community</h1>
      <CommunityForm action={createCommunityAction} error={searchParams.error} />
    </div>
  );
}
