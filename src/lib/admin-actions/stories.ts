"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { bracelets, storyContent } from "@/db/schema";
import { assertPermission, auditActor } from "@/lib/admin/actor";
import { recordChange } from "@/lib/admin/audit";
import { cleanStoryInput } from "@/lib/story-content";

/**
 * The NFC story page for one piece. Writing it needs `products.update`, the
 * same permission as editing the piece itself; a blank field means "use the
 * design / artisan / community record", so saving blanks is how you undo an
 * override. Everything is validated here, never trusted from the browser.
 */
export async function saveStoryAction(formData: FormData) {
  const acting = await assertPermission("products.update");
  const id = String(formData.get("id") ?? "");
  const [piece] = await db.select({ id: bracelets.id, code: bracelets.code }).from(bracelets).where(eq(bracelets.id, id)).limit(1);
  if (!piece) redirect("/admin/stories?error=That+piece+no+longer+exists.");

  const raw: Record<string, unknown> = {};
  formData.forEach((v, k) => { if (typeof v === "string") raw[k] = v; });
  const { values, errors } = cleanStoryInput(raw);
  if (errors.length) redirect(`/admin/stories/${id}?error=${encodeURIComponent(errors[0])}`);

  const [before] = await db.select().from(storyContent).where(eq(storyContent.braceletId, id)).limit(1);
  const row = { ...values, updatedAt: new Date(), updatedBy: acting.user.name ?? null } as Partial<typeof storyContent.$inferInsert>;
  const [after] = await db
    .insert(storyContent)
    .values({ braceletId: id, ...row })
    .onConflictDoUpdate({ target: storyContent.braceletId, set: row })
    .returning();

  await recordChange({
    actor: auditActor(acting),
    resource: "story_content",
    resourceId: id,
    action: before ? "update" : "create",
    before: before ?? undefined,
    after
  });
  revalidatePath(`/story/${piece.code}`, "layout");
  redirect(`/admin/stories/${id}?saved=1`);
}

export async function resetStoryAction(formData: FormData) {
  const acting = await assertPermission("products.update");
  const id = String(formData.get("id") ?? "");
  const [piece] = await db.select({ code: bracelets.code }).from(bracelets).where(eq(bracelets.id, id)).limit(1);
  const [before] = await db.select().from(storyContent).where(eq(storyContent.braceletId, id)).limit(1);
  if (piece && before) {
    await db.delete(storyContent).where(eq(storyContent.braceletId, id));
    await recordChange({ actor: auditActor(acting), resource: "story_content", resourceId: id, action: "delete", before });
    revalidatePath(`/story/${piece.code}`, "layout");
  }
  redirect(`/admin/stories/${id}?saved=1`);
}
