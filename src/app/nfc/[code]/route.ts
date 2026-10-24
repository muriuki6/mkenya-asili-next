import { NextResponse } from "next/server";
import { CODE_PATTERN } from "@/lib/passport-status";

export const dynamic = "force-dynamic";

/**
 * The address written onto an NFC tag: https://<domain>/nfc/<CODE>.
 *
 * It does one thing: send the phone to the story page for that code. It
 * deliberately does not look the piece up or vouch for it; the story page
 * does that and says plainly when a code is unknown. Keeping the tag address
 * separate from the page address means the page can be redesigned or moved
 * without rewriting a single tag.
 *
 * A malformed code goes to the story page too, which shows the same
 * "not recognised" screen as an unknown one.
 */
export function GET(req: Request, { params }: { params: { code: string } }) {
  const raw = decodeURIComponent(params.code);
  const code = CODE_PATTERN.test(raw) ? raw.toUpperCase() : "UNKNOWN";
  const res = NextResponse.redirect(new URL(`/story/${code}`, req.url), 307);
  res.headers.set("Cache-Control", "no-store");
  return res;
}
