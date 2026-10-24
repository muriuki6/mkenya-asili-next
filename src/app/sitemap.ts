import type { MetadataRoute } from "next";
import { and, eq, lte } from "drizzle-orm";
import { db } from "@/db/client";
import { bracelets, communities, contentEntries, designs } from "@/db/schema";
import { designLive } from "@/lib/catalogue";
import { SITE_URL } from "@/lib/site";

// Built from the live catalogue on request, so a new piece or story is listed as soon as it is published.
export const dynamic = "force-dynamic";

const STATIC: { path: string; priority: number }[] = [
  { path: "/", priority: 1 },
  { path: "/shop", priority: 0.9 },
  { path: "/collections", priority: 0.8 },
  { path: "/communities", priority: 0.8 },
  { path: "/impact", priority: 0.8 },
  { path: "/circle", priority: 0.6 },
  { path: "/journal", priority: 0.7 },
  { path: "/passports", priority: 0.6 },
  { path: "/become-artisan", priority: 0.5 },
  { path: "/credits", priority: 0.3 },
  { path: "/privacy", priority: 0.3 },
  { path: "/terms", priority: 0.3 },
  { path: "/cookies", priority: 0.3 }
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = STATIC.map((s) => ({ url: `${SITE_URL}${s.path}`, priority: s.priority }));
  try {
    const [pieces, places, stories] = await Promise.all([
      db.select({ code: bracelets.code }).from(bracelets).innerJoin(designs, eq(bracelets.designId, designs.id)).where(and(eq(bracelets.status, "IN_STOCK"), designLive())),
      db.select({ slug: communities.slug }).from(communities),
      db
        .select({ slug: contentEntries.slug, at: contentEntries.updatedAt })
        .from(contentEntries)
        .where(and(eq(contentEntries.status, "PUBLISHED"), lte(contentEntries.publishedAt, new Date())))
    ]);
    for (const p of pieces) entries.push({ url: `${SITE_URL}/shop/${p.code}`, priority: 0.7 });
    for (const c of places) entries.push({ url: `${SITE_URL}/communities/${c.slug}`, priority: 0.6 });
    for (const s of stories) entries.push({ url: `${SITE_URL}/journal/${s.slug}`, lastModified: s.at ?? undefined, priority: 0.6 });
  } catch (err) {
    // A database fault must not take the sitemap down: serve the static pages.
    console.error("[sitemap] catalogue unavailable; listing static pages only.", err);
  }
  return entries;
}
