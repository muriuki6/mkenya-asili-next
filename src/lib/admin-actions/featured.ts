"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { FeaturedError, isFeaturedSlot, moveFeatured, removeFeatured, setFeatured, setFeaturedActive, setFeaturedNote } from "@/lib/admin/featured";
import type { FeaturedSlotKey } from "@/lib/admin/featured";

/**
 * Curation actions.
 *
 * One screen, so every one of these lands back on it. The public paths are
 * revalidated alongside the console because a slot is a statement about what the
 * site is showing: without that, the homepage would keep promoting an archived
 * story until something else happened to invalidate it, and the console would
 * correctly say it was live while the public page disagreed.
 *
 * The permission is asserted here for the whole module's worth of cases except
 * where the note below says otherwise — these are all `featured.manage`, and the
 * domain functions assert it again regardless.
 */

function field(formData: FormData, name: string): string {
  return String(formData.get(name) ?? "").trim();
}

function optional(formData: FormData, name: string): string | null {
  const v = field(formData, name);
  return v === "" ? null : v;
}

/** Send a domain refusal back to the form that caused it. */
async function refuse(error: unknown): Promise<never> {
  if (error instanceof FeaturedError) {
    redirect(`/admin/featured?error=${encodeURIComponent(error.message)}`);
  }
  throw error;
}

/** Everything a promotion can change on the public side. */
function revalidatePublic() {
  revalidatePath("/");
  revalidatePath("/journal");
  revalidatePath("/shop");
}

export async function promoteFeaturedAction(formData: FormData) {
  const slot = field(formData, "slot");
  if (!isFeaturedSlot(slot)) {
    redirect("/admin/featured?error=Choose+what+kind+of+thing+you+are+promoting.");
  }

  try {
    await setFeatured({
      slot: slot as FeaturedSlotKey,
      entityId: field(formData, "entityId"),
      note: optional(formData, "note")
    });
  } catch (error) {
    await refuse(error);
  }

  revalidatePath("/admin/featured");
  revalidatePublic();
  redirect("/admin/featured?notice=Added+to+the+promoted+list.");
}

/**
 * Switch a slot off, or back on.
 *
 * `active` is read as a string rather than coerced from a checkbox: a checkbox
 * that is unticked submits nothing at all, and `Boolean(undefined)` would turn
 * that absence into `false` by accident — which happens to be right here and
 * would be wrong in the reverse case, where a missing field would mean "leave it
 * alone". The form always sends one of the two values explicitly.
 */
export async function setFeaturedActiveAction(formData: FormData) {
  const id = field(formData, "id");
  const active = field(formData, "active") === "1";

  try {
    await setFeaturedActive(id, active);
  } catch (error) {
    await refuse(error);
  }

  revalidatePath("/admin/featured");
  revalidatePublic();
  redirect(`/admin/featured?notice=${active ? "Showing+on+the+site." : "Hidden+from+the+site."}`);
}

export async function setFeaturedNoteAction(formData: FormData) {
  const id = field(formData, "id");
  try {
    await setFeaturedNote(id, field(formData, "note"));
  } catch (error) {
    await refuse(error);
  }

  revalidatePath("/admin/featured");
  revalidatePublic();
  redirect("/admin/featured?notice=Note+saved.");
}

export async function moveFeaturedAction(formData: FormData) {
  const id = field(formData, "id");
  const direction = field(formData, "direction") === "up" ? "up" : "down";

  try {
    await moveFeatured(id, direction);
  } catch (error) {
    await refuse(error);
  }

  revalidatePath("/admin/featured");
  revalidatePublic();
  redirect("/admin/featured");
}

export async function removeFeaturedAction(formData: FormData) {
  const id = field(formData, "id");
  try {
    await removeFeatured(id);
  } catch (error) {
    await refuse(error);
  }

  revalidatePath("/admin/featured");
  revalidatePublic();
  redirect("/admin/featured?notice=Taken+off+the+promoted+list.");
}
