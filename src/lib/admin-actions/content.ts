"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { assertPermission } from "@/lib/admin/actor";
import {
  ContentError,
  addContentMedia,
  createContent,
  deleteContent,
  isContentKind,
  isContentStatus,
  removeContentMedia,
  setContentCover,
  setContentStatus,
  updateContent
} from "@/lib/admin/content";
import type { ContentKind } from "@/db/schema";

/**
 * Content actions.
 *
 * Form to arguments and a refusal to a message. Every one asserts its own
 * permission first, and the domain function asserts it again — see the note at
 * the top of `user-actions` for why the check appears twice.
 *
 * `parse` returns a discriminated result rather than throwing on a bad field,
 * so a form that arrives with a kind the platform does not recognise is
 * refused rather than coerced into something nearby. Defaulting a tampered
 * value here would mean quietly writing the wrong kind of content.
 */

function field(formData: FormData, name: string): string {
  return String(formData.get(name) ?? "").trim();
}

function optional(formData: FormData, name: string): string | null {
  const v = field(formData, name);
  return v === "" ? null : v;
}

/** Send a domain refusal back to the form that caused it. */
async function refuse(path: string, error: unknown): Promise<never> {
  if (error instanceof ContentError) {
    redirect(`${path}?error=${encodeURIComponent(error.message)}`);
  }
  throw error;
}

export async function createContentAction(formData: FormData) {
  const actor = await assertPermission("content.create");
  void actor;

  const kind = field(formData, "kind");
  if (!isContentKind(kind)) {
    redirect("/admin/content/new?error=Choose+what+kind+of+entry+this+is.");
  }

  try {
    const created = await createContent({
      slug: field(formData, "slug") || undefined,
      kind,
      title: field(formData, "title"),
      summary: field(formData, "summary"),
      body: field(formData, "body"),
      author: field(formData, "author"),
      communityId: optional(formData, "communityId"),
      artisanId: optional(formData, "artisanId"),
      seoTitle: optional(formData, "seoTitle"),
      seoDescription: optional(formData, "seoDescription"),
      seoCanonical: optional(formData, "seoCanonical")
    });
    revalidatePath("/admin/content");
    redirect(`/admin/content/${created.id}?notice=Saved+as+a+draft.`);
  } catch (error) {
    await refuse("/admin/content/new", error);
  }
}

export async function updateContentAction(formData: FormData) {
  const actor = await assertPermission("content.update");
  void actor;

  const id = field(formData, "id");
  const kind = field(formData, "kind");
  if (!isContentKind(kind)) {
    redirect(`/admin/content/${id}/edit?error=Choose+what+kind+of+entry+this+is.`);
  }

  try {
    await updateContent(id, {
      slug: field(formData, "slug") || undefined,
      kind: kind as ContentKind,
      title: field(formData, "title"),
      summary: field(formData, "summary"),
      body: field(formData, "body"),
      author: field(formData, "author"),
      communityId: optional(formData, "communityId"),
      artisanId: optional(formData, "artisanId"),
      seoTitle: optional(formData, "seoTitle"),
      seoDescription: optional(formData, "seoDescription"),
      seoCanonical: optional(formData, "seoCanonical")
    });
    revalidatePath("/admin/content");
    revalidatePath(`/admin/content/${id}`);
    redirect(`/admin/content/${id}?notice=Changes+saved.`);
  } catch (error) {
    await refuse(`/admin/content/${id}/edit`, error);
  }
}

export async function setContentStatusAction(formData: FormData) {
  // The permission is chosen by the transition, in the domain layer. Asserting
  // here first would mean picking one permission for all five transitions and
  // getting the published case wrong.
  const id = field(formData, "id");
  const status = field(formData, "status");

  if (!isContentStatus(status)) {
    redirect(`/admin/content/${id}?error=Unknown+status.`);
  }

  const whenRaw = field(formData, "scheduledFor");
  const scheduledFor = whenRaw ? new Date(whenRaw) : null;

  try {
    await setContentStatus(id, status, scheduledFor);
  } catch (error) {
    await refuse(`/admin/content/${id}`, error);
  }

  revalidatePath("/admin/content");
  revalidatePath(`/admin/content/${id}`);
  // The public listing reads only what is live, so it has to be revalidated too
  // or the entry appears in the console a moment before it appears to the public.
  revalidatePath("/journal");
  redirect(`/admin/content/${id}?notice=${encodeURIComponent(`Status set to ${status.toLowerCase().replace(/_/g, " ")}.`)}`);
}

export async function deleteContentAction(formData: FormData) {
  const actor = await assertPermission("content.delete");
  void actor;

  const id = field(formData, "id");
  try {
    await deleteContent(id);
  } catch (error) {
    await refuse(`/admin/content/${id}`, error);
  }
  revalidatePath("/admin/content");
  redirect("/admin/content?notice=Draft+deleted.");
}

// ---------------------------------------------------------------------------
// Media
//
// Each one lands back on the entry's own screen, because a media write is
// always made from there and the screen is where the result is visible. The
// permission is not asserted here: `mediaPermission` picks between
// `content.update` and `content.publish` depending on whether the entry is
// already live and whether the cover is being changed, and that is a decision
// about the record rather than about the form. Asserting a single permission
// above the call would pick the wrong one for one of the two cases.
// ---------------------------------------------------------------------------

export async function setContentCoverAction(formData: FormData) {
  const id = field(formData, "id");
  try {
    await setContentCover(id, {
      url: field(formData, "url"),
      alt: field(formData, "alt"),
      caption: optional(formData, "caption")
    });
  } catch (error) {
    await refuse(`/admin/content/${id}`, error);
  }
  revalidatePath("/admin/content");
  revalidatePath(`/admin/content/${id}`);
  redirect(`/admin/content/${id}?notice=Cover+image+set.`);
}

export async function addContentMediaAction(formData: FormData) {
  const id = field(formData, "id");
  try {
    await addContentMedia(id, {
      url: field(formData, "url"),
      alt: field(formData, "alt"),
      caption: optional(formData, "caption")
    });
  } catch (error) {
    await refuse(`/admin/content/${id}`, error);
  }
  revalidatePath(`/admin/content/${id}`);
  redirect(`/admin/content/${id}?notice=Image+added.`);
}

export async function removeContentMediaAction(formData: FormData) {
  const id = field(formData, "id");
  const mediaId = field(formData, "mediaId");
  try {
    await removeContentMedia(id, mediaId);
  } catch (error) {
    await refuse(`/admin/content/${id}`, error);
  }
  revalidatePath("/admin/content");
  revalidatePath(`/admin/content/${id}`);
  redirect(`/admin/content/${id}?notice=Image+removed.`);
}
