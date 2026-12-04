"use client";

import { useState } from "react";
import clsx from "clsx";
import NotificationRow, { TYPE_ICON } from "@/components/account/NotificationRow";
import { AIcon, type AIconName } from "@/components/account/AccountBits";

type Row = { id: string; type: string; title: string; body: string; isRead: boolean; date: string };

/** The four kinds of notification the system records, plus "All". */
const FILTERS: { key: string; label: string; icon: AIconName }[] = [
  { key: "ALL", label: "All", icon: "bell" },
  { key: "ORDER", label: "Orders", icon: TYPE_ICON.ORDER },
  { key: "REWARD", label: "Rewards", icon: TYPE_ICON.REWARD },
  { key: "IMPACT", label: "Impact", icon: TYPE_ICON.IMPACT },
  { key: "SYSTEM", label: "System", icon: TYPE_ICON.SYSTEM }
];

/**
 * The filter pills narrow the notifications already on this page; they do not
 * fetch anything. A pill is shown only for a kind that is actually present, so
 * there is never a button that leads to an empty list.
 */
export default function NotificationsFeed({ rows }: { rows: Row[] }) {
  const [filter, setFilter] = useState("ALL");
  const present = new Set(rows.map((r) => r.type));
  const filters = FILTERS.filter((f) => f.key === "ALL" || present.has(f.key));
  const active = filters.some((f) => f.key === filter) ? filter : "ALL";
  const shown = active === "ALL" ? rows : rows.filter((r) => r.type === active);

  return (
    <>
      {filters.length > 2 && (
        <div role="group" aria-label="Filter notifications" className="flex flex-wrap gap-2">
          {filters.map((f) => {
            const on = f.key === active;
            return (
              <button
                key={f.key}
                type="button"
                aria-pressed={on}
                onClick={() => setFilter(f.key)}
                className={clsx(
                  "inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-[0.9375rem] font-medium transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                  on ? "bg-brand text-white" : "bg-white text-ink ring-1 ring-ink/10 hover:ring-brand/40"
                )}
              >
                <AIcon name={f.icon} size={18} />
                {f.label}
              </button>
            );
          })}
        </div>
      )}
      <ul className="space-y-3">
        {shown.map((n) => (
          <NotificationRow key={n.id} {...n} />
        ))}
      </ul>
    </>
  );
}
