import { avatarSrc } from "@/lib/avatar";
import { usdToKes, USD_TO_KES_RATE } from "@/lib/money";
import "server-only";
import { and, eq, like, or, desc, gte, inArray, sql } from "drizzle-orm";
import { db } from "@/db/client";
import {
  communities,
  communityMembers,
  artisanProfiles,
  designs,
  bracelets,
  orders,
  orderTracking,
  orderItems,
  impactInitiatives,
  users,
  ledgerEntries,
  designImages,
  adminAuditLog
} from "@/db/schema";

const PAGE_SIZE = 12;

function paginate(page: number, totalCount: number) {
  return { page, totalPages: Math.max(1, Math.ceil(totalCount / PAGE_SIZE)) };
}

// ---------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------

export async function getAdminDashboardStats() {
  const [[{ userCount }], [{ orderCount }], [{ revenueUSD }], [{ inStock }], [{ artisanCount }], [{ communityCount }]] =
    await Promise.all([
      db.select({ userCount: sql<number>`count(*)` }).from(users),
      db.select({ orderCount: sql<number>`count(*)` }).from(orders),
      db.select({ revenueUSD: sql<number>`coalesce(sum(case when ${orders.currency} = 'KES' then ${orders.totalAmount} / ${USD_TO_KES_RATE} else ${orders.totalAmount} end), 0)` }).from(orders).where(inArray(orders.status, ["PAID", "FULFILLED"])),

      db
        .select({ inStock: sql<number>`count(*)` })
        .from(bracelets)
        .where(eq(bracelets.status, "IN_STOCK")),
      db.select({ artisanCount: sql<number>`count(*)` }).from(artisanProfiles),
      db.select({ communityCount: sql<number>`count(*)` }).from(communities)
    ]);

  // Real catalogue composition for the studio dashboard. A bead colourway is
  // the faithful visual for a design because individual product photography is
  // not stored on the design/bracelet records.
  const catalogue = await db
    .select({
      id: designs.id,
      name: designs.name,
      category: designs.category,
      colors: designs.colors,
      threshold: designs.lowStockThreshold,
      communityName: communities.name,
      artisanName: artisanProfiles.name,
      stock: sql<number>`sum(case when ${bracelets.status} = 'IN_STOCK' then 1 else 0 end)`,
      priceUSD: sql<number | null>`min(${bracelets.priceUSD})`
    })
    .from(designs)
    .innerJoin(communities, eq(designs.communityId, communities.id))
    .innerJoin(artisanProfiles, eq(designs.artisanId, artisanProfiles.id))
    .leftJoin(bracelets, eq(bracelets.designId, designs.id))
    .groupBy(designs.id)
    .orderBy(desc(sql`sum(case when ${bracelets.status} = 'IN_STOCK' then 1 else 0 end)`), designs.name);

  const recentOrders = await db
    .select({
      id: orders.id,
      orderRef: orders.orderRef,
      totalAmount: orders.totalAmount,
      currency: orders.currency,
      status: orders.status,
      createdAt: orders.createdAt,
      paidAt: orders.paidAt,
      customerName: users.name
    })
    .from(orders)
    .innerJoin(users, eq(orders.userId, users.id))
    .orderBy(desc(orders.createdAt))
    .limit(6);

  const recentOrderItems = recentOrders.length ? await db
    .select({ orderId: orderItems.orderId, designName: designs.name, colors: designs.colors })
    .from(orderItems)
    .innerJoin(bracelets, eq(orderItems.braceletId, bracelets.id))
    .innerJoin(designs, eq(bracelets.designId, designs.id))
    .where(inArray(orderItems.orderId, recentOrders.map((order) => order.id)))
    .orderBy(desc(orderItems.createdAt)) : [];
  const orderVisuals = new Map<string, { designName: string; colors: string }>();
  for (const item of recentOrderItems) if (!orderVisuals.has(item.orderId)) orderVisuals.set(item.orderId, item);

  const now = new Date();
  const rangeStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));
  const acceptedOrderDates = await db.select({ createdAt: orders.createdAt }).from(orders)
    .where(and(gte(orders.createdAt, rangeStart), inArray(orders.status, ["PAID", "FULFILLED"])));
  const monthCounts = new Map<string, number>();
  for (const order of acceptedOrderDates) {
    const key = `${order.createdAt.getUTCFullYear()}-${String(order.createdAt.getUTCMonth() + 1).padStart(2, "0")}`;
    monthCounts.set(key, (monthCounts.get(key) ?? 0) + 1);
  }
  const orderActivity = Array.from({ length: 6 }, (_, index) => {
    const month = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + index, 1));
    const key = `${month.getUTCFullYear()}-${String(month.getUTCMonth() + 1).padStart(2, "0")}`;
    return { key, label: month.toLocaleDateString("en-KE", { month: "short", timeZone: "UTC" }), count: monthCounts.get(key) ?? 0 };
  });

  return {
    userCount: Number(userCount),
    orderCount: Number(orderCount),
    revenueUSD: Number(revenueUSD),
    revenueKES: Number(usdToKes(revenueUSD)),
    inStock: Number(inStock),
    artisanCount: Number(artisanCount),
    communityCount: Number(communityCount),
    lowStockDesignCount: catalogue.filter((d) => Number(d.stock) > 0 && Number(d.stock) <= d.threshold).length,
    featuredDesigns: catalogue.slice(0, 4).map((d) => ({ ...d, stock: Number(d.stock) })),
    orderActivity,
    recentOrders: recentOrders.map((order) => ({ ...order, productVisual: orderVisuals.get(order.id) ?? null }))
  };
}

// ---------------------------------------------------------------------
// Communities
// ---------------------------------------------------------------------

export async function listCommunities(
  search: string | undefined,
  page: number,
  filters: { county?: string; status?: "ACTIVE" | "FUTURE" } = {}
) {
  const clauses = [
    search ? like(communities.name, `%${search}%`) : undefined,
    filters.county ? eq(communities.county, filters.county) : undefined,
    filters.status ? eq(communities.status, filters.status) : undefined
  ].filter((c): c is NonNullable<typeof c> => !!c);
  const where = clauses.length ? and(...clauses) : undefined;
  const rows = await db
    .select({
      id: communities.id,
      slug: communities.slug,
      name: communities.name,
      county: communities.county,
      status: communities.status,
      summary: communities.summary,
      description: communities.description,
      lat: communities.lat,
      lon: communities.lon,
      createdAt: communities.createdAt,
      memberCount: sql<number>`count(${communityMembers.id})`
    })
    .from(communities)
    .leftJoin(communityMembers, eq(communityMembers.communityId, communities.id))
    .where(where)
    .groupBy(communities.id)
    .orderBy(communities.name)
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(communities)
    .where(where);
  return { rows, total: Number(count), ...paginate(page, Number(count)) };
}

export async function listCommunityCounties() {
  const rows = await db.selectDistinct({ county: communities.county }).from(communities).orderBy(communities.county);
  return rows.map((r) => r.county).filter(Boolean);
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
      origin: artisanProfiles.origin,
      piecesMade: artisanProfiles.piecesMade,
      communityName: communities.name,
      communitySlug: communities.slug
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
      colors: designs.colors,
      lowStockThreshold: designs.lowStockThreshold,
      communityName: communities.name,
      artisanName: artisanProfiles.name,
      stock: sql<number>`sum(case when ${bracelets.status} = 'IN_STOCK' then 1 else 0 end)`,
      priceUSD: sql<number | null>`min(${bracelets.priceUSD})`
    })
    .from(designs)
    .innerJoin(communities, eq(designs.communityId, communities.id))
    .innerJoin(artisanProfiles, eq(designs.artisanId, artisanProfiles.id))
    .leftJoin(bracelets, eq(bracelets.designId, designs.id))
    .where(where)
    .groupBy(designs.id)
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
      designId: designs.id,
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

/** Design, artisan, community, and primary-photo options for the passport editor. */
export async function getPassportEditorOptions() {
  const [designRows, artisanRows, communityRows] = await Promise.all([
    db
      .select({
        id: designs.id,
        name: designs.name,
        communityId: designs.communityId,
        artisanId: designs.artisanId,
        imageId: designImages.id
      })
      .from(designs)
      .leftJoin(designImages, and(eq(designImages.designId, designs.id), eq(designImages.position, 0)))
      .orderBy(designs.name),
    db
      .select({ id: artisanProfiles.id, name: artisanProfiles.name, origin: artisanProfiles.origin, communityId: artisanProfiles.communityId })
      .from(artisanProfiles)
      .orderBy(artisanProfiles.name),
    db.select({ id: communities.id, name: communities.name, county: communities.county }).from(communities).orderBy(communities.name)
  ]);
  return { designs: designRows, artisans: artisanRows, communities: communityRows };
}

export async function isCodeTaken(code: string, excludeId?: string) {
  const rows = await db.select({ id: bracelets.id }).from(bracelets).where(eq(bracelets.code, code));
  return rows.some((r) => r.id !== excludeId);
}

/**
 * Is this web address already answering for another record?
 *
 * `designs.slug` and `communities.slug` both carry a unique index, which means
 * a collision is a hard database error rather than something the caller can
 * recover from. Checking first turns a 500 into a sentence on the form, which
 * is the difference between an administrator fixing a typo and an administrator
 * filing a bug.
 *
 * The table name is a union rather than `any` so that adding a slugged resource
 * later is a deliberate change here rather than an accident of string typing.
 */
export async function isSlugTaken(
  table: "designs" | "communities",
  slug: string,
  excludeId?: string
): Promise<boolean> {
  const t = table === "designs" ? designs : communities;
  const rows = await db.select({ id: t.id }).from(t).where(eq(t.slug, slug));
  return rows.some((r) => r.id !== excludeId);
}

// ---------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------

export async function getOrderStatusCounts() {
  const rows = await db.select({ status: orders.status, n: sql<number>`count(*)` }).from(orders).groupBy(orders.status);
  const sales = await db.select({ currency: orders.currency, amount: sql<number>`coalesce(sum(${orders.totalAmount}), 0)` })
    .from(orders).where(and(inArray(orders.status, ["PAID", "FULFILLED"]), sql`${orders.paidAt} is not null`)).groupBy(orders.currency);
  const c = { PENDING: 0, PAID: 0, FULFILLED: 0, CANCELLED: 0, total: 0 };
  for (const r of rows) { c[r.status as keyof typeof c] = Number(r.n); c.total += Number(r.n); }
  return { ...c, paidSales: Object.fromEntries(sales.map((row) => [row.currency, Number(row.amount)])) as Record<string, number> };
}

export async function listOrders(page: number, status?: "PENDING" | "PAID" | "FULFILLED" | "CANCELLED", search?: string) {
  const term = search?.trim().slice(0, 100);
  const filters = [
    status ? eq(orders.status, status) : undefined,
    term ? or(
      like(orders.orderRef, `%${term}%`),
      like(orders.customerName, `%${term}%`),
      like(users.name, `%${term}%`),
      like(orders.customerEmail, `%${term}%`),
      like(users.email, `%${term}%`),
      like(orders.customerPhone, `%${term}%`)
    ) : undefined
  ].filter(Boolean);
  const where = filters.length ? and(...filters) : undefined;
  const rows = await db
    .select({
      id: orders.id,
      orderRef: orders.orderRef,
      status: orders.status,
      totalAmount: orders.totalAmount,
      currency: orders.currency,
      createdAt: orders.createdAt,
      customerName: sql<string>`coalesce(${orders.customerName}, ${users.name})`,
      customerEmail: sql<string>`coalesce(${orders.customerEmail}, ${users.email})`
    })
    .from(orders)
    .innerJoin(users, eq(orders.userId, users.id))
    .where(where)
    .orderBy(desc(orders.createdAt))
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);
  const visualRows = rows.length ? await db
    .select({ orderId: orderItems.orderId, designName: designs.name, colors: designs.colors })
    .from(orderItems)
    .innerJoin(bracelets, eq(orderItems.braceletId, bracelets.id))
    .innerJoin(designs, eq(bracelets.designId, designs.id))
    .where(inArray(orderItems.orderId, rows.map((order) => order.id)))
    .orderBy(desc(orderItems.createdAt)) : [];
  const visualByOrder = new Map<string, { designName: string; colors: string }>();
  for (const item of visualRows) if (!visualByOrder.has(item.orderId)) visualByOrder.set(item.orderId, item);
  const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(orders).innerJoin(users, eq(orders.userId, users.id)).where(where);
  return { rows: rows.map((order) => ({ ...order, productVisual: visualByOrder.get(order.id) ?? null })), ...paginate(page, Number(count)) };
}

export async function getAdminOrderDetail(orderId: string) {
  const [order] = await db
    .select({
      id: orders.id,
      orderRef: orders.orderRef,
      status: orders.status,
      currency: orders.currency,
      totalAmount: orders.totalAmount,
      subtotalAmount: orders.subtotalAmount,
      discountAmount: orders.discountAmount,
      discountCode: orders.discountCode,
      shippingAmount: orders.shippingAmount,
      shippingMethodName: orders.shippingMethodName,
      taxAmount: orders.taxAmount,
      shippingName: orders.shippingName,
      shippingLine1: orders.shippingLine1,
      shippingCity: orders.shippingCity,
      shippingCountry: orders.shippingCountry,
      shippingCounty: orders.shippingCounty,
      shippingInstructions: orders.shippingInstructions,
      customerPhone: orders.customerPhone,
      createdAt: orders.createdAt,
      paidAt: orders.paidAt,
      customerName: sql<string>`coalesce(${orders.customerName}, ${users.name})`,
      customerEmail: sql<string>`coalesce(${orders.customerEmail}, ${users.email})`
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
      colors: designs.colors,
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

  const tracking = await db.select().from(orderTracking).where(eq(orderTracking.orderId, orderId)).orderBy(desc(orderTracking.createdAt));

  return { order, items, ledger, tracking };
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
      createdAt: users.createdAt,
      hasAvatar: sql<number>`${users.avatarUrl} is not null`,
      updatedAt: users.updatedAt
    })
    .from(users)
    .where(where)
    .orderBy(users.name)
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);
  const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(users).where(where);
  return {
    rows: rows.map(({ hasAvatar, updatedAt, ...r }) => ({
      ...r,
      avatarSrc: avatarSrc({ id: r.id, avatarUrl: hasAvatar ? "x" : null, updatedAt })
    })),
    ...paginate(page, Number(count))
  };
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
// Administrator's own profile
// ---------------------------------------------------------------------

/**
 * What this administrator has actually done, most recent first.
 *
 * Scoped to their own actor id, which is what makes the profile page able to
 * show a personal trail without needing `audit.view` — the whole audit log
 * stays behind that permission, but an administrator can always see the entries
 * they themselves wrote. Their own actions are their own business; nobody
 * else's are.
 */
export async function getActorActivity(actorId: string, limit = 12) {
  return db
    .select({
      id: adminAuditLog.id,
      action: adminAuditLog.action,
      resource: adminAuditLog.resource,
      resourceId: adminAuditLog.resourceId,
      createdAt: adminAuditLog.createdAt
    })
    .from(adminAuditLog)
    .where(eq(adminAuditLog.actorId, actorId))
    .orderBy(desc(adminAuditLog.createdAt))
    .limit(limit);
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
