import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db/client";
import { artisanApplications } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { eq, desc } from "drizzle-orm";

const schema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().optional(),
  location: z.string().min(1),
  craftSpecialty: z.string().min(1),
  biography: z.string().min(1),
  productDescription: z.string().min(1),
  communityAffiliation: z.string().optional(),
  website: z.string().url().optional().or(z.literal(""))
});

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const formData = await request.formData();
  const data = Object.fromEntries(formData.entries());

  const parsed = schema.safeParse({
    name: data.name,
    email: data.email,
    phone: data.phone || undefined,
    location: data.location,
    craftSpecialty: data.craftSpecialty,
    biography: data.biography,
    productDescription: data.productDescription,
    communityAffiliation: data.communityAffiliation || undefined,
    website: data.website || ""
  });

  if (!parsed.success) {
    return NextResponse.redirect(new URL("/become-artisan?error=Invalid+form+data", request.url));
  }

  const [existing] = await db
    .select()
    .from(artisanApplications)
    .where(eq(artisanApplications.userId, user.id))
    .orderBy(desc(artisanApplications.createdAt))
    .limit(1);

  if (existing) {
    if (existing.status === "DRAFT" || existing.status === "CHANGES_REQUESTED") {
      await db
        .update(artisanApplications)
        .set({
          ...parsed.data,
          status: existing.status === "CHANGES_REQUESTED" ? "SUBMITTED" : existing.status,
          updatedAt: new Date(),
          submittedAt: existing.status === "CHANGES_REQUESTED" ? new Date() : existing.submittedAt
        })
        .where(eq(artisanApplications.id, existing.id));
    }
  } else {
    await db.insert(artisanApplications).values({
      userId: user.id,
      ...parsed.data,
      status: "DRAFT",
      createdAt: new Date(),
      updatedAt: new Date()
    });
  }

  return NextResponse.redirect(new URL("/become-artisan/status", request.url));
}
