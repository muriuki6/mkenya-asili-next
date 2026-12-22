import { parsePage } from "@/lib/pagination";
import type { Metadata } from "next";
import { requireUser } from "@/lib/guard";
import { getUserNotifications } from "@/lib/queries/account";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { formatDate } from "@/lib/money";
import NotificationsFeed from "@/components/account/NotificationsFeed";
import MarkAllReadButton from "@/components/account/MarkAllReadButton";
import { AccountHeading, IconBadge } from "@/components/account/AccountBits";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage({
  searchParams
}: {
  searchParams: { page?: string };
}) {
  const user = await requireUser("/account/notifications");
  const page = parsePage(searchParams.page);
  const { notifications, totalPages } = await getUserNotifications(user.id, page);
  const unread = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-4">
        <IconBadge name="bell" size={56} iconSize={26} />
        <span aria-hidden="true" className="hidden h-12 w-px flex-none bg-brand/30 sm:block" />
        <AccountHeading
          className="min-w-0 flex-1"
          title="Notifications"
          lede={unread > 0 ? `${unread} unread on this page` : "You’re all caught up"}
          right={unread > 0 ? <MarkAllReadButton /> : undefined}
        />
      </div>

      {notifications.length === 0 ? (
        <EmptyState title="No notifications yet" body="Orders, rewards and impact updates will show up here." />
      ) : (
        <>
          <NotificationsFeed
            rows={notifications.map((n) => ({
              id: n.id,
              type: n.type,
              title: n.title,
              body: n.body,
              isRead: n.isRead,
              date: formatDate(n.createdAt)
            }))}
          />
          <Pagination page={page} totalPages={totalPages} basePath="/account/notifications" />
        </>
      )}
    </div>
  );
}
