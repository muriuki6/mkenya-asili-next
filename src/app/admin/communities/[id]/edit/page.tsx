import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCommunity } from "@/lib/queries/admin";
import { updateCommunityAction } from "@/lib/admin-actions/communities";
import CommunityForm from "@/components/admin/CommunityForm";
import { requirePermission } from "@/lib/admin/actor";

export const metadata: Metadata = { title: "Edit community" };

export default async function EditCommunityPage({
  params,
  searchParams
}: {
  params: { id: string };
  searchParams: { error?: string };
}) {
  await requirePermission("communities.manage", "/admin/communities");
  const community = await getCommunity(params.id);
  if (!community) notFound();

  return (
    <div>
      <h1 className="text-2xl font-bold">Edit {community.name}</h1>
      <CommunityForm action={updateCommunityAction} community={community} error={searchParams.error} />
    </div>
  );
}
