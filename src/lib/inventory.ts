import "server-only";

import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { bracelets, designs, inventoryMovements } from "@/db/schema";
import { assertPermission } from "@/lib/admin/actor";
import { recordAudit } from "@/lib/admin/audit";

/**
 * Changing a design's stock.
 *
 * Because stock is *derived* — the count of `IN_STOCK` piece rows — there is
 * deliberately no `UPDATE designs SET stock = n` anywhere in this file. A counter
 * is the shape this feature is usually built in, and it is the wrong one here:
 * it would be a second source of truth that silently disagrees with the pieces
 * it claims to count, and there is no way for a reader to tell which one is
 * lying.
 *
 * So every operation moves actual piece rows, and records why. That means the
 * count and the pieces are the same thing by construction, and the ledger is a
 * true history rather than a log of intentions.
 */

export class InventoryError extends Error {}

async function requireInventoryAdmin() {
  return assertPermission("inventory.manage");
}

async function currentQty(tx: Pick<typeof db, "select">, designId: string) {
  const [row] = await tx
    .select({ n: sql<number>`count(*)` })
    .from(bracelets)
    .where(and(eq(bracelets.designId, designId), eq(bracelets.status, "IN_STOCK")));
  return Number(row?.n ?? 0);
}

/**
 * Add stock by releasing pieces that are currently not sellable.
 *
 * A design's stock changes when a piece that already exists becomes sellable
 * again — it was reserved, mis-recorded as sold, or re-opened after a return.
 * This marks the lowest-numbered available-to-release pieces back to `IN_STOCK`.
 *
 * Adding stock cannot mean manufacturing pieces: the pieces are made by hand and
 * have to exist as coded, tagged rows first, which happens in the Pieces
 * screen. Inventing rows here would produce pieces with no code, no artisan and
 * no tag, which is precisely the fiction this platform is not built on.
 */
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** The IN_STOCK count, read inside a transaction. */
async function qtyIn(tx: Tx, designId: string): Promise<number> {
  const [row] = await tx
    .select({ n: sql<number>`count(*)` })
    .from(bracelets)
    .where(and(eq(bracelets.designId, designId), eq(bracelets.status, "IN_STOCK")));
  return Number(row?.n ?? 0);
}

/*
 * Both operations below run their writes in one transaction. The permission
 * check happens first and the audit entry is written after commit.
 */
export async function releaseStock(designId: string, count: number, reason: string) {
  if (!Number.isInteger(count) || count <= 0) {
    throw new InventoryError("Choose how many pieces to release.");
  }
  const actor = await requireInventoryAdmin();

  const result = await db.transaction(async (tx) => {
    const [design] = await tx.select({ id: designs.id, name: designs.name }).from(designs).where(eq(designs.id, designId)).limit(1);
    if (!design) throw new InventoryError("That design no longer exists.");

    const previousQty = await qtyIn(tx, designId);

    // Releasable = exists, but not currently sellable. Deliberately excludes
    // ACTIVATED pieces: once a piece has a passport opened against it, taking it
    // back off sale would invalidate a record that has already been read.
    const releasable = await tx
      .select({ id: bracelets.id, code: bracelets.code, status: bracelets.status })
      .from(bracelets)
      .where(and(eq(bracelets.designId, designId), eq(bracelets.status, "SOLD")))
      .orderBy(bracelets.editionNumber)
      .limit(count);

    if (releasable.length < count) {
      throw new InventoryError(
        `Only ${releasable.length} sold piece${releasable.length === 1 ? "" : "s"} of this design can be returned to stock. Activated pieces stay with their owners.`
      );
    }

    for (const piece of releasable) {
      await tx.update(bracelets).set({ status: "IN_STOCK", ownerId: null }).where(eq(bracelets.id, piece.id));
    }

    const newQty = previousQty + releasable.length;
    await tx.insert(inventoryMovements)
      .values({
        designId,
        change: releasable.length,
        previousQty,
        newQty,
        source: "ADJUSTMENT",
        reason,
        adminId: actor.user.id,
        adminName: actor.user.name
      });

    return { newQty, previousQty, codes: releasable.map((p) => p.code) };
  });

  await recordAudit({
    actorId: actor.user.id,
    actorName: actor.user.name,
    action: "inventory.release",
    resource: "design",
    resourceId: designId,
    oldValue: { inStock: result.previousQty },
    newValue: { inStock: result.newQty, codes: result.codes, reason }
  });

  return result;
}

/**
 * Withdraw pieces from sale.
 *
 * The pieces stay in the catalogue — they are real objects with real codes, and
 * deleting them would orphan their journey, their story unlocks and, if they
 * were ever sold, their order history. They are marked `SOLD` so they leave the
 * public shop, which is what "remove from stock" has to mean here.
 */
export async function withdrawStock(designId: string, count: number, reason: string) {
  if (!Number.isInteger(count) || count <= 0) {
    throw new InventoryError("Choose how many pieces to withdraw.");
  }
  const actor = await requireInventoryAdmin();

  const result = await db.transaction(async (tx) => {
    const [design] = await tx.select({ id: designs.id }).from(designs).where(eq(designs.id, designId)).limit(1);
    if (!design) throw new InventoryError("That design no longer exists.");

    const previousQty = await qtyIn(tx, designId);
    if (previousQty < count) {
      throw new InventoryError(`Only ${previousQty} piece${previousQty === 1 ? "" : "s"} of this design are in stock.`);
    }

    // Oldest first, so withdrawing N pieces is stable and explainable.
    const taken = await tx
      .select({ id: bracelets.id, code: bracelets.code, editionNumber: bracelets.editionNumber })
      .from(bracelets)
      .where(and(eq(bracelets.designId, designId), eq(bracelets.status, "IN_STOCK")))
      .orderBy(bracelets.editionNumber)
      .limit(count);

    for (const piece of taken) {
      await tx
        .update(bracelets)
        .set({ status: "SOLD" })
        .where(and(eq(bracelets.id, piece.id), eq(bracelets.status, "IN_STOCK")));
    }

    const newQty = previousQty - taken.length;
    await tx.insert(inventoryMovements)
      .values({
        designId,
        change: -taken.length,
        previousQty,
        newQty,
        source: "ADJUSTMENT",
        reason,
        adminId: actor.user.id,
        adminName: actor.user.name
      });

    return { newQty, previousQty, codes: taken.map((p) => p.code) };
  });

  await recordAudit({
    actorId: actor.user.id,
    actorName: actor.user.name,
    action: "inventory.withdraw",
    resource: "design",
    resourceId: designId,
    oldValue: { inStock: result.previousQty },
    newValue: { inStock: result.newQty, codes: result.codes, reason }
  });

  return result;
}

/**
 * Set the level at which this design is flagged as low.
 *
 * Only the threshold is stored — the count is always derived — so this is the
 * one inventory value an administrator can set directly.
 */
export async function setLowStockThreshold(designId: string, threshold: number) {
  if (!Number.isInteger(threshold) || threshold < 0 || threshold > 999) {
    throw new InventoryError("The low-stock threshold must be a whole number between 0 and 999.");
  }

  const actor = await requireInventoryAdmin();
  const [design] = await db
    .select({ id: designs.id, name: designs.name, lowStockThreshold: designs.lowStockThreshold })
    .from(designs)
    .where(eq(designs.id, designId))
    .limit(1);
  if (!design) throw new InventoryError("That design no longer exists.");

  await db
    .update(designs)
    .set({ lowStockThreshold: threshold })
    .where(eq(designs.id, designId));

  await recordAudit({
    actorId: actor.user.id,
    actorName: actor.user.name,
    action: "inventory.threshold",
    resource: "design",
    resourceId: designId,
    oldValue: { lowStockThreshold: design.lowStockThreshold },
    newValue: { lowStockThreshold: threshold }
  });

  return threshold;
}

/**
 * Record a piece being consumed by a sale.
 *
 * Called from `order-actions.ts` inside the checkout transaction, so stock and
 * the order can never disagree: either both land or neither does. `tx` is the
 * caller's transaction — passing it in is what makes that guarantee possible.
 */
export async function recordSaleMovement(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  args: {
    designId: string;
    designName: string;
    pieces: number;
    customerName: string;
  }
) {
  const previousQty = await currentQty(tx as never, args.designId);

  await tx.insert(inventoryMovements).values({
    designId: args.designId,
    change: -args.pieces,
    previousQty,
    newQty: previousQty - args.pieces,
    source: "SALE",
    reason: `Sold to ${args.customerName}`,
    adminId: null,
    adminName: "Checkout"
  });
}
