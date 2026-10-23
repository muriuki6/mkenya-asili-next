import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { users } from "@/db/schema";
import { readAvatarDataUrl } from "@/lib/avatar";

export const runtime = "nodejs";

/**
 * Serves a profile picture.
 *
 * Re-validates what is stored rather than trusting it, and always answers with
 * a type sniffed from the bytes plus `nosniff`, so a bad row can never be
 * rendered as anything but an image. The `?v=` the pages append changes
 * whenever the profile is saved, which is what makes the long cache safe.
 */
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const [row] = await db
    .select({ avatarUrl: users.avatarUrl })
    .from(users)
    .where(eq(users.id, params.id))
    .limit(1);

  if (!row?.avatarUrl) return new NextResponse(null, { status: 404 });
  const parsed = readAvatarDataUrl(row.avatarUrl);
  if (!parsed.ok) return new NextResponse(null, { status: 404 });

  return new NextResponse(parsed.bytes, {
    headers: {
      "Content-Type": parsed.mime,
      "Content-Length": String(parsed.bytes.length),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff"
    }
  });
}
