import { NextResponse } from "next/server";
import { NO_SUGGESTIONS, suggestSearch } from "@/lib/queries/search";
import { cleanQuery } from "@/lib/search-query";

// Reads the database per request; never cached by the framework.
export const dynamic = "force-dynamic";

/**
 * GET /api/search/suggest?q=…
 *
 * The few links the header search shows while a visitor types. Public data
 * only (see `globalSearch`); no ids, no emails, nothing about people who are
 * not already public. A database failure degrades to "no suggestions" so the
 * panel falls back to the full results page instead of showing an error.
 */
export async function GET(request: Request) {
  const q = cleanQuery(new URL(request.url).searchParams.get("q"));
  try {
    const result = await suggestSearch(q);
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[search-suggest] lookup failed", error);
    return NextResponse.json(NO_SUGGESTIONS(q), { status: 200, headers: { "Cache-Control": "no-store" } });
  }
}
