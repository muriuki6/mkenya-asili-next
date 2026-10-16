import type { Metadata } from "next";
import Link from "next/link";
import { createMemberAction } from "@/lib/admin-actions/members";
import { getCommunityOptions } from "@/lib/queries/admin";
import MemberForm from "@/components/admin/MemberForm";
import { requirePermission } from "@/lib/admin/actor";

export const metadata: Metadata = { title: "Add member" };

/**
 * Adding a person to a community.
 *
 * The community is preselected from `?community=` when the administrator arrived
 * from one community's list, because "add a member" is almost always done with a
 * particular community in mind — arriving at the field with the right one already
 * chosen is the difference between three fields and a hunt.
 */
export default async function NewMemberPage({
  searchParams
}: {
  searchParams: { community?: string; error?: string };
}) {
  await requirePermission("members.manage", "/admin/members");
  const communities = await getCommunityOptions();

  return (
    <div>
      <p className="font-mono text-label uppercase tracking-wider text-stone">
        <Link href="/admin/members" className="transition-colors hover:text-ink">
          Members
        </Link>
      </p>
      <h1 className="mt-3 font-display text-[1.6rem] leading-tight text-ink">Add member</h1>
      <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
        A member is somebody a community works with, whether or not they have an
        account here. Recording them is not the same as publishing their name.
      </p>

      <MemberForm
        action={createMemberAction}
        communities={communities}
        member={searchParams.community ? { communityId: searchParams.community } : undefined}
        error={searchParams.error}
      />
    </div>
  );
}
