import type { Metadata } from "next";
import { requireUser } from "@/lib/guard";
import { getUserNotifications } from "@/lib/queries/account";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { formatDate } from "@/lib/money";
import NotificationRow from "@/components/account/NotificationRow";
import MarkAllReadButton from "@/components/account/MarkAllReadButton";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage({
  searchParams
}: {
  searchParams: { page?: string };
}) {
  const user = await requireUser("/account/notifications");
  const page = Math.max(1, Number(searchParams.page ?? "1") || 1);
  const { notifications, totalPages } = await getUserNotifications(user.id, page);
  const hasUnread = notifications.some((n) => !n.isRead);

  return (
    <div className="max-w-2xl">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Notifications</h1>
        {hasUnread && <MarkAllReadButton />}
      </div>

      {notifications.length === 0 ? (
        <div className="mt-6">
          <EmptyState title="No notifications yet" body="Orders, rewards and impact updates will show up here." />
        </div>
      ) : (
        <>
          <ul className="mt-6 divide-y divide-ink/15 border-y border-ink/15">
            {notifications.map((n) => (
              <NotificationRow
                key={n.id}
                id={n.id}
                type={n.type}
                title={n.title}
                body={n.body}
                isRead={n.isRead}
                date={formatDate(n.createdAt)}
              />
            ))}
          </ul>
          <Pagination page={page} totalPages={totalPages} basePath="/account/notifications" />
        </>
      )}
    </div>
  );
}
