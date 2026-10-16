import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { artisanApplications } from "@/db/schema";

export async function getArtisanApplicationForUser(userId: string) {
  const [app] = await db
    .select()
    .from(artisanApplications)
    .where(eq(artisanApplications.userId, userId))
    .orderBy(desc(artisanApplications.createdAt))
    .limit(1);
  return app;
}

export async function getApplicationsForAdmin(status?: string) {
  const baseQuery = db.select().from(artisanApplications).orderBy(desc(artisanApplications.createdAt));
  if (status) {
    return db
      .select()
      .from(artisanApplications)
      .where(eq(artisanApplications.status, status as any))
      .orderBy(desc(artisanApplications.createdAt));
  }
  return baseQuery;
}

export async function getApplicationById(id: string) {
  const [app] = await db
    .select()
    .from(artisanApplications)
    .where(eq(artisanApplications.id, id))
    .limit(1);
  return app;
}
