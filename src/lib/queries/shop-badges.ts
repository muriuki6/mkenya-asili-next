import { and, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { bracelets, orderItems, orders, recentlyViewed, wishlists } from "@/db/schema";

/**
 * The small labels on /shop cards. Nothing here is written by hand: every label
 * is read from the shop's own records, and a piece that earns none shows none.
 *
 *  - Bestseller: the designs with the most pieces sold on paid or fulfilled orders (at least one sale).
 *  - Trending:   the designs saved to wishlists most often in the last 30 days.
 *  - Hot:        the designs viewed by the most different visitors in the last 14 days (at least two).
 *  - New:        a piece listed in the last 45 days.
 *
 * Each card shows one label, in that order of priority. Read-only; if the lookup
 * fails the shop simply renders without labels.
 */
export type ShopBadge = "Bestseller" | "Trending" | "Hot" | "New";

export type BadgeSets = { bestseller: Set<string>; trending: Set<string>; hot: Set<string> };

const DAY = 24 * 60 * 60 * 1000;
const NEW_WINDOW_DAYS = 45;

export async function getDesignBadgeSets(): Promise<BadgeSets> {
  const empty: BadgeSets = { bestseller: new Set(), trending: new Set(), hot: new Set() };
  try {
    const [sold, saved, viewed] = await Promise.all([
      db
        .select({ designId: bracelets.designId, n: sql<number>`count(*)` })
        .from(orderItems)
        .innerJoin(orders, eq(orders.id, orderItems.orderId))
        .innerJoin(bracelets, eq(bracelets.id, orderItems.braceletId))
        .where(inArray(orders.status, ["PAID", "FULFILLED"]))
        .groupBy(bracelets.designId)
        .orderBy(desc(sql`count(*)`))
        .limit(2),
      db
        .select({ designId: wishlists.designId, n: sql<number>`count(*)` })
        .from(wishlists)
        .where(gte(wishlists.createdAt, new Date(Date.now() - 30 * DAY)))
        .groupBy(wishlists.designId)
        .orderBy(desc(sql`count(*)`))
        .limit(2),
      db
        .select({ designId: recentlyViewed.designId, n: sql<number>`count(*)` })
        .from(recentlyViewed)
        .where(and(gte(recentlyViewed.viewedAt, new Date(Date.now() - 14 * DAY))))
        .groupBy(recentlyViewed.designId)
        .having(sql`count(*) >= 2`)
        .orderBy(desc(sql`count(*)`))
        .limit(2)
    ]);
    return {
      bestseller: new Set(sold.filter((r) => r.n >= 1).map((r) => r.designId)),
      trending: new Set(saved.filter((r) => r.n >= 1).map((r) => r.designId)),
      hot: new Set(viewed.map((r) => r.designId))
    };
  } catch (error) {
    console.error("[shop] Badges could not be loaded; cards render without them.", error);
    return empty;
  }
}

/** The one label a card earns, or undefined. */
export function badgeFor(designId: string | undefined, listedAt: Date | string | number | undefined, sets: BadgeSets): ShopBadge | undefined {
  if (designId) {
    if (sets.bestseller.has(designId)) return "Bestseller";
    if (sets.trending.has(designId)) return "Trending";
    if (sets.hot.has(designId)) return "Hot";
  }
  if (listedAt !== undefined) {
    const t = new Date(listedAt).getTime();
    if (Number.isFinite(t) && Date.now() - t < NEW_WINDOW_DAYS * DAY) return "New";
  }
  return undefined;
}
