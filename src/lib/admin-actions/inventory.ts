"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { releaseStock, withdrawStock, setLowStockThreshold, InventoryError } from "@/lib/inventory";

/**
 * The stock adjustment form's server actions.
 *
 * Thin on purpose: the permission check, the transaction and the ledger write
 * all live in `lib/inventory.ts`. This file only turns a submitted form into
 * arguments, and a failure into a message on the page the administrator was
 * already looking at.
 *
 * A failure redirects rather than throwing, so a rejected adjustment leaves the
 * administrator where they were with the reason visible — the stock form sits
 * above a list of real pieces, and throwing would lose the context they were
 * reading.
 */

const base = z.string().min(1, "Missing the design.");

const releaseSchema = z.object({
  designId: base,
  count: z.coerce.number().int().positive("Enter how many pieces to release."),
  reason: z.string().trim().min(3, "Say why, in a few words at least.")
});

const withdrawSchema = z.object({
  designId: base,
  count: z.coerce.number().int().positive("Enter how many pieces to withdraw."),
  reason: z.string().trim().min(3, "Say why, in a few words at least.")
});

const thresholdSchema = z.object({
  designId: base,
  threshold: z.coerce
    .number()
    .int()
    .min(0, "The threshold cannot be negative.")
    .max(999, "That is far more than any edition.")
});

function backTo(designId: string, error: string): never {
  redirect(`/admin/inventory?design=${encodeURIComponent(designId)}&error=${encodeURIComponent(error)}`);
}

export async function releaseStockAction(formData: FormData) {
  const designId = String(formData.get("designId") ?? "");
  const parsed = releaseSchema.safeParse({
    designId,
    count: formData.get("count"),
    reason: formData.get("reason")
  });
  if (!parsed.success) {
    backTo(designId, parsed.error.issues[0]?.message ?? "Check the values and try again.");
  }

  try {
    const result = await releaseStock(
      parsed.data.designId,
      parsed.data.count,
      parsed.data.reason
    );
    revalidateStock();
  } catch (err) {
    backTo(
      designId,
      err instanceof InventoryError ? err.message : "That adjustment could not be applied."
    );
  }
}

export async function withdrawStockAction(formData: FormData) {
  const designId = String(formData.get("designId") ?? "");
  const parsed = withdrawSchema.safeParse({
    designId,
    count: formData.get("count"),
    reason: formData.get("reason")
  });
  if (!parsed.success) {
    backTo(designId, parsed.error.issues[0]?.message ?? "Check the values and try again.");
  }

  try {
    const result = await withdrawStock(
      parsed.data.designId,
      parsed.data.count,
      parsed.data.reason
    );
    revalidateStock();
  } catch (err) {
    backTo(
      designId,
      err instanceof InventoryError ? err.message : "That adjustment could not be applied."
    );
  }
}

export async function setLowStockThresholdAction(formData: FormData) {
  const designId = String(formData.get("designId") ?? "");
  const parsed = thresholdSchema.safeParse({
    designId,
    threshold: formData.get("threshold")
  });
  if (!parsed.success) {
    backTo(designId, parsed.error.issues[0]?.message ?? "Check the threshold.");
  }

  try {
    await setLowStockThreshold(parsed.data.designId, parsed.data.threshold);
  } catch (err) {
    backTo(
      designId,
      err instanceof InventoryError ? err.message : "The threshold could not be saved."
    );
  }

  revalidatePath("/admin/inventory");
  redirect(`/admin/inventory?design=${encodeURIComponent(designId)}&success=Low-stock+threshold+saved.`);
}

/**
 * Stock lives in the piece rows, so anything that reads availability has to be
 * recomputed: the admin screens, the public shop, and the home page's price and
 * newest-piece queries all read through the same derived count.
 */
function revalidateStock() {
  revalidatePath("/admin/inventory");
  revalidatePath("/admin/bracelets");
  revalidatePath("/admin");
  revalidatePath("/shop");
  revalidatePath("/");
}
