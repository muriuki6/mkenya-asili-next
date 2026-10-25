"use server";

import { revalidatePath } from "next/cache";
import { eq, and, sql } from "drizzle-orm";
import { db } from "@/db/client";
import {
  bracelets,
  communities,
  storyUnlocks,
  journeyEvents,
  rewardEvents,
  circleMemberships
} from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { notify } from "@/lib/notify";
import { getOrderForBracelet } from "@/lib/queries/bracelet";

// Nairobi is used as the standard "activation" waypoint for every bracelet,
// mirroring the concept note's "Made in Samburu -> Activated in Nairobi ->
// Worn in Manchester" example: activation happens through the platform's
// hub, not at the buyer's own address.
const NAIROBI = { city: "Nairobi", country: "Kenya", lat: -1.2921, lon: 36.8219 };

function sqlIncrement(n: number) {
  return sql`${circleMemberships.points} + ${n}`;
}

export async function activateBracelet(braceletId: string) {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sign in first." };

  const [bracelet] = await db
    .select()
    .from(bracelets)
    .where(eq(bracelets.id, braceletId))
    .limit(1);

  if (!bracelet) return { ok: false, error: "Bracelet not found." };
  if (bracelet.ownerId !== user.id) return { ok: false, error: "You don't own this bracelet." };
  if (bracelet.status === "ACTIVATED") return { ok: true }; // already active, nothing to do
  if (bracelet.status !== "SOLD") return { ok: false, error: "This bracelet can't be activated yet." };

  const [community] = await db
    .select()
    .from(communities)
    .where(eq(communities.id, bracelet.communityId))
    .limit(1);

  const order = await getOrderForBracelet(braceletId);
  const now = new Date();

  await db
    .update(bracelets)
    .set({ status: "ACTIVATED", activatedAt: now })
    .where(eq(bracelets.id, braceletId));

  await db.insert(journeyEvents).values([
    {
      braceletId,
      label: `Made in ${community?.name ?? "Kenya"}`,
      city: community?.name ?? "Kenya",
      country: "Kenya",
      lat: community?.lat ?? 0,
      lon: community?.lon ?? 0,
      occurredAt: bracelet.createdAt
    },
    {
      braceletId,
      label: "Activated in Nairobi",
      city: NAIROBI.city,
      country: NAIROBI.country,
      lat: NAIROBI.lat,
      lon: NAIROBI.lon,
      occurredAt: now
    }
  ]);

  if (order && order.shippingCity && order.shippingCountry) {
    await db.insert(journeyEvents).values({
      braceletId,
      label: `Worn in ${order.shippingCity}`,
      city: order.shippingCity,
      country: order.shippingCountry,
      // No geocoding service is configured, so we don't have real
      // coordinates for an arbitrary shipping city — 0,0 keeps the record
      // honest rather than inventing a location. The map UI treats an
      // event without a plottable point as text-only.
      lat: 0,
      lon: 0,
      occurredAt: now
    });
  }

  await db
    .insert(storyUnlocks)
    .values(
      ["welcome", "artisan", "culture", "impact"].map((storyKey) => ({
        braceletId,
        storyKey
      }))
    )
    .onConflictDoNothing();

  await db.insert(rewardEvents).values({
    userId: user.id,
    label: "First Tap",
    points: 100,
    status: "EARNED"
  });

  await db
    .update(circleMemberships)
    .set({ points: sqlIncrement(100) })
    .where(eq(circleMemberships.userId, user.id));

  await notify({
    userId: user.id,
    type: "REWARD",
    title: "Bracelet activated",
    body: `${bracelet.code} is now activated. You earned 100 points for your first tap.`
  });

  revalidatePath(`/bracelet/${bracelet.code}`);
  revalidatePath(`/story/${bracelet.code}`, "layout");
  revalidatePath("/circle");
  revalidatePath("/account");
  return { ok: true };
}

export async function earnShareReward(braceletId: string) {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sign in first." };

  const [bracelet] = await db
    .select({ id: bracelets.id, code: bracelets.code, ownerId: bracelets.ownerId })
    .from(bracelets)
    .where(eq(bracelets.id, braceletId))
    .limit(1);
  if (!bracelet || bracelet.ownerId !== user.id) {
    return { ok: false, error: "You don't own this bracelet." };
  }

  const [already] = await db
    .select({ id: rewardEvents.id })
    .from(rewardEvents)
    .where(and(eq(rewardEvents.userId, user.id), eq(rewardEvents.label, "Share Your Story")))
    .limit(1);
  if (already) return { ok: true, alreadyEarned: true };

  await db.insert(rewardEvents).values({
    userId: user.id,
    label: "Share Your Story",
    points: 50,
    status: "EARNED"
  });

  await db
    .update(circleMemberships)
    .set({ points: sqlIncrement(50) })
    .where(eq(circleMemberships.userId, user.id));

  await notify({
    userId: user.id,
    type: "REWARD",
    title: "You earned 50 points",
    body: `Thanks for sharing the story behind ${bracelet.code}.`
  });

  revalidatePath("/circle");
  return { ok: true };
}
