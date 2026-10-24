import { and, eq, isNull, lte, or } from "drizzle-orm";
import { designs } from "@/db/schema";

/** SQL condition: the design may be shown to the public (published, and not scheduled for later). */
export function designLive(now: Date = new Date()) {
  return and(eq(designs.status, "PUBLISHED"), or(isNull(designs.publishAt), lte(designs.publishAt, now)));
}

/** The same rule for a row already in memory. */
export function isDesignLive(d: { status: string; publishAt: Date | null }, now: Date = new Date()): boolean {
  return d.status === "PUBLISHED" && (!d.publishAt || d.publishAt <= now);
}
