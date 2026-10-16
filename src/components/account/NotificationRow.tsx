"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { markNotificationRead } from "@/lib/notifications-actions";
import { Badge } from "@/components/ui/Badge";

const TYPE_TONE: Record<string, "brand" | "ink" | "quiet"> = {
  ORDER: "ink",
  REWARD: "brand",
  IMPACT: "brand",
  SYSTEM: "quiet"
};

export default function NotificationRow({
  id,
  type,
  title,
  body,
  isRead,
  date
}: {
  id: string;
  type: string;
  title: string;
  body: string;
  isRead: boolean;
  date: string;
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  return (
    <li className={`py-4 flex items-start gap-3 ${isRead ? "" : "bg-bone-dim/60 -mx-4 px-4 rounded-lg"}`}>
      <Badge tone={TYPE_TONE[type] ?? "quiet"}>{type}</Badge>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm">{title}</p>
        <p className="text-sm text-stone mt-0.5">{body}</p>
        <p className="text-xs text-stone mt-1">{date}</p>
      </div>
      {!isRead && (
        <button
          type="button"
          disabled={isPending}
          onClick={() =>
            startTransition(async () => {
              await markNotificationRead(id);
              router.refresh();
            })
          }
          className="text-xs font-semibold text-brand whitespace-nowrap disabled:opacity-50"
        >
          Mark read
        </button>
      )}
    </li>
  );
}
