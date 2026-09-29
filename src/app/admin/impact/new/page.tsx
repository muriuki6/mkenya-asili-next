import type { Metadata } from "next";
import Link from "next/link";
import { getCommunityOptions } from "@/lib/queries/admin";
import { createImpactInitiativeAction } from "@/lib/admin-actions/impact";
import ImpactInitiativeForm from "@/components/admin/ImpactInitiativeForm";

export const metadata: Metadata = { title: "New impact initiative" };

export default async function NewImpactInitiativePage({
  searchParams
}: {
  searchParams: { error?: string };
}) {
  const communities = await getCommunityOptions();

  return (
    <div>
      <p className="font-mono text-label uppercase tracking-wider text-stone">
        <Link href="/admin/impact" className="transition-colors hover:text-ink">
          Impact initiatives
        </Link>
      </p>
      <h1 className="mt-3 text-title-sm text-ink">New initiative</h1>
      <ImpactInitiativeForm
        action={createImpactInitiativeAction}
        communities={communities}
        error={searchParams.error}
      />
    </div>
  );
}
