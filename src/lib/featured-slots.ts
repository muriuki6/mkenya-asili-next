import type { featuredSlots } from "@/db/schema";

/**
 * The column type of `featured_slots.slot`, and the one kind this file adds.
 *
 * `slot` is a plain text column, so a new kind of curated list needs no change to
 * the database or to `src/db/schema.ts`. The schema's compile-time annotation
 * simply does not list it, so the value is typed here, once, instead of editing
 * the schema file.
 */
export type DbSlot = (typeof featuredSlots.$inferSelect)["slot"];

/** The "Newly Added" row on the phone homepage. Points at a bracelet id. */
export const NEWLY_ADDED_SLOT = "NEWLY_ADDED" as unknown as DbSlot;
