"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  MemberError,
  createMember,
  isMemberRole,
  removeMember,
  setMemberConsent,
  setMemberRole,
  updateMember
} from "@/lib/admin/members";
import type { MemberRole } from "@/lib/admin/members";

/**
 * Member actions.
 *
 * The form here carries a `communityId` for every write, including edits, so a
 * refusal has somewhere to go back to: without it the error redirect would drop
 * somebody editing a member in Kajiado onto the flat list with no way back to
 * the record they were working on.
 *
 * Consent is not one of these actions being trusted with a checkbox — it arrives
 * as an explicit `on`/`off` string from `setMemberConsentAction`, which is the
 * only way that column moves in either direction.
 */

function field(formData: FormData, name: string): string {
  return String(formData.get(name) ?? "").trim();
}

/** Send a domain refusal back to the form that caused it. */
async function refuse(backTo: string, error: unknown): Promise<never> {
  if (error instanceof MemberError) {
    redirect(`${backTo}${backTo.includes("?") ? "&" : "?"}error=${encodeURIComponent(error.message)}`);
  }
  throw error;
}

export async function createMemberAction(formData: FormData) {
  const communityId = field(formData, "communityId");
  const role = field(formData, "role");
  if (!isMemberRole(role)) {
    redirect(`/admin/members/new?community=${encodeURIComponent(communityId)}&error=Choose+a+role.`);
  }

  try {
    await createMember({
      communityId,
      name: field(formData, "name"),
      email: field(formData, "email"),
      role: role as MemberRole,
      bio: field(formData, "bio")
    });
  } catch (error) {
    await refuse(`/admin/members/new?community=${encodeURIComponent(communityId)}`, error);
  }

  revalidatePath("/admin/members");
  revalidatePublic();
  redirect(
    `/admin/members?community=${encodeURIComponent(communityId)}&notice=${encodeURIComponent(
      "Member added. Their consent to be named publicly is not recorded yet."
    )}`
  );
}

export async function updateMemberAction(formData: FormData) {
  const id = field(formData, "id");
  const communityId = field(formData, "communityId");
  const role = field(formData, "role");
  if (!isMemberRole(role)) {
    redirect(`/admin/members/${id}/edit?error=Choose+a+role.`);
  }

  try {
    await updateMember(id, {
      communityId,
      name: field(formData, "name"),
      email: field(formData, "email"),
      role: role as MemberRole,
      bio: field(formData, "bio")
    });
  } catch (error) {
    await refuse(`/admin/members/${id}/edit`, error);
  }

  revalidatePath("/admin/members");
  revalidatePublic();
  redirect(`/admin/members?community=${encodeURIComponent(communityId)}&notice=Changes+saved.`);
}

/**
 * Record or withdraw consent.
 *
 * Sent as `on`/`off` rather than a checkbox, because the two are opposite acts
 * and the button that caused one should say which happened. Withdrawing is not
 * the absence of a tick — it is a decision, and it is recorded as one.
 */
export async function setMemberConsentAction(formData: FormData) {
  const id = field(formData, "id");
  const given = field(formData, "consent") === "on";

  try {
    await setMemberConsent(id, given);
  } catch (error) {
    await refuse(`/admin/members?tab=consent&focus=${encodeURIComponent(id)}`, error);
  }

  revalidatePath("/admin/members");
  revalidatePublic();
  redirect(
    `/admin/members?notice=${encodeURIComponent(
      given
        ? "Consent recorded. This person can now be named on the community page."
        : "Consent withdrawn. This person is no longer published anywhere."
    )}`
  );
}

export async function setMemberRoleAction(formData: FormData) {
  const id = field(formData, "id");
  const role = field(formData, "role");

  if (!isMemberRole(role)) {
    redirect(`/admin/members/${id}/edit?error=Unknown+role.`);
  }

  try {
    await setMemberRole(id, role as MemberRole);
  } catch (error) {
    await refuse(`/admin/members/${id}/edit`, error);
  }

  revalidatePath("/admin/members");
  redirect(`/admin/members/${id}?notice=Role+updated.`);
}

/**
 * Delete the record.
 *
 * The confirmation wording is the last chance to say what is about to happen, so
 * it names the person and says the details are removed — a generic "are you
 * sure?" on a screen that deletes somebody's details is how that happens by
 * accident.
 */
export async function removeMemberAction(formData: FormData) {
  const id = field(formData, "id");
  const name = field(formData, "name");

  try {
    await removeMember(id);
  } catch (error) {
    await refuse("/admin/members", error);
  }

  revalidatePath("/admin/members");
  revalidatePublic();
  redirect(`/admin/members?notice=${encodeURIComponent(`${name || "That member"} removed from the record.`)}`);
}

/**
 * The public pages that publish a community's members.
 *
 * Consent is the only thing standing between a member's name and the site, so
 * every write that can change it has to invalidate the pages that read it. This
 * includes the community page and the community list — the list does not show
 * members today, but it counts them, and a count that survives a removal is a
 * wrong number in the console too.
 */
function revalidatePublic() {
  revalidatePath("/communities");
  revalidatePath("/admin/communities");
}
