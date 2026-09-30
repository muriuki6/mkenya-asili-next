import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getImpactInitiative, getCommunityOptions } from "@/lib/queries/admin";
import { updateImpactInitiativeAction } from "@/lib/admin-actions/impact";
import ImpactInitiativeForm from "@/components/admin/ImpactInitiativeForm";
import { requirePermission } from "@/lib/admin/actor";

export const metadata: Metadata = { title: "Edit impact initiative" };

export default async function EditImpactInitiativePage({
  params,
  searchParams
}: {
  params: { id: string };
  searchParams: { error?: string };
}) {
  await requirePermission("impact.manage", "/admin/impact");
  const [initiative, communities] = await Promise.all([
    getImpactInitiative(params.id),
    getCommunityOptions()
  ]);
  if (!initiative) notFound();

  return (
    <div>
      <p className="font-mono text-label uppercase tracking-wider text-stone">
        <Link href="/admin/impact" className="transition-colors hover:text-ink">
          Impact initiatives
        </Link>
      </p>
      <h1 className="mt-3 text-title-sm text-ink">Edit initiative</h1>
      <ImpactInitiativeForm
        action={updateImpactInitiativeAction}
        communities={communities}
        initiative={{
          id: initiative.id,
          title: initiative.title,
          description: initiative.description,
          partner: initiative.partner,
          status: initiative.status,
          targetDate: initiative.targetDate,
          amountUSD: initiative.amountUSD,
          communityId: initiative.communityId
        }}
        error={searchParams.error}
      />
    </div>
  );
}
