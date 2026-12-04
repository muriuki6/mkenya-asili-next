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

const fieldLabels: Record<string, string> = {
  name: "Name",
  email: "Email",
  location: "Location",
  craftSpecialty: "Craft specialty",
  biography: "Biography",
  productDescription: "Product description",
  website: "Website"
};

function backWithError(request: NextRequest, message: string) {
  return NextResponse.redirect(
    new URL(`/become-artisan?error=${encodeURIComponent(message)}`, request.url)
  );
}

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
    const issue = parsed.error.issues[0];
    const label = fieldLabels[String(issue?.path[0] ?? "")] ?? "Application";
    return backWithError(request, `${label}: ${issue?.message ?? "Check this field"}`);
  }

  const now = new Date();

  try {
    const [existing] = await db
      .select()
      .from(artisanApplications)
      .where(eq(artisanApplications.userId, user.id))
      .orderBy(desc(artisanApplications.createdAt))
      .limit(1);

    if (existing) {
      // An application already in review (or decided) cannot be reopened by resubmitting.
      if (existing.status !== "DRAFT" && existing.status !== "CHANGES_REQUESTED") {
        return backWithError(request, "Your application has already been submitted.");
      }

      await db
        .update(artisanApplications)
        .set({
          ...parsed.data,
          status: "SUBMITTED",
          submittedAt: now,
          updatedAt: now,
          changesRequestedAt: null,
          changesRequestedBy: null,
          changesRequestedByName: null,
          changesRequestedReason: null
        })
        .where(eq(artisanApplications.id, existing.id));
    } else {
      await db.insert(artisanApplications).values({
        userId: user.id,
        ...parsed.data,
        status: "SUBMITTED",
        submittedAt: now,
        createdAt: now,
        updatedAt: now
      });
    }
  } catch (error) {
    console.error("Artisan application submission failed", error);
    return backWithError(request, "We could not save your application. Please try again.");
  }

  return NextResponse.redirect(new URL("/become-artisan/status", request.url));
}
