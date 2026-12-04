import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { collections } from "@/db/schema";
import { getShopListing } from "@/lib/queries/shop";

/**
 * Pieces from the collections the curators have marked as featured (and
 * published), for the phone's "Featured" shelf. Read-only, and built from the
 * same listing query the shop uses, so only pieces that are actually in stock
 * can appear. `exclude` is a list of piece codes already shown on the page.
 */
export async function getFeaturedShelf(limit = 6, exclude: string[] = []) {
  const rows = await db
    .select({ title: collections.title })
    .from(collections)
    .where(and(eq(collections.status, "PUBLISHED"), eq(collections.featured, true)))
    .orderBy(asc(collections.position));

  const seen = new Set(exclude);
  const out: Awaited<ReturnType<typeof getShopListing>>["items"] = [];
  for (const row of rows) {
    if (out.length >= limit) break;
    const { items } = await getShopListing({ collection: row.title, sort: "newest", pageSize: limit + exclude.length });
    for (const it of items) {
      if (seen.has(it.code)) continue;
      seen.add(it.code);
      out.push(it);
      if (out.length >= limit) break;
    }
  }
  return out;
}
