import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db/client";
import { artisanApplications } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { eq, desc } from "drizzle-orm";

const schema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(40).optional(),
  location: z.string().trim().min(1).max(200),
  craftSpecialty: z.string().trim().min(1).max(200),
  biography: z.string().trim().min(1).max(5000),
  productDescription: z.string().trim().min(1).max(5000),
  communityAffiliation: z.string().trim().max(200).optional(),
  website: z.string().trim().url().max(300).optional().or(z.literal(""))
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

  // Sending this form is the submission. Until now a first application was stored as a
  // DRAFT that nothing ever moved on, so it never reached review. A saved draft or an
  // application with changes requested is updated and sent in; one already submitted,
  // under review or decided is left exactly as it is.
  const now = new Date();
  let submitted = false;

  if (existing) {
    if (existing.status === "DRAFT" || existing.status === "CHANGES_REQUESTED") {
      await db
        .update(artisanApplications)
        .set({
          ...parsed.data,
          status: "SUBMITTED",
          updatedAt: now,
          submittedAt: now
        })
        .where(eq(artisanApplications.id, existing.id));
      submitted = true;
    }
  } else {
    await db.insert(artisanApplications).values({
      userId: user.id,
      ...parsed.data,
      status: "SUBMITTED",
      submittedAt: now,
      createdAt: now,
      updatedAt: now
    });
    submitted = true;
  }

  return NextResponse.redirect(new URL(`/become-artisan/status${submitted ? "?submitted=1" : ""}`, request.url));
}
