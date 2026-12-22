import { desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { notifications as notificationsTable } from "@/db/schema";
import type { CurrentUser } from "@/lib/auth";
import { logoutAction } from "@/lib/auth-actions";
import { getHeaderData, type HeaderData } from "@/lib/header-data";
import HeaderBar from "./HeaderBar";
import type { NotificationItem } from "./NotificationBell";
import { rethrowIfDynamic } from "@/lib/dynamic";

/**
 * Server wrapper around the client header: the notification query and the panel
 * data stay on the server, the interaction stays on the client.
 *
 * The two run concurrently — the bell does not wait on the collection, the
 * communities or the ledger, and a slow query in any of them costs the visitor
 * nothing extra on the way in.
 */
export default async function SiteHeader({
  user,
  cartCount,
  unreadCount,
  promo
}: {
  user: CurrentUser | null;
  cartCount: number;
  unreadCount: number;
  promo?: { text: string; href?: string } | null;
}) {
  const notificationsPromise: Promise<NotificationItem[]> = user
    ? (async () => {
        try {
          const rows = await db
            .select()
            .from(notificationsTable)
            .where(eq(notificationsTable.userId, user.id))
            .orderBy(desc(notificationsTable.createdAt))
            .limit(6);
          return rows.map((r) => ({
            id: r.id,
            type: r.type,
            title: r.title,
            body: r.body,
            isRead: r.isRead,
            createdAt: r.createdAt.toISOString()
          }));
        } catch (error) {
    rethrowIfDynamic(error);
          console.error("[site-header] Could not load notifications; omitting the bell data.", error);
          return [];
        }
      })()
    : Promise.resolve([]);

  const dataPromise: Promise<HeaderData | null> = getHeaderData().catch((error: unknown) => {
    console.error("[site-header] Could not load live navigation data; rendering its static links.", error);
    return null;
  });

  const [notifications, data] = await Promise.all([notificationsPromise, dataPromise]);

  return (
    <HeaderBar
      user={user ? { name: user.name, role: user.role, avatarSrc: user.avatarSrc ?? null } : null}
      cartCount={cartCount}
      unreadCount={unreadCount}
      notifications={notifications}
      data={data}
      promo={promo}
      onSignOut={logoutAction}
    />
  );
}
