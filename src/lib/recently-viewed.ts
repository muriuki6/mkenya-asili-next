import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { recentlyViewed, designs, artisanProfiles, communities, bracelets } from "@/db/schema";
import { cookies } from "next/headers";

export async function recordProductView(designId: string, userId?: string) {
  const sessionId = cookies().get("rv_session")?.value || crypto.randomUUID();
  cookies().set("rv_session", sessionId, { maxAge: 60 * 60 * 24 * 30 });

  try {
    await db.insert(recentlyViewed).values({
      userId: userId || null,
      sessionId,
      designId
    } as any);
  } catch (e) {
    // ignore duplicate
  }
}

export async function getRecentlyViewed(userId?: string, limit = 8) {
  const sessionId = cookies().get("rv_session")?.value;
  if (!userId && !sessionId) return [];

  const baseQuery = db
    .select({
      designId: designs.id,
      designSlug: designs.slug,
      designName: designs.name,
      artisanName: artisanProfiles.name,
      communityName: communities.name,
      viewedAt: recentlyViewed.viewedAt
    })
    .from(recentlyViewed)
    .innerJoin(designs, eq(recentlyViewed.designId, designs.id))
    .innerJoin(artisanProfiles, eq(designs.artisanId, artisanProfiles.id))
    .innerJoin(communities, eq(designs.communityId, communities.id))
    .orderBy(desc(recentlyViewed.viewedAt))
    .limit(limit);

  if (userId) {
    return baseQuery.where(eq(recentlyViewed.userId, userId));
  }
  return baseQuery.where(eq(recentlyViewed.sessionId, sessionId!));
}
