import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { designImages } from "@/db/schema";
import { sniffImageType } from "@/lib/avatar";

export const runtime = "nodejs";

/**
 * Serves a product photograph: `?size=thumb` for the small copy, the full image
 * otherwise. The type is sniffed from the bytes rather than trusted from the
 * row, and the long cache is safe because the pages append `?v=` from the
 * image's own id, and a replaced photo gets a new row id.
 */
export async function GET(req: Request, { params }: { params: { id: string } }) {
  const wantThumb = new URL(req.url).searchParams.get("size") === "thumb";
  const [row] = await db
    .select({ data: designImages.data, thumb: designImages.thumb })
    .from(designImages)
    .where(eq(designImages.id, params.id))
    .limit(1);
  if (!row) return new NextResponse(null, { status: 404 });

  const bytes = Buffer.from(wantThumb ? row.thumb : row.data, "base64");
  const mime = sniffImageType(bytes);
  if (!mime) return new NextResponse(null, { status: 404 });

  return new NextResponse(bytes, {
    headers: {
      "Content-Type": mime,
      "Content-Length": String(bytes.length),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff"
    }
  });
}
