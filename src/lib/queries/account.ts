import "server-only";
import { and, eq, desc, sql } from "drizzle-orm";
import { db } from "@/db/client";
import {
  orders,
  orderItems,
  bracelets,
  designs,
  notifications,
  rewardEvents,
  circleMemberships,
  designImages
} from "@/db/schema";

export async function getUserOrders(userId: string, page = 1, pageSize = 10) {
  const rows = await db
    .select()
    .from(orders)
    .where(eq(orders.userId, userId))
    .orderBy(desc(orders.createdAt))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(orders)
    .where(eq(orders.userId, userId));

  return { orders: rows, totalPages: Math.max(1, Math.ceil(Number(count) / pageSize)) };
}

export async function getOrderDetail(orderId: string, userId: string) {
  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);
  if (!order || order.userId !== userId) return null;

  const items = await db
    .select({
      id: orderItems.id,
      unitPrice: orderItems.unitPrice,
      braceletCode: bracelets.code,
      braceletStatus: bracelets.status,
      designName: designs.name,
      designColors: designs.colors,
      designId: designs.id,
      imageId: designImages.id
    })
    .from(orderItems)
    .innerJoin(bracelets, eq(orderItems.braceletId, bracelets.id))
    .innerJoin(designs, eq(bracelets.designId, designs.id))
    .leftJoin(designImages, and(eq(designImages.designId, designs.id), eq(designImages.position, 0)))
    .where(eq(orderItems.orderId, orderId));

  return { order, items };
}

export async function getUserOwnedBracelets(userId: string) {
  return db
    .select({
      code: bracelets.code,
      status: bracelets.status,
      designName: designs.name,
      designColors: designs.colors,
      designId: designs.id,
      imageId: designImages.id
    })
    .from(bracelets)
    .innerJoin(designs, eq(bracelets.designId, designs.id))
    .leftJoin(designImages, and(eq(designImages.designId, designs.id), eq(designImages.position, 0)))
    .where(eq(bracelets.ownerId, userId));
}

export async function getUserNotifications(userId: string, page = 1, pageSize = 15) {
  const rows = await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(notifications)
    .where(eq(notifications.userId, userId));

  return { notifications: rows, totalPages: Math.max(1, Math.ceil(Number(count) / pageSize)) };
}

export async function getRewardsSummary(userId: string) {
  const events = await db
    .select()
    .from(rewardEvents)
    .where(eq(rewardEvents.userId, userId))
    .orderBy(desc(rewardEvents.createdAt));

  const earnedPoints = events
    .filter((e) => e.status === "EARNED")
    .reduce((sum, e) => sum + e.points, 0);

  const [membership] = await db
    .select()
    .from(circleMemberships)
    .where(eq(circleMemberships.userId, userId))
    .limit(1);

  return { events, earnedPoints, isMember: Boolean(membership), joinedAt: membership?.joinedAt ?? null };
}

export function tierFor(points: number) {
  if (points >= 2000) return { name: "Heritage", next: null as number | null };
  if (points >= 1000) return { name: "Gold", next: 2000 };
  if (points >= 500) return { name: "Silver", next: 1000 };
  return { name: "Bronze", next: 500 };
}
