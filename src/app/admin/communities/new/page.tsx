import type { Metadata } from "next";
import { createCommunityAction } from "@/lib/admin-actions/communities";
import CommunityForm from "@/components/admin/CommunityForm";

export const metadata: Metadata = { title: "New community" };

export default function NewCommunityPage({ searchParams }: { searchParams: { error?: string } }) {
  return (
    <div>
      <h1 className="text-2xl font-bold">New community</h1>
      <CommunityForm action={createCommunityAction} error={searchParams.error} />
    </div>
  );
}
