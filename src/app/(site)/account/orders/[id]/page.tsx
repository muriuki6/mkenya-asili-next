import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import clsx from "clsx";
import { requireUser } from "@/lib/guard";
import { db } from "@/db/client";
import { orders, orderItems, bracelets, designs, payments, artisanProfiles, communities } from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { Container } from "@/components/ui/Container";
import { Swatch } from "@/components/ui/Swatch";
import { formatMoney, formatDate } from "@/lib/money";
import { getPrimaryImagesBySlug } from "@/lib/queries/design-images";
import { PaymentPanel } from "@/components/account/PaymentPanel";
import { AIcon, PILL_SOLID } from "@/components/account/AccountBits";
import {
  BackLink,
  DocMark,
  EditionPill,
  InfoMark,
  OneOffPill,
  SecureNote,
  SummaryCard,
  TitleBlock,
  TruckMark,
  VerifiedPill
} from "@/components/shop/OrderBits";

export const metadata: Metadata = { title: "Order Details | Mkenya Asili" };

const STATUS_LABEL: Record<string, string> = { PENDING: "Pending", PAID: "Paid", FULFILLED: "Fulfilled", CANCELLED: "Cancelled" };
const METHOD_LABEL: Record<string, string> = { MPESA: "M-Pesa", CARD: "Card" };

type Step = { label: string; sub: string; state: "done" | "current" | "todo" | "cancelled" };

export default async function OrderDetailPage({ params }: { params: { id: string } }) {
  const user = await requireUser(`/account/orders/${params.id}`);
  const [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.id, params.id), eq(orders.userId, user.id)))
    .limit(1);

  if (!order) notFound();

  const items = await db
    .select({
      id: orderItems.id,
      braceletId: orderItems.braceletId,
      unitPrice: orderItems.unitPrice,
      designName: designs.name,
      designSlug: designs.slug,
      designColors: designs.colors,
      braceletCode: bracelets.code,
      editionNumber: bracelets.editionNumber,
      editionSize: bracelets.editionSize,
      artisanName: artisanProfiles.name,
      communityName: communities.name
    })
    .from(orderItems)
    .innerJoin(bracelets, eq(orderItems.braceletId, bracelets.id))
    .innerJoin(designs, eq(bracelets.designId, designs.id))
    .innerJoin(artisanProfiles, eq(bracelets.artisanId, artisanProfiles.id))
    .innerJoin(communities, eq(bracelets.communityId, communities.id))
    .where(eq(orderItems.orderId, order.id));

  const [pay] = await db.select().from(payments).where(eq(payments.orderId, order.id)).orderBy(desc(payments.createdAt)).limit(1);
  const images = await getPrimaryImagesBySlug(Array.from(new Set(items.map((i) => i.designSlug))));

  const money = (n: number) => formatMoney(n, order.currency);
  const itemsTotal = items.reduce((n, i) => n + i.unitPrice, 0);
  const subtotal = order.subtotalAmount ?? itemsTotal;
  const paid = order.status === "PAID" || order.status === "FULFILLED";
  const fulfilled = order.status === "FULFILLED";
  const cancelled = order.status === "CANCELLED";
  const methodText = pay ? `${pay.method ? (METHOD_LABEL[pay.method] ?? pay.method) : ""}`.trim() : "";

  // Every state below is the order's own: its status, and when the payment was recorded.
  const steps: Step[] = cancelled
    ? [
        { label: "Order Placed", sub: formatDate(order.createdAt), state: "done" },
        { label: "Cancelled", sub: "No further steps", state: "cancelled" }
      ]
    : [
        { label: "Order Placed", sub: formatDate(order.createdAt), state: "done" },
        {
          label: "Payment Confirmed",
          sub: paid ? (pay ? formatDate(pay.updatedAt) : "Arranged directly") : "Pending",
          state: paid ? "done" : "current"
        },
        { label: "Processing", sub: fulfilled ? "Done" : paid ? "In progress" : "Pending", state: fulfilled ? "done" : paid ? "current" : "todo" },
        { label: "Fulfilled", sub: fulfilled ? "Done" : "Pending", state: fulfilled ? "done" : "todo" }
      ];

  const events: { label: string; detail: string }[] = [
    { label: "Order placed", detail: formatDate(order.createdAt) }
  ];
  if (pay) {
    events.push({
      label: paid ? "Payment received" : "Payment " + (pay.status ? pay.status.toLowerCase().replace(/_/g, " ") : "recorded"),
      detail: [formatDate(pay.updatedAt), methodText, pay.receipt ? `Receipt ${pay.receipt}` : ""].filter(Boolean).join(" · ")
    });
  }
  if (fulfilled) events.push({ label: "Order fulfilled", detail: "Marked as fulfilled" });
  if (cancelled) events.push({ label: "Order cancelled", detail: "Marked as cancelled" });

  const shippingValue =
    order.shippingAmount > 0 ? money(order.shippingAmount) : order.shippingMethodName ? "Free" : "Included";

  return (
    <Container className="pb-16 pt-3 sm:pt-5">
      <BackLink href="/account/orders">Back to Orders</BackLink>
      <div className="mt-2">
        <TitleBlock
          icon={<DocMark size={32} />}
          title="Order Details"
          lede={
            <>
              Order #{order.id.slice(0, 8)} <span aria-hidden="true">&middot;</span> placed on {formatDate(order.createdAt)}
            </>
          }
        />
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-8">
        <div className="min-w-0 space-y-5">
          {pay && (
            <PaymentPanel
              orderId={order.id}
              initial={{ orderStatus: order.status, paymentStatus: pay.status, method: pay.method, receipt: pay.receipt, failure: pay.failureReason }}
            />
          )}

          {/* ── Where the order is ── */}
          <section aria-label="Order status" className="rounded-[1.5rem] bg-white px-3 py-5 ring-1 ring-brand/10 shadow-[0_22px_48px_-34px_rgb(var(--hair-rgb)/0.5)] sm:px-6">
            <ol className={clsx("grid gap-y-5", steps.length === 4 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-2")}>
              {steps.map((s, i) => {
                const last = i === steps.length - 1;
                const nextDone = !last && s.state === "done" && steps[i + 1].state !== "todo";
                return (
                  <li key={s.label} className="relative flex min-w-0 flex-col items-center px-1 text-center" aria-current={s.state === "current" ? "step" : undefined}>
                    {!last && (
                      <span
                        aria-hidden="true"
                        className={clsx(
                          "absolute left-[calc(50%+1.5rem)] right-[calc(-50%+1.5rem)] top-[1.125rem] hidden h-[2px] sm:block",
                          nextDone ? "bg-brand" : "bg-ink/15"
                        )}
                      />
                    )}
                    <span
                      aria-hidden="true"
                      className={clsx(
                        "relative z-10 grid h-9 w-9 place-items-center rounded-full",
                        s.state === "todo" && "border-2 border-ink/20 bg-white text-ink/35",
                        (s.state === "done" || s.state === "current") && "bg-brand text-bone",
                        s.state === "cancelled" && "bg-ink/70 text-bone"
                      )}
                    >
                      {s.state === "current" && i >= 2 ? (
                        <TruckMark size={18} />
                      ) : s.state === "cancelled" ? (
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
                      ) : s.state === "current" ? (
                        <AIcon name="clock" size={18} />
                      ) : (
                        <AIcon name="check" size={18} strokeWidth={2.6} />
                      )}
                    </span>
                    <span className="mt-2 text-[0.9375rem] font-medium leading-tight text-ink">{s.label}</span>
                    <span className="mt-0.5 text-[0.8125rem] leading-snug text-stone">{s.sub}</span>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* ── The pieces, the progress and the items ── */}
          <section aria-label="What was ordered" className="rounded-[1.5rem] bg-white p-4 ring-1 ring-brand/10 shadow-[0_22px_48px_-34px_rgb(var(--hair-rgb)/0.5)] sm:p-5">
            <ul className="divide-y divide-ink/10">
              {items.map((item) => {
                const photo = images.get(item.designSlug);
                return (
                  <li key={item.id} className="flex flex-col gap-4 py-4 first:pt-0 sm:flex-row sm:gap-5">
                    <Link
                      href={`/shop/${item.braceletCode}`}
                      tabIndex={-1}
                      aria-hidden="true"
                      className="block h-[10rem] w-full flex-none overflow-hidden rounded-2xl bg-bone-dim sm:h-[8.5rem] sm:w-[10.5rem]"
                    >
                      {photo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={`/api/product-image/${photo.id}?size=thumb`} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
                      ) : (
                        <span className="grid h-full w-full place-items-center">
                          <Swatch colors={item.designColors} size={80} beads={24} label={`Colourway of ${item.designName}`} />
                        </span>
                      )}
                    </Link>
                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 items-start justify-between gap-4">
                        <div className="min-w-0">
                          <EditionPill code={item.braceletCode} number={item.editionNumber} size={item.editionSize} />
                          <h2 className="mt-2 font-display text-[1.4rem] font-semibold leading-tight [overflow-wrap:anywhere]">
                            <Link href={`/shop/${item.braceletCode}`} className="hit-link text-ink transition-colors hover:text-brand">
                              {item.designName}
                            </Link>
                          </h2>
                          <p className="mt-1 text-[0.9375rem] text-ink/75 [overflow-wrap:anywhere]">
                            By {item.artisanName} &middot; {item.communityName}
                          </p>
                        </div>
                        <p className="flex-none text-right font-display text-[1.4rem] font-semibold leading-tight tabular-nums text-ink">
                          {money(item.unitPrice)}
                        </p>
                      </div>
                      <div className="mt-3">
                        <VerifiedPill />
                      </div>
                      <div className="mt-3">
                        <OneOffPill />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="mt-1 border-t border-ink/10 pt-4">
              <h2 className="flex items-center gap-2.5 font-display text-[1.2rem] font-semibold text-ink">
                <InfoMark size={22} />
                Order Progress
              </h2>
              <p className="mt-2 pl-0.5 font-mono text-[0.875rem] font-medium uppercase tracking-wider text-brand">
                {STATUS_LABEL[order.status] ?? order.status}
              </p>
              <ol className="mt-2 space-y-3">
                {events.map((e, i) => (
                  <li key={e.label} className="relative pl-7">
                    <span aria-hidden="true" className="absolute left-0 top-[0.4rem] h-3 w-3 rounded-full bg-brand" />
                    {i < events.length - 1 && <span aria-hidden="true" className="absolute left-[5px] top-[1.15rem] h-[calc(100%-0.4rem)] w-[2px] bg-brand/50" />}
                    <p className="text-[0.9375rem] font-medium leading-snug text-ink">{e.label}</p>
                    <p className="text-[0.875rem] leading-snug text-stone [overflow-wrap:anywhere]">{e.detail}</p>
                  </li>
                ))}
              </ol>
            </div>

            <div className="mt-4 border-t border-ink/10 pt-4">
              <h2 className="flex items-center gap-2.5 font-display text-[1.2rem] font-semibold text-ink">
                <AIcon name="list" size={22} />
                Items
              </h2>
              <ul className="mt-2 divide-y divide-ink/[0.08]">
                {items.map((item) => (
                  <li key={item.id} className="flex items-baseline justify-between gap-4 py-2.5">
                    <div className="min-w-0">
                      <p className="text-[1rem] font-medium text-ink [overflow-wrap:anywhere]">{item.designName}</p>
                      <p className="font-mono text-[0.8125rem] text-stone">{item.braceletCode}</p>
                    </div>
                    <p className="flex-none text-[1rem] tabular-nums text-ink">{money(item.unitPrice)}</p>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>

        {/* ── Summary ── */}
        <aside className="min-w-0 lg:sticky lg:top-28 lg:self-start">
          <SummaryCard
            lines={[
              { label: "Subtotal", value: money(subtotal) },
              {
                label: "Shipping",
                value: shippingValue,
                sub: order.shippingMethodName ?? undefined
              },
              ...(order.taxAmount > 0 ? [{ label: "Tax", value: money(order.taxAmount) }] : []),
              ...(order.discountAmount > 0
                ? [{ label: "Discount", value: `−${money(order.discountAmount)}`, sub: order.discountCode ?? undefined }]
                : [])
            ]}
            total={{ label: "Total", value: money(order.totalAmount) }}
          >
            <dl className="space-y-3 border-t border-ink/10 pt-4 text-[0.9375rem]">
              <div>
                <dt className="text-[0.8125rem] text-stone">Payment</dt>
                <dd className="font-medium text-ink">
                  {pay ? `${STATUS_LABEL[pay.status] ?? pay.status.charAt(0) + pay.status.slice(1).toLowerCase()}${methodText ? ` · ${methodText}` : ""}` : "Arranged directly"}
                </dd>
              </div>
              <div>
                <dt className="text-[0.8125rem] text-stone">Shipping to</dt>
                <dd className="text-ink">
                  {order.shippingName}
                  <br />
                  {order.shippingLine1}
                  <br />
                  {order.shippingCity}, {order.shippingCountry}
                </dd>
              </div>
            </dl>
            <Link href={order.status === "PENDING" ? "/cart" : "/shop"} className={PILL_SOLID + " !w-full !min-h-[3.25rem] !text-[1rem] !font-semibold"}>
              {order.status === "PENDING" ? "Go to your cart" : "Continue Shopping"}
              <AIcon name="arrow" size={18} />
            </Link>
            <SecureNote />
          </SummaryCard>
        </aside>
      </div>
    </Container>
  );
}
