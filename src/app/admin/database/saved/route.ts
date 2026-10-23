import { NextResponse } from "next/server";
import { authorise, sameOrigin } from "@/lib/admin/database/api-auth";
import { addSaved, removeSaved, listSaved } from "@/lib/admin/database/saved-queries";
import { checkReadOnlySql } from "@/lib/admin/database/sql-policy";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const auth = await authorise("database.view");
  if (!auth.ok) return auth.response;
  return NextResponse.json({ saved: listSaved(auth.actor.id) }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Cross-site request refused." }, { status: 403 });
  const auth = await authorise("database.view");
  if (!auth.ok) return auth.response;
  const b = (await req.json().catch(() => ({}))) as { name?: unknown; sql?: unknown };
  const name = typeof b.name === "string" ? b.name.trim() : "";
  const sql = typeof b.sql === "string" ? b.sql : "";
  if (!name) return NextResponse.json({ error: "Give the query a name." }, { status: 400 });
  const policy = checkReadOnlySql(sql);
  if (!policy.ok) return NextResponse.json({ error: policy.reason }, { status: 400 });
  try {
    return NextResponse.json({ saved: addSaved(auth.actor.id, name, sql) });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Cross-site request refused." }, { status: 403 });
  const auth = await authorise("database.view");
  if (!auth.ok) return auth.response;
  const id = new URL(req.url).searchParams.get("id") ?? "";
  return NextResponse.json({ removed: removeSaved(auth.actor.id, id) });
}
