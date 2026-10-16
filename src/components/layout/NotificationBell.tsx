"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import {
  markAllNotificationsRead,
  markNotificationRead
} from "@/lib/notifications-actions";
import { beadControl } from "./bead-control";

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

/**
 * The bell, drawn at the same weight as the cart beside it so the two read as a
 * pair rather than as an icon and a box.
 */
const BellIcon = (p: { className?: string }) => (
  <svg
    width="19"
    height="19"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={p.className}
  >
    <path d="M6 8.5a6 6 0 1 1 12 0c0 4 1.5 5.5 2 6.5H4c.5-1 2-2.5 2-6.5Z" />
    <path d="M9.5 18a2.5 2.5 0 0 0 5 0" />
  </svg>
);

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
        <BellIcon className="transition-transform duration-300 ease-editorial" />
        {unreadCount > 0 && (
          <span
            className="absolute -right-0.5 -top-0.5 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-brand px-1 font-mono text-[0.5625rem] font-medium leading-none text-ink"
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="panel-lift absolute right-0 z-50 mt-2 w-[min(21rem,calc(100vw-1.5rem))] overflow-hidden rounded-[3px] border border-ink/12 bg-bone text-ink">
          {/* the same stitched seam the header and its panels are sewn with, so
              this popover belongs to the same object as the bar above it */}
          <span aria-hidden="true" className="bead-thread block h-[3px] w-full text-ink/25" />

          <div className="flex items-center justify-between border-b border-ink/10 px-4 py-3">
            <span className="font-mono text-label uppercase tracking-wider text-ink">Notifications</span>
            {unreadCount > 0 && (
              <button
                type="button"
                disabled={isPending}
                onClick={() => startTransition(async () => void (await markAllNotificationsRead()))}
                className="font-mono text-label uppercase tracking-wider text-brand transition-colors hover:text-ink disabled:opacity-50"
              >
                Mark all read
              </button>
            )}
          </div>

          <ul className="max-h-80 overflow-y-auto">
            {items.length === 0 && (
              <li className="px-4 py-9 text-center text-[0.9375rem] leading-relaxed text-stone">
                Nothing yet. Orders, rewards and impact updates will show up here.
              </li>
            )}
            {items.map((n) => (
              <li key={n.id} className="border-b border-ink/10 last:border-0">
                <Link
                  href={TYPE_HREF[n.type] ?? "/account/notifications"}
                  onClick={() => {
                    setOpen(false);
                    if (!n.isRead) startTransition(() => void markNotificationRead(n.id));
                  }}
                  className="block px-4 py-3.5 transition-colors hover:bg-bone-dim"
                >
                  <div className="flex gap-2.5">
                    {!n.isRead && <span className="mt-[0.45rem] h-1.5 w-1.5 flex-none rounded-full bg-brand" />}
                    <div className={n.isRead ? "pl-[1.35rem]" : ""}>
                      <p className="text-[0.9375rem] font-medium leading-snug text-ink">{n.title}</p>
                      <p className="mt-0.5 text-meta leading-snug text-stone">{n.body}</p>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          <Link
            href="/account/notifications"
            onClick={() => setOpen(false)}
            className="block border-t border-ink/10 py-3 text-center font-mono text-label uppercase tracking-wider text-brand transition-colors hover:bg-bone-dim hover:text-ink"
          >
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}
