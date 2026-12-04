"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import {
  markAllNotificationsRead,
  markNotificationRead
} from "@/lib/notifications-actions";
import { beadControl } from "./bead-control";
import { Icon } from "@/components/ui/Icon";
import { AIcon, type AIconName } from "@/components/account/AccountBits";

export type NotificationItem = {
  id: string;
  type: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
};

const TYPE_HREF: Record<string, string> = {
  ORDER: "/account/orders",
  REWARD: "/circle",
  IMPACT: "/impact",
  SYSTEM: "/account/notifications"
};

/** Each kind of notice has its own icon and tint, so a list can be read at a glance. */
const TYPE_LOOK: Record<string, { icon: AIconName; badge: string }> = {
  ORDER: { icon: "cart", badge: "bg-brand-tint text-brand" },
  REWARD: { icon: "gift", badge: "bg-[#e6ecfb] text-[#1f2f5a]" },
  IMPACT: { icon: "people", badge: "bg-[#e1f3e7] text-[#2F6B3F]" },
  SYSTEM: { icon: "bell", badge: "bg-ink/[0.06] text-ink/75" }
};

/** "27 Nov 2026 • 10:24 AM", in the reader's own time zone. */
function stamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const date = d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return `${date} \u2022 ${time}`;
}

export default function NotificationBell({
  items,
  unreadCount,
  tone = "light"
}: {
  items: NotificationItem[];
  unreadCount: number;
  /** Matches the header it sits in. The panel is always bone. */
  tone?: "light" | "dark";
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointer(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="true"
        className={beadControl(
          tone === "dark",
          open ? (tone === "dark" ? "bg-bone/12 text-bone" : "bg-ink/8 text-ink") : undefined
        )}
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
      >
        <Icon name="bell" size={20} strokeWidth={1.5} />
        {unreadCount > 0 && (
          <span
            className="absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand px-1 font-mono text-[0.75rem] font-medium leading-none text-bone"
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="panel-lift absolute right-0 z-50 mt-2 w-[min(25rem,calc(100vw-1.5rem))] lg:mt-[calc((var(--bar-h)-2.75rem)/2+0.625rem)] overflow-hidden rounded-[1.5rem] border border-ink/10 bg-white text-ink">
          <div className="flex items-center justify-between gap-3 bg-brand-tint/60 px-4 py-3.5">
            <h2 className="flex min-w-0 items-center gap-2.5 font-display text-[1.1875rem] font-semibold leading-tight text-ink">
              <AIcon name="bell" size={22} className="flex-none" />
              <span className="min-w-0 truncate">Notifications</span>
            </h2>
            {unreadCount > 0 && (
              <button
                type="button"
                disabled={isPending}
                onClick={() => startTransition(async () => void (await markAllNotificationsRead()))}
                className="inline-flex flex-none items-center gap-1.5 text-[0.8125rem] font-medium text-brand underline underline-offset-2 transition-colors hover:text-brand-deep disabled:opacity-50"
              >
                <AIcon name="circleCheck" size={17} />
                Mark all as read
              </button>
            )}
          </div>

          <ul className="max-h-[26rem] overflow-y-auto overscroll-contain">
            {items.length === 0 && (
              <li className="px-4 py-9 text-center text-[0.9375rem] leading-relaxed text-stone">
                Nothing yet. Orders, rewards and impact updates will show up here.
              </li>
            )}
            {items.map((n) => {
              const look = TYPE_LOOK[n.type] ?? TYPE_LOOK.SYSTEM;
              return (
                <li key={n.id} className="border-t border-ink/[0.08] first:border-t-0">
                  <Link
                    href={TYPE_HREF[n.type] ?? "/account/notifications"}
                    onClick={() => {
                      setOpen(false);
                      if (!n.isRead) startTransition(() => void markNotificationRead(n.id));
                    }}
                    className="flex gap-3.5 px-4 py-3.5 transition-colors hover:bg-brand-tint/30"
                  >
                    <span aria-hidden="true" className={`grid h-12 w-12 flex-none place-items-center rounded-full ${look.badge}`}>
                      <AIcon name={look.icon} size={22} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[0.9375rem] font-semibold leading-snug text-ink">{n.title}</span>
                      <span className="mt-0.5 block text-[0.8125rem] leading-snug text-ink/75 [overflow-wrap:anywhere]">{n.body}</span>
                      <span className="mt-1.5 flex items-center gap-1.5 text-[0.75rem] text-stone">
                        <AIcon name="clock" size={13} className="flex-none" />
                        <span className="min-w-0">{stamp(n.createdAt)}</span>
                      </span>
                    </span>
                    <span
                      role="img"
                      aria-label={n.isRead ? "Read" : "Unread"}
                      className={`mt-1.5 h-2.5 w-2.5 flex-none rounded-full ${n.isRead ? "bg-ink/25" : "bg-brand"}`}
                    />
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="p-3">
            <Link
              href="/account/notifications"
              onClick={() => setOpen(false)}
              className="flex min-h-[2.75rem] items-center justify-center gap-2 rounded-full bg-brand-tint/60 px-5 text-[0.9375rem] font-semibold text-brand-deep transition-colors hover:bg-brand-tint"
            >
              View all notifications
              <AIcon name="chevron" size={16} />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
