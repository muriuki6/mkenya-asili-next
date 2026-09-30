import "server-only";
import { eq, like, or, desc, sql } from "drizzle-orm";
import { db } from "@/db/client";
import {
  communities,
  artisanProfiles,
  designs,
  bracelets,
  orders,
  orderItems,
  impactInitiatives,
  users,
  ledgerEntries
} from "@/db/schema";

const PAGE_SIZE = 12;

function paginate(page: number, totalCount: number) {
  return { page, totalPages: Math.max(1, Math.ceil(totalCount / PAGE_SIZE)) };
}

// ---------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------

export async function getAdminDashboardStats() {
  const [[{ userCount }], [{ orderCount }], [{ revenue }], [{ inStock }], [{ artisanCount }], [{ communityCount }]] =
    await Promise.all([
      db.select({ userCount: sql<number>`count(*)` }).from(users),
      db.select({ orderCount: sql<number>`count(*)` }).from(orders),
      db.select({ revenue: sql<number>`coalesce(sum(${orders.totalAmount}), 0)` }).from(orders),
      db
        .select({ inStock: sql<number>`count(*)` })
        .from(bracelets)
        .where(eq(bracelets.status, "IN_STOCK")),
      db.select({ artisanCount: sql<number>`count(*)` }).from(artisanProfiles),
      db.select({ communityCount: sql<number>`count(*)` }).from(communities)
    ]);

  const recentOrders = await db
    .select({
      id: orders.id,
      totalAmount: orders.totalAmount,
      status: orders.status,
      createdAt: orders.createdAt,
      customerName: users.name
    })
    .from(orders)
    .innerJoin(users, eq(orders.userId, users.id))
    .orderBy(desc(orders.createdAt))
    .limit(6);

  return {
    userCount: Number(userCount),
    orderCount: Number(orderCount),
    revenue: Number(revenue),
    inStock: Number(inStock),
    artisanCount: Number(artisanCount),
    communityCount: Number(communityCount),
    recentOrders
  };
}

// ---------------------------------------------------------------------
// Communities
// ---------------------------------------------------------------------

export async function listCommunities(search: string | undefined, page: number) {
  const where = search ? like(communities.name, `%${search}%`) : undefined;
  const rows = await db
    .select()
    .from(communities)
    .where(where)
    .orderBy(communities.name)
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(communities)
    .where(where);
  return { rows, ...paginate(page, Number(count)) };
}

export async function getCommunity(id: string) {
  const [row] = await db.select().from(communities).where(eq(communities.id, id)).limit(1);
  return row ?? null;
}

// ---------------------------------------------------------------------
// Artisans
// ---------------------------------------------------------------------

export async function listArtisans(search: string | undefined, page: number) {
  const where = search ? like(artisanProfiles.name, `%${search}%`) : undefined;
  const rows = await db
    .select({
      id: artisanProfiles.id,
      name: artisanProfiles.name,
      specialization: artisanProfiles.specialization,
      communityName: communities.name
    })
    .from(artisanProfiles)
    .innerJoin(communities, eq(artisanProfiles.communityId, communities.id))
    .where(where)
    .orderBy(artisanProfiles.name)
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(artisanProfiles)
    .where(where);
  return { rows, ...paginate(page, Number(count)) };
}

export async function getArtisan(id: string) {
  const [row] = await db.select().from(artisanProfiles).where(eq(artisanProfiles.id, id)).limit(1);
  return row ?? null;
}

// ---------------------------------------------------------------------
// Designs
// ---------------------------------------------------------------------

export async function listDesigns(search: string | undefined, page: number) {
  const where = search ? like(designs.name, `%${search}%`) : undefined;
  const rows = await db
    .select({
      id: designs.id,
      name: designs.name,
      category: designs.category,
      communityName: communities.name,
      artisanName: artisanProfiles.name
    })
    .from(designs)
    .innerJoin(communities, eq(designs.communityId, communities.id))
    .innerJoin(artisanProfiles, eq(designs.artisanId, artisanProfiles.id))
    .where(where)
    .orderBy(designs.name)
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(designs)
    .where(where);
  return { rows, ...paginate(page, Number(count)) };
}

export async function getDesign(id: string) {
  const [row] = await db.select().from(designs).where(eq(designs.id, id)).limit(1);
  return row ?? null;
}

// ---------------------------------------------------------------------
// Bracelets
// ---------------------------------------------------------------------

export async function listBracelets(search: string | undefined, page: number) {
  const where = search
    ? or(like(bracelets.code, `%${search}%`), like(designs.name, `%${search}%`))
    : undefined;
  const rows = await db
    .select({
      id: bracelets.id,
      code: bracelets.code,
      status: bracelets.status,
      priceUSD: bracelets.priceUSD,
      editionNumber: bracelets.editionNumber,
      editionSize: bracelets.editionSize,
      designName: designs.name,
      designColors: designs.colors,
      artisanName: artisanProfiles.name
    })
    .from(bracelets)
    .innerJoin(designs, eq(bracelets.designId, designs.id))
    .innerJoin(artisanProfiles, eq(bracelets.artisanId, artisanProfiles.id))
    .where(where)
    .orderBy(desc(bracelets.createdAt))
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(bracelets)
    .innerJoin(designs, eq(bracelets.designId, designs.id))
    .where(where);
  return { rows, ...paginate(page, Number(count)) };
}

export async function getBracelet(id: string) {
  const [row] = await db.select().from(bracelets).where(eq(bracelets.id, id)).limit(1);
  return row ?? null;
}

export async function isCodeTaken(code: string, excludeId?: string) {
  const rows = await db.select({ id: bracelets.id }).from(bracelets).where(eq(bracelets.code, code));
  return rows.some((r) => r.id !== excludeId);
}

// ---------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------

export async function listOrders(page: number) {
  const rows = await db
    .select({
      id: orders.id,
      status: orders.status,
      totalAmount: orders.totalAmount,
      createdAt: orders.createdAt,
      customerName: users.name,
      customerEmail: users.email
    })
    .from(orders)
    .innerJoin(users, eq(orders.userId, users.id))
    .orderBy(desc(orders.createdAt))
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);
  const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(orders);
  return { rows, ...paginate(page, Number(count)) };
}

export async function getAdminOrderDetail(orderId: string) {
  const [order] = await db
    .select({
      id: orders.id,
      status: orders.status,
      currency: orders.currency,
      totalAmount: orders.totalAmount,
      shippingName: orders.shippingName,
      shippingLine1: orders.shippingLine1,
      shippingCity: orders.shippingCity,
      shippingCountry: orders.shippingCountry,
      createdAt: orders.createdAt,
      customerName: users.name,
      customerEmail: users.email
    })
    .from(orders)
    .innerJoin(users, eq(orders.userId, users.id))
    .where(eq(orders.id, orderId))
    .limit(1);
  if (!order) return null;

  const items = await db
    .select({
      id: orderItems.id,
      unitPrice: orderItems.unitPrice,
      braceletCode: bracelets.code,
      designName: designs.name
    })
    .from(orderItems)
    .innerJoin(bracelets, eq(orderItems.braceletId, bracelets.id))
    .innerJoin(designs, eq(bracelets.designId, designs.id))
    .where(eq(orderItems.orderId, orderId));

  const ledger = await db
    .select({ bucket: ledgerEntries.bucket, amountUSD: ledgerEntries.amountUSD })
    .from(ledgerEntries)
    .innerJoin(orderItems, eq(ledgerEntries.orderItemId, orderItems.id))
    .where(eq(orderItems.orderId, orderId));

  return { order, items, ledger };
}

// ---------------------------------------------------------------------
// Impact initiatives
// ---------------------------------------------------------------------

export async function listImpactInitiatives(page: number) {
  const rows = await db
    .select({
      id: impactInitiatives.id,
      title: impactInitiatives.title,
      status: impactInitiatives.status,
      amountUSD: impactInitiatives.amountUSD,
      targetDate: impactInitiatives.targetDate,
      communityName: communities.name
    })
    .from(impactInitiatives)
    .innerJoin(communities, eq(impactInitiatives.communityId, communities.id))
    .orderBy(desc(impactInitiatives.targetDate))
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);
  const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(impactInitiatives);
  return { rows, ...paginate(page, Number(count)) };
}

export async function getImpactInitiative(id: string) {
  const [row] = await db.select().from(impactInitiatives).where(eq(impactInitiatives.id, id)).limit(1);
  return row ?? null;
}

// ---------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------

export async function listUsers(search: string | undefined, page: number) {
  const where = search
    ? or(like(users.name, `%${search}%`), like(users.email, `%${search}%`))
    : undefined;
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      // Lifecycle state travels with the list because "is this account usable"
      // is the first question the screen exists to answer, and fetching it per
      // user afterwards would be an N+1 for a column already in the table.
      status: users.status,
      isVerified: users.isVerified,
      disabledAt: users.disabledAt,
      createdAt: users.createdAt
    })
    .from(users)
    .where(where)
    .orderBy(users.name)
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);
  const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(users).where(where);
  return { rows, ...paginate(page, Number(count)) };
}

/**
 * One account, for the lifecycle screen.
 *
 * Every column is named. This is the query most likely to be widened by someone
 * who "just needs one more field", and a bare `select()` here would put the
 * password hash on the page. `passwordHash` is never selected anywhere in the
 * admin, and `tests/permissions.test.ts` asserts that by name.
 */
export async function getUserDetail(id: string) {
  const [row] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      status: users.status,
      isVerified: users.isVerified,
      verifiedAt: users.verifiedAt,
      suspendedAt: users.suspendedAt,
      suspendedReason: users.suspendedReason,
      deactivatedAt: users.deactivatedAt,
      disabledAt: users.disabledAt,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt
    })
    .from(users)
    .where(eq(users.id, id))
    .limit(1);

  return row ?? null;
}

// ---------------------------------------------------------------------
// Shared lookups (for <select> options in forms)
// ---------------------------------------------------------------------

export async function getCommunityOptions() {
  return db.select({ id: communities.id, name: communities.name }).from(communities).orderBy(communities.name);
}

export async function getArtisanOptions() {
  return db
    .select({ id: artisanProfiles.id, name: artisanProfiles.name, communityId: artisanProfiles.communityId })
    .from(artisanProfiles)
    .orderBy(artisanProfiles.name);
}

export async function getDesignOptions() {
  return db
    .select({ id: designs.id, name: designs.name, communityId: designs.communityId, artisanId: designs.artisanId })
    .from(designs)
    .orderBy(designs.name);
}
