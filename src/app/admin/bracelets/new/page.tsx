import { assignableNames } from "@/lib/queries/collections";
import type { Metadata } from "next";
import { createBraceletAction } from "@/lib/admin-actions/bracelets";
import { getPassportEditorOptions } from "@/lib/queries/admin";
import PassportEditor from "@/components/admin/PassportEditor";
import { can } from "@/lib/admin/permissions";
import { requirePermission } from "@/lib/admin/actor";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = { title: "New passport" };

export default async function NewBraceletPage({ searchParams }: { searchParams: { error?: string } }) {
  const actor = await requirePermission("products.create", "/admin/bracelets");
  const [options, collections] = await Promise.all([getPassportEditorOptions(), assignableNames("collection")]);
  return (
    <div className="mx-auto max-w-[1440px]">
      <h1 className="text-2xl font-bold">New passport</h1>
      <p className="mt-1 max-w-prose text-sm text-stone">Creating a piece writes its passport record. Fill in the form on the left and watch the passport and certificate take shape on the right.</p>
      <PassportEditor
        action={createBraceletAction}
        designs={options.designs}
        artisans={options.artisans}
        communities={options.communities}
        collections={collections}
        siteHost={SITE_URL.replace(/^https?:\/\//, "")}
        showCost={can(actor.roles, "finance.view")}
        error={searchParams.error}
      />
    </div>
  );
}
