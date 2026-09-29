import type { Metadata } from "next";
import { createDesignAction } from "@/lib/admin-actions/designs";
import { getCommunityOptions, getArtisanOptions } from "@/lib/queries/admin";
import DesignForm from "@/components/admin/DesignForm";

export const metadata: Metadata = { title: "New design" };

export default async function NewDesignPage({ searchParams }: { searchParams: { error?: string } }) {
  const [communities, artisans] = await Promise.all([getCommunityOptions(), getArtisanOptions()]);
  return (
    <div>
      <h1 className="text-2xl font-bold">New design</h1>
      <DesignForm action={createDesignAction} communities={communities} artisans={artisans} error={searchParams.error} />
    </div>
  );
}
