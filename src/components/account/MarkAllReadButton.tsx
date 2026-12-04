"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { markAllNotificationsRead } from "@/lib/notifications-actions";
import { AIcon } from "@/components/account/AccountBits";

export default function MarkAllReadButton() {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          await markAllNotificationsRead();
          router.refresh();
        })
      }
      className="inline-flex min-h-[44px] items-center gap-2 text-[0.9375rem] font-semibold text-brand-deep underline underline-offset-4 disabled:opacity-50"
    >
      <AIcon name="check" size={20} className="text-brand" />
      {isPending ? "Marking..." : "Mark all as read"}
    </button>
  );
}
