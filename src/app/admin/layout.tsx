import type { Metadata } from "next";
import { desc, count, gte } from "drizzle-orm";
import { db } from "@/db/client";
import { adminAuditLog } from "@/db/schema";
import { requireAdmin, recordAdminAccess } from "@/lib/admin/actor";
import { logoutAction } from "@/lib/auth-actions";
import { AdminShell } from "@/components/admin/AdminShell";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Mkenya Asili Admin" },
  robots: { index: false, follow: false }
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover" as const
};

/** Recent entries, for the badge. Counted, not faked, and not a notification system. */
const RECENT_WINDOW_MS = 24 * 60 * 60 * 1000;

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // The gate. This is the authoritative check: the middleware's role test is a
  // fast path that runs before any page code, and this re-reads the session and
  // the role assignments from the database. Two things follow from doing it
  // here rather than only there — an administrator whose role was revoked loses
  // access on their very next request, and the assignment is re-verified on
  // every single admin page rather than trusted from a token.
  const actor = await requireAdmin("/admin");

  // Recorded once per admin render, which for the layout is once per navigation.
  // Cheap (one insert) and it is what makes the trail readable: an entry
  // timestamped 10:04 with no further activity is an administrator who signed
  // in, looked, and left.
  await recordAdminAccess(actor);

  const [recent] = await db
    .select({ n: count() })
    .from(adminAuditLog)
    .where(gte(adminAuditLog.createdAt, new Date(Date.now() - RECENT_WINDOW_MS)));

  return (
    <AdminShell roles={actor.roles} adminName={actor.user.name} adminAvatar={actor.user.avatarSrc ?? null} notificationCount={Number(recent.n)} onSignOut={logoutAction}>
      {children}
    </AdminShell>
  );
}

export const dynamic = "force-dynamic";
