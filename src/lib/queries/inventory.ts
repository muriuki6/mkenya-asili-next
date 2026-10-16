import "server-only";

import { and, count, desc, eq, sql, type SQL } from "drizzle-orm";
import { db } from "@/db/client";
import { bracelets, designs, artisanProfiles, communities, inventoryMovements } from "@/db/schema";

/**
 * Stock, for a catalogue of one-off pieces.
 *
 * There is no `quantity` column on `designs` or `bracelets`, and adding one
 * would be a lie the database could not keep. Every bracelet in this catalogue
 * is a physical object made once, coded once (`MB004`) and carrying its own NFC
 * tag; the cart holds a set of bracelet ids and quantity is structurally 1. A
 * counter that had to be incremented on sale would be a second source of truth
 * that drifts out of step with the piece rows it claims to describe.
 *
 * So the count is *derived*, every time, from the piece rows themselves: how
 * many of this design's bracelets are still `IN_STOCK`. Selling is already
 * atomic in `order-actions.ts` — it flips a piece to `SOLD` inside the same
 * transaction that writes the order — so the derived count is correct the
 * instant the transaction commits, with nothing to reconcile afterwards.
 *
 * What *is* stored is the movement ledger, because the reason a count changed is
 * a fact about the past that cannot be recomputed from the present.
 */

export type StockState = "OUT_OF_STOCK" | "LOW" | "IN_STOCK";

/** The in-stock piece count for one design, as SQL, so it can be inlined. */
const inStockCount = sql<number>`(
  select count(*) from ${bracelets}
  where ${bracelets.designId} = ${designs.id}
    and ${bracelets.status} = 'IN_STOCK'
)`;

export type DesignStock = {
  designId: string;
  name: string;
  slug: string;
  colors: string;
  status: StockState;
  /** Unsold pieces of this design. */
  inStock: number;
  lowStockThreshold: number;
  totalPieces: number;
  soldPieces: number;
  activatedPieces: number;
  artisanName: string;
  communityName: string;
  /** Smallest unsold code, so a restock can be sized against the real series. */
  editionNumber: number;
};

/** In-stock pieces, sold pieces and activated pieces, per design, in one query. */
const stockSelect = {
  designId: designs.id,
  name: designs.name,
  slug: designs.slug,
  colors: designs.colors,
  lowStockThreshold: designs.lowStockThreshold,
  inStock: inStockCount,
  totalPieces: sql<number>`(select count(*) from ${bracelets} where ${bracelets.designId} = ${designs.id})`,
  soldPieces: sql<number>`(
    select count(*) from ${bracelets}
    where ${bracelets.designId} = ${designs.id} and ${bracelets.status} = 'SOLD'
  )`,
  activatedPieces: sql<number>`(
    select count(*) from ${bracelets}
    where ${bracelets.designId} = ${designs.id} and ${bracelets.status} = 'ACTIVATED'
  )`,
  // A correlated subquery, like the counts above it. A bare
  // `max(bracelets.edition_number)` here is not a reference into some outer
  // FROM — `bracelets` is not in this query's FROM clause at all, so SQLite
  // rejects the whole statement rather than the expression.
  editionNumber: sql<number>`coalesce((
    select max(${bracelets.editionNumber}) from ${bracelets}
    where ${bracelets.designId} = ${designs.id}
  ), 0)`
};

function toState(inStock: number, threshold: number): StockState {
  if (inStock <= 0) return "OUT_OF_STOCK";
  if (inStock <= threshold) return "LOW";
  return "IN_STOCK";
}

function rowsToStock(rows: Record<string, unknown>[]): DesignStock[] {
  return rows.map((r) => {
    const inStock = Number(r.inStock);
    const threshold = Number(r.lowStockThreshold);
    return {
      designId: String(r.designId),
      name: String(r.name),
      slug: String(r.slug),
      colors: String(r.colors),
      inStock,
      lowStockThreshold: threshold,
      totalPieces: Number(r.totalPieces),
      soldPieces: Number(r.soldPieces),
      activatedPieces: Number(r.activatedPieces),
      editionNumber: Number(r.editionNumber),
      artisanName: String(r.artisanName ?? ""),
      communityName: String(r.communityName ?? ""),
      status: toState(inStock, threshold)
    };
  });
}

export type StockFilter = "all" | StockState;

export async function listDesignStock(
  filter: StockFilter = "all",
  search?: string,
  page = 1,
  pageSize = 12
): Promise<{ rows: DesignStock[]; totalCount: number; totalPages: number }> {
  const conditions: SQL[] = [];
  if (search?.trim()) {
    const term = `%${search.trim()}%`;
    conditions.push(sql`(${designs.name} like ${term} or ${designs.slug} like ${term})`);
  }

  // The state filter is applied to the derived count, which SQLite can only do
  // in the HAVING/WHERE of the outer query. Selecting the count and filtering on
  // it in JS would mean paginating over the whole catalogue to find page 3.
  const stateClause: SQL | undefined =
    filter === "OUT_OF_STOCK"
      ? sql`${inStockCount} = 0`
      : filter === "LOW"
        ? sql`${inStockCount} > 0 and ${inStockCount} <= ${designs.lowStockThreshold}`
        : filter === "IN_STOCK"
          ? sql`${inStockCount} > ${designs.lowStockThreshold}`
          : undefined;
  if (stateClause) conditions.push(stateClause);

  const where = conditions.length ? and(...conditions) : undefined;

  const base = () =>
    db
      .select({ ...stockSelect, artisanName: artisanProfiles.name, communityName: communities.name })
      .from(designs)
      .innerJoin(artisanProfiles, eq(designs.artisanId, artisanProfiles.id))
      .innerJoin(communities, eq(designs.communityId, communities.id))
      .where(where);

  const [rows, counted] = await Promise.all([
    // Lowest stock first, so the things that need attention are at the top
    // without the administrator having to ask for it.
    base()
      .orderBy(sql`${inStockCount} asc`, designs.name)
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db
      .select({ n: count() })
      .from(designs)
      .innerJoin(artisanProfiles, eq(designs.artisanId, artisanProfiles.id))
      .innerJoin(communities, eq(designs.communityId, communities.id))
      .where(where)
  ]);

  const totalCount = Number(counted[0]?.n ?? 0);
  return {
    rows: rowsToStock(rows as Record<string, unknown>[]),
    totalCount,
    totalPages: Math.max(1, Math.ceil(totalCount / pageSize))
  };
}

export async function getDesignStock(designId: string): Promise<DesignStock | null> {
  const [row] = await db
    .select({ ...stockSelect, artisanName: artisanProfiles.name, communityName: communities.name })
    .from(designs)
    .innerJoin(artisanProfiles, eq(designs.artisanId, artisanProfiles.id))
    .innerJoin(communities, eq(designs.communityId, communities.id))
    .where(eq(designs.id, designId))
    .limit(1);
  if (!row) return null;
  return rowsToStock([row as Record<string, unknown>])[0]!;
}

/** Count of designs by state, for the summary tiles. */
export async function getStockSummary() {
  const rows = await db
    .select({
      inStock: inStockCount,
      threshold: designs.lowStockThreshold
    })
    .from(designs);

  let inStock = 0;
  let low = 0;
  let out = 0;
  for (const r of rows) {
    const n = Number(r.inStock);
    if (n <= 0) out++;
    else if (n <= Number(r.threshold)) low++;
    else inStock++;
  }
  return { inStock, low, out, total: rows.length };
}

// ---------------------------------------------------------------------------
// The movement ledger
// ---------------------------------------------------------------------------

export type Movement = {
  id: string;
  designId: string;
  designName: string;
  change: number;
  previousQty: number;
  newQty: number;
  source: "ADJUSTMENT" | "SALE";
  reason: string;
  adminName: string;
  createdAt: Date;
};

export async function listMovements(
  designId?: string,
  page = 1,
  pageSize = 25
): Promise<{ rows: Movement[]; totalCount: number; totalPages: number }> {
  const where = designId ? eq(inventoryMovements.designId, designId) : undefined;

  const [rows, counted] = await Promise.all([
    db
      .select({
        id: inventoryMovements.id,
        designId: inventoryMovements.designId,
        designName: designs.name,
        change: inventoryMovements.change,
        previousQty: inventoryMovements.previousQty,
        newQty: inventoryMovements.newQty,
        source: inventoryMovements.source,
        reason: inventoryMovements.reason,
        adminName: inventoryMovements.adminName,
        createdAt: inventoryMovements.createdAt
      })
      .from(inventoryMovements)
      .innerJoin(designs, eq(inventoryMovements.designId, designs.id))
      .where(where)
      .orderBy(desc(inventoryMovements.createdAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ n: count() }).from(inventoryMovements).where(where)
  ]);

  const totalCount = Number(counted[0]?.n ?? 0);
  return { rows, totalCount, totalPages: Math.max(1, Math.ceil(totalCount / pageSize)) };
}
