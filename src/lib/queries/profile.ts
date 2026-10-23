import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { users, bracelets, designs, artisanProfiles, communities } from "@/db/schema";

export async function getUserProfile(userId: string) {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user) return null;

  const userBracelets = await db
    .select({
      id: bracelets.id,
      code: bracelets.code,
      status: bracelets.status,
      designId: bracelets.designId,
      designName: designs.name,
      artisanName: artisanProfiles.name,
      communityName: communities.name
    })
    .from(bracelets)
    .leftJoin(designs, eq(bracelets.designId, designs.id))
    .leftJoin(artisanProfiles, eq(bracelets.artisanId, artisanProfiles.id))
    .leftJoin(communities, eq(bracelets.communityId, communities.id))
    .where(eq(bracelets.ownerId, userId));

  return { user, bracelets: userBracelets };
}

/** The whole users row for the signed-in person. `requireUser()` is deliberately slim. */
export async function getProfileRow(userId: string) {
  const [row] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return row ?? null;
}

export async function getUserByHandle(handle: string) {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.handle, handle))
    .limit(1);
  return user;
}

export function generatePassportNumber(userId: string): string {
  const hash = userId.replace(/-/g, '').slice(-6).toUpperCase();
  return `KE-ASILI-${hash.padStart(6, '0')}`;
}

export function generateHandle(name: string, userId: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const suffix = userId.slice(-4);
  return `${base}-${suffix}`;
}
