"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { AIcon, ACARD, PILL_OUTLINE } from "@/components/account/AccountBits";
import { Swatch } from "@/components/ui/Swatch";

export type OrderRow = {
  id: string;
  /** The order number as the person reads it elsewhere: `#` plus the first eight characters of the id. */
  number: string;
  dateLabel: string;
  totalLabel: string;
  status: "PENDING" | "PAID" | "FULFILLED" | "CANCELLED";
  /** Latest payment's status as recorded, or null when the order was arranged directly. */
  payment: string | null;
  items: { key: string; name: string; code: string; image: string | null; colors: string }[];
};

const STATUS_LABEL: Record<OrderRow["status"], string> = {
  PENDING: "Pending",
  PAID: "Paid",
  FULFILLED: "Fulfilled",
  CANCELLED: "Cancelled"
};

const STATUS_TONE: Record<OrderRow["status"], string> = {
  PENDING: "bg-[#FFF3DC] text-[#8A5A00]",
  PAID: "bg-[#DFF3E4] text-[#1d6b3a]",
  FULFILLED: "bg-[#DFF3E4] text-[#1d6b3a]",
  CANCELLED: "bg-ink/10 text-stone"
};

function Thumb({ item, size, round }: { item: OrderRow["items"][number]; size: number; round?: boolean }) {
  return (
    <span
      className={clsx("grid flex-none place-items-center overflow-hidden bg-bone-dim ring-2 ring-white", round ? "rounded-full" : "rounded-[0.75rem]")}
      style={{ width: size, height: size }}
      title={item.name}
    >
      {item.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/api/product-image/${item.image}?size=thumb`} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
      ) : (
        <Swatch colors={item.colors} size={Math.round(size * 0.9)} beads={14} label="" />
      )}
    </span>
  );
}

function paymentTone(p: string) {
  if (/PEND|INIT/i.test(p)) return "text-[#8A5A00]";
  if (/SUCC|PAID|COMPLETE|CAPTURE/i.test(p)) return "text-[#1d6b3a]";
  return "text-stone";
}

function Track({ status }: { status: OrderRow["status"] }) {
  if (status === "CANCELLED") return null;
  const steps = [
    { label: "Placed", done: true },
    { label: "Paid", done: status === "PAID" || status === "FULFILLED" },
    { label: "Fulfilled", done: status === "FULFILLED" }
  ];
  return (
    <ol aria-label="Order progress" className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.8125rem]">
      {steps.map((s, i) => (
        <li key={s.label} className="flex items-center gap-2">
          {i > 0 && <span aria-hidden="true" className={clsx("h-px w-5 sm:w-8", s.done ? "bg-brand" : "bg-ink/20")} />}
          <span className={clsx("inline-flex items-center gap-1.5", s.done ? "font-medium text-ink" : "text-stone")}>
            <span aria-hidden="true" className={clsx("h-2.5 w-2.5 rounded-full", s.done ? "bg-brand" : "border-[1.5px] border-ink/30")} />
            {s.label}
            <span className="sr-only">{s.done ? " (done)" : " (not yet)"}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

/** The person's orders as cards, with a search over order number, piece and status. */
export function OrdersList({ orders }: { orders: OrderRow[] }) {
  const [q, setQ] = useState("");
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase().replace(/^#/, "");
    if (!needle) return orders;
    return orders.filter((o) =>
      [o.id, o.number, STATUS_LABEL[o.status], o.payment ?? "", o.dateLabel, ...o.items.flatMap((i) => [i.name, i.code])]
        .join(" ")
        .toLowerCase()
        .includes(needle)
    );
  }, [orders, q]);

  return (
    <div>
      <div className="relative w-full sm:max-w-[22rem]">
        <label htmlFor="order-search" className="sr-only">Search orders</label>
        <AIcon name="search" size={19} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-stone" />
        <input
          id="order-search"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search orders..."
          autoComplete="off"
          className="min-h-[48px] w-full rounded-[0.875rem] border border-ink/15 bg-white pl-11 pr-4 text-base text-ink placeholder:text-stone transition-colors hover:border-ink/30 focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15 sm:text-[0.9375rem]"
        />
      </div>

      <p aria-live="polite" className="sr-only">
        {shown.length} {shown.length === 1 ? "order" : "orders"} shown
      </p>

      {shown.length === 0 ? (
        <p className={`${ACARD} mt-4 px-5 py-8 text-center text-stone`}>No orders match &ldquo;{q}&rdquo;.</p>
      ) : (
        <ul className="mt-4 space-y-4">
          {shown.map((o) => {
            const first = o.items[0];
            const rest = o.items.slice(0, 5);
            const more = o.items.length - rest.length;
            return (
              <li key={o.id} className={`${ACARD} p-4 sm:p-5`}>
                <div className="grid gap-x-5 gap-y-3 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
                  {first && (
                    <div className="hidden sm:block">
                      <Thumb item={first} size={112} />
                    </div>
                  )}
                  <div className="min-w-0">
                    <h2 className="[overflow-wrap:anywhere] font-display lining-nums text-[1.25rem] font-semibold leading-tight text-ink sm:text-[1.4rem]">
                      Order: {o.number}
                    </h2>
                    <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[0.9375rem] text-stone">
                      <span className="inline-flex items-center gap-1.5">
                        <AIcon name="calendar" size={17} />
                        {o.dateLabel}
                      </span>
                      <span aria-hidden="true" className="h-4 w-px bg-ink/20" />
                      <span className={clsx("inline-flex items-center rounded-full px-3 py-1 text-[0.8125rem] font-medium", STATUS_TONE[o.status])}>
                        {STATUS_LABEL[o.status]}
                      </span>
                    </p>
                    {o.items.length > 0 && (
                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        {first && (
                          <span className="sm:hidden">
                            <Thumb item={first} size={44} round />
                          </span>
                        )}
                        <span className="hidden items-center gap-1.5 sm:flex">
                          {rest.map((it) => (
                            <Thumb key={it.key} item={it} size={40} round />
                          ))}
                          {more > 0 && (
                            <span className="grid h-10 w-10 place-items-center rounded-full bg-bone-dim text-[0.8125rem] font-medium text-ink ring-2 ring-white">+{more}</span>
                          )}
                        </span>
                        <span className="min-w-0 text-[0.875rem] text-stone [overflow-wrap:anywhere]">
                          {o.items.length === 1 ? first?.name : `${first?.name} and ${o.items.length - 1} more`}
                        </span>
                      </div>
                    )}
                    <Track status={o.status} />
                  </div>

                  <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 sm:flex-col sm:items-end sm:justify-between">
                    <div className="sm:text-right">
                      <p className="font-display lining-nums text-[1.5rem] font-semibold tabular-nums leading-none text-ink">{o.totalLabel}</p>
                      {o.payment && (
                        <p className={clsx("mt-1.5 inline-flex items-center gap-1.5 text-[0.8125rem] font-medium uppercase tracking-wide", paymentTone(o.payment))}>
                          <AIcon name="clock" size={15} />
                          {o.payment}
                          <span className="sr-only"> payment</span>
                        </p>
                      )}
                    </div>
                    <Link href={`/account/orders/${o.id}`} className={`${PILL_OUTLINE} !min-h-[42px]`}>
                      View Details
                      <AIcon name="chevron" size={15} />
                      <span className="sr-only"> for order {o.number}</span>
                    </Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
