import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getMember } from "@/lib/admin/members";
import { updateMemberAction } from "@/lib/admin-actions/members";
import { getCommunityOptions } from "@/lib/queries/admin";
import MemberForm from "@/components/admin/MemberForm";
import { requirePermission } from "@/lib/admin/actor";

export const metadata: Metadata = { title: "Edit member" };

/**
 * Editing a member.
 *
 * The form carries the community as a hidden field rather than a picker, because
 * a member belongs to one community and moving them is refused rather than
 * performed. The form says so where the picker would have been, so the constraint
 * is visible rather than discovered by submitting a form that comes back
 * unchanged.
 */
export default async function EditMemberPage({
  params,
  searchParams
}: {
  params: { id: string };
  searchParams: { error?: string };
}) {
  await requirePermission("members.manage", `/admin/members/${params.id}`);
  const [member, communities] = await Promise.all([getMember(params.id), getCommunityOptions()]);

  if (!member) notFound();

  return (
    <div>
      <p className="font-mono text-label uppercase tracking-wider text-stone">
        <Link href={`/admin/members/${member.id}`} className="transition-colors hover:text-ink">
          {member.name}
        </Link>
      </p>
      <h1 className="mt-3 font-display text-[1.6rem] leading-tight text-ink">Edit member</h1>

      <MemberForm
        action={updateMemberAction}
        communities={communities}
        member={{
          id: member.id,
          name: member.name,
          email: member.email,
          role: member.role,
          bio: member.bio,
          communityId: member.communityId,
          communityName: member.communityName
        }}
        error={searchParams.error}
        notice="Consent is not changed here. It is recorded on the member's own page, as a separate decision."
      />
    </div>
  );
}
