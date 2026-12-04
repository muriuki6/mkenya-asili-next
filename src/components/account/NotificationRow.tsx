"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { markNotificationRead } from "@/lib/notifications-actions";
import { ACARD, AIcon, type AIconName } from "@/components/account/AccountBits";

/** One icon per kind of notification the system records. */
export const TYPE_ICON: Record<string, AIconName> = {
  ORDER: "cart",
  REWARD: "star",
  IMPACT: "heart",
  SYSTEM: "bell"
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
    <li data-type={type} className={clsx(ACARD, "flex flex-wrap items-center gap-x-4 gap-y-3 p-4 sm:flex-nowrap sm:p-5", isRead && "bg-white/70")}>
      <span className={clsx("relative grid h-[52px] w-[52px] flex-none place-items-center rounded-full sm:h-[60px] sm:w-[60px]", isRead ? "bg-ink/5 text-stone" : "bg-brand-tint/60 text-brand")}>
        <AIcon name={TYPE_ICON[type] ?? "bell"} size={26} />
        {!isRead && <span className="absolute right-0.5 top-0.5 h-3 w-3 rounded-full bg-brand ring-2 ring-white" aria-hidden="true" />}
      </span>
      <span aria-hidden="true" className="hidden h-12 w-px flex-none bg-brand/25 sm:block" />
      <div className="min-w-0 flex-1 basis-[12rem]">
        <p className="[overflow-wrap:anywhere] font-display text-[1.125rem] font-semibold leading-tight text-ink sm:text-[1.25rem]">
          {title}
          {!isRead && <span className="sr-only"> (unread)</span>}
        </p>
        <p className="mt-1 text-[0.9375rem] leading-snug text-stone [overflow-wrap:anywhere]">{body}</p>
        <p className="mt-1.5 inline-flex items-center gap-1.5 text-[0.8125rem] text-stone">
          <AIcon name="clock" size={15} />
          {date}
        </p>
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
          className="inline-flex min-h-[44px] flex-none items-center rounded-full bg-brand-tint/70 px-5 text-[0.9375rem] font-semibold text-brand-deep transition-colors hover:bg-brand-tint disabled:opacity-50"
        >
          Mark read
          <span className="sr-only">: {title}</span>
        </button>
      )}
    </li>
  );
}
