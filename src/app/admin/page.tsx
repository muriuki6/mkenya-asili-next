import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getAdminDashboardStats } from "@/lib/queries/admin";
import { Chip } from "@/components/ui/SectionHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatUSD, formatKes, usdToKes, formatDate } from "@/lib/money";
import { requirePermission } from "@/lib/admin/actor";
import { can } from "@/lib/admin/permissions";
import { photo } from "@/lib/media";
import { Swatch } from "@/components/ui/Swatch";

export const metadata: Metadata = { title: "Admin dashboard" };

const STATUS_TONE = { PENDING: "ink", PAID: "brand", FULFILLED: "neutral", CANCELLED: "danger" } as const;

/**
 * Eight metric cards, one white paper each. Only the indicator dot changes
 * tone — green for the healthy counts, ochre for the two that need
 * attention (low stock, communities still to come), red for none, because
 * nothing here is currently failing. A screen of metrics must read as one
 * system, not a swatch chart.
 */
const metrics = [
  ["Users", "userCount", "01", "stone"],
  ["Orders", "orderCount", "02", "success"],
  ["Revenue · USD", "revenueUSD", "03", "stone"],
  ["Revenue · KES", "revenueKES", "04", "success"],
  ["Pieces in stock", "inStock", "05", "success"],
  ["Low-stock designs", "lowStockDesignCount", "06", "ink"],
  ["Artisans", "artisanCount", "07", "success"],
  ["Communities", "communityCount", "08", "ink"]
] as const;

const INDICATOR = {
  stone: "bg-stone/45",
  success: "bg-success",
  ink: "bg-brand-deep"
} as const;

export default async function AdminDashboardPage({ searchParams }: { searchParams: { range?: string } }) {
  const days = ({ "7": 7, "30": 30, "90": 90 } as Record<string, number>)[searchParams.range ?? ""];
  const actor = await requirePermission("dashboard.view", "/admin/");
  const s = await getAdminDashboardStats(days);
  const craft = photo("craft-bracelet");
  const landscape = photo("hero-savanna");
  const now = new Date();
  const nairobiHour = Number(new Intl.DateTimeFormat("en-KE", { timeZone: "Africa/Nairobi", hour: "numeric", hour12: false }).format(now));
  const greeting = nairobiHour < 12 ? "morning" : nairobiHour < 17 ? "afternoon" : "evening";
  const localDate = new Intl.DateTimeFormat("en-KE", { timeZone: "Africa/Nairobi", weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(now);

  return (
    <div className="admin-dashboard mx-auto max-w-[1440px]">
      <section className="admin-welcome grain relative isolate overflow-hidden rounded-xl bg-primary text-bone">
        <Image src={landscape.src} alt={landscape.alt} fill priority sizes="(max-width: 768px) 100vw, 50vw" className="-z-20 object-cover opacity-25" />
        {/* Deep green laid over the photograph: this is the brand's
            photographic treatment, and it is what keeps the panel on the
            tokens instead of drifting into its own dark green. */}
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-deep via-primary/90 to-primary/25" />
        <div className="relative grid gap-8 p-6 sm:p-10 lg:min-h-[340px] lg:grid-cols-[1fr] lg:items-end">
          <div className="relative z-10 max-w-[68%] max-lg:max-w-2xl">
            <p className="font-mono text-[0.65rem] uppercase tracking-[0.22em] text-brand-tint">Mkenya Asili · Studio desk</p>
            <h1 className="mt-4 max-w-2xl font-display text-5xl leading-[.98] text-bone sm:text-6xl">Good {greeting},<br/><span className="text-brand-tint">{actor.user.name.trim().split(/\s+/)[0]}.</span></h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-bone/75">Everything happening across the people, craft and commerce of Mkenya Asili.</p>
            <p className="mt-5 font-mono text-[0.66rem] uppercase tracking-[0.17em] text-bone/55">{localDate}</p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              {can(actor.roles, "products.create") && <Link href="/admin/bracelets/new" className="admin-btn-inv">＋ Add a piece</Link>}
              {can(actor.roles, "content.create") && <Link href="/admin/content/new" className="admin-btn-inv-ghost">＋ Write a story</Link>}
              <Link href="/" className="inline-flex min-h-11 items-center px-3 text-sm text-bone/75 underline decoration-bone/30 underline-offset-4 transition hover:text-bone">Visit the store ↗</Link>
            </div>
          </div>
          <figure className="absolute right-[5%] top-[9%] z-0 hidden h-[82%] w-[28%] overflow-hidden rounded-lg border border-bone/25 shadow-[0_20px_42px_-22px_rgb(0_0_0/0.75)] lg:block"><Image src={craft.src} alt={craft.alt} fill sizes="(max-width: 1280px) 0px, 28vw" className="object-cover object-[52%_42%] transition duration-700 hover:scale-[1.035]"/><figcaption className="absolute inset-x-0 bottom-0 admin-scrim px-4 pb-4 pt-10 font-mono text-[.55rem] uppercase tracking-[.14em] text-bone/80">Beadwork in progress · Kenya</figcaption></figure>
        </div>
      </section>

      <section className="mt-8" aria-label="Platform overview">
        <div className="mb-3 flex items-end justify-between"><div><p className="eyebrow">At a glance</p><h2 className="mt-1 font-display text-2xl">The work, today</h2></div><nav aria-label="Period for orders and revenue" className="flex items-center gap-1 font-mono text-[0.62rem] uppercase tracking-wider">
          {([["", "All time"], ["7", "7 days"], ["30", "30 days"], ["90", "90 days"]] as const).map(([k, lbl]) => (
            <Link key={k} href={k ? `/admin?range=${k}` : "/admin"} aria-current={(searchParams.range ?? "") === k ? "true" : undefined} className={`rounded-full px-2.5 py-1 ${(searchParams.range ?? "") === k ? "bg-brand-deep text-bone" : "text-stone hover:text-ink"}`}>{lbl}</Link>
          ))}
        </nav></div>
        <dl className="grid grid-cols-2 gap-x-3 gap-y-2 sm:grid-cols-4 2xl:grid-cols-8">
          {metrics.map(([label, key, number, tone]) => <div key={key} className="admin-metric admin-card group p-4 transition duration-200 hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-[0_12px_30px_-22px_rgb(0_0_0/0.35)]">
            <div className="flex items-center justify-between"><span className="font-mono text-[0.59rem] tracking-[0.16em] text-stone">{number}</span><span className={`h-1.5 w-1.5 rounded-full transition group-hover:scale-125 ${INDICATOR[tone]}`} /></div>
            <dd className={`mt-3 whitespace-nowrap font-display leading-none tabular-nums text-ink ${key.startsWith("revenue") ? "text-[1.35rem]" : "text-[1.8rem]"}`}>{key === "revenueUSD" ? formatUSD(s.revenueUSD) : key === "revenueKES" ? formatKes(usdToKes(s.revenueUSD)) : s[key]}</dd><dt className="mt-2 text-xs text-stone">{label}</dt>
          </div>)}
        </dl>
      </section>

      <section className="admin-order-chart mt-7 overflow-hidden rounded-xl bg-dark text-bone" aria-label="Accepted order activity over six months">
        <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(200px,.8fr)_2fr] lg:items-center">
          <div><p className="font-mono text-[.6rem] uppercase tracking-[.19em] text-brand-tint">Commerce · Six months</p><h2 className="mt-2 font-display text-3xl text-bone">Order activity</h2><p className="mt-2 max-w-xs text-xs leading-relaxed text-bone/55">Accepted orders, month by month. Pending and cancelled orders are excluded.</p><p className="mt-5 font-display text-4xl tabular-nums text-bone">{s.orderActivity.reduce((sum, month) => sum + month.count, 0)}</p><p className="text-[.62rem] uppercase tracking-wider text-bone/50">accepted in this period</p></div>
          {s.orderActivity.some((month) => month.count > 0) ? <div className="grid h-40 grid-cols-6 items-end gap-2 border-b border-bone/15 pb-2 sm:gap-4">{(() => { const max = Math.max(...s.orderActivity.map((month) => month.count)); return s.orderActivity.map((month) => <div key={month.key} className="flex h-full flex-col items-center justify-end gap-2"><span className="font-mono text-[.58rem] tabular-nums text-bone/70">{month.count || "·"}</span><div className="flex w-full flex-1 items-end"><div className="w-full rounded-t-sm bg-gradient-to-t from-primary to-brand-lift transition-all duration-500 hover:brightness-110" style={{ height: `${Math.max(3, month.count / max * 100)}%` }} title={`${month.label}: ${month.count} accepted orders`} /></div><span className="font-mono text-[.58rem] uppercase tracking-wider text-bone/50">{month.label}</span></div>); })()}</div> : <div className="grid min-h-32 place-items-center rounded-lg border border-dashed border-bone/15 px-5 text-center text-sm text-bone/55">No accepted orders in this period.</div>}
        </div>
      </section>

      <div className="mt-8 grid gap-5 xl:grid-cols-[1.4fr_.72fr]">
<section className="admin-card p-5 sm:p-6" aria-label="Recent orders">
          <div className="flex items-end justify-between gap-3 border-b border-line pb-4"><div><p className="eyebrow">Commerce</p><h2 className="mt-1 font-display text-2xl">Recent orders</h2></div><Link href="/admin/orders" className="text-xs text-brand underline underline-offset-4">All orders ↗</Link></div>
          {s.recentOrders.length === 0 ? <div className="pt-5"><EmptyState title="No orders yet" body="Orders appear here as soon as one is placed." /></div> : <ul className="divide-y divide-line">{s.recentOrders.map((o) => <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-4 transition-colors hover:bg-ivory/60">
            <div className="flex min-w-0 items-center gap-3"><div className="grid h-12 w-12 shrink-0 place-items-center rounded-md bg-ivory-deep">{o.productVisual ? <Swatch colors={o.productVisual.colors} size={39} beads={16} label={`${o.productVisual.designName} colourway`} /> : <span className="font-display text-lg text-brand" aria-hidden="true">◈</span>}</div><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><Link href={`/admin/orders/${o.id}`} className="font-mono text-xs text-brand hover:underline">#{o.id.slice(0,8)}</Link><Chip tone={STATUS_TONE[o.status as keyof typeof STATUS_TONE] ?? "neutral"}>{o.status}</Chip></div><p className="mt-1 truncate text-sm">{o.customerName}</p><p className="text-xs text-stone">{formatDate(o.createdAt)}{o.productVisual ? ` · ${o.productVisual.designName}` : ""}</p></div></div>
            <span className="font-display text-lg tabular-nums">{o.currency === "USD" ? formatUSD(o.totalAmount) : formatKes(o.totalAmount)}</span>
          </li>)}</ul>}
        </section>
        <aside className="relative min-h-[270px] overflow-hidden rounded-lg bg-dark text-bone">
          <Image src={craft.src} alt={craft.alt} fill sizes="(max-width: 1280px) 100vw, 35vw" className="object-cover opacity-55 transition duration-700 hover:scale-[1.03]" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/95 via-ink/25 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6"><p className="font-mono text-[0.62rem] uppercase tracking-[0.18em] text-brand-tint">Craft in motion</p><h2 className="mt-2 max-w-xs font-display text-3xl leading-tight text-bone">Every piece carries a place and a person.</h2><div className="mt-4 grid grid-cols-2 gap-2">{can(actor.roles, "products.create") && <Link href="/admin/bracelets/new" className="rounded-md border border-bone/20 bg-ink/25 px-3 py-2 text-xs text-bone backdrop-blur-sm transition hover:bg-bone/15">＋ Piece</Link>}{can(actor.roles, "content.create") && <Link href="/admin/content/new" className="rounded-md border border-bone/20 bg-ink/25 px-3 py-2 text-xs text-bone backdrop-blur-sm transition hover:bg-bone/15">＋ Story</Link>}{can(actor.roles, "artisans.manage") && <Link href="/admin/artisans/new" className="rounded-md border border-bone/20 bg-ink/25 px-3 py-2 text-xs text-bone backdrop-blur-sm transition hover:bg-bone/15">＋ Artisan</Link>}{can(actor.roles, "communities.manage") && <Link href="/admin/communities/new" className="rounded-md border border-bone/20 bg-ink/25 px-3 py-2 text-xs text-bone backdrop-blur-sm transition hover:bg-bone/15">＋ Community</Link>}</div></div>
        </aside>
      </div>
      <section className="admin-featured-pieces admin-card mt-8 overflow-hidden">
        <div className="flex flex-wrap items-end justify-between gap-4 px-5 pb-4 pt-5 sm:px-7"><div><p className="eyebrow">From the catalogue</p><h2 className="mt-1 font-display text-3xl">Pieces with a story</h2></div><Link href="/admin/designs" className="text-xs text-brand underline underline-offset-4">Open all designs ↗</Link></div>
        {s.featuredDesigns.length ? <div className="grid border-t border-line sm:grid-cols-2 xl:grid-cols-4">{s.featuredDesigns.map((d) => <Link key={d.id} href={`/admin/designs/${d.id}/edit`} className="group relative flex min-h-44 items-center gap-4 overflow-hidden border-b border-line px-5 py-5 transition-colors hover:bg-ivory/60 sm:min-h-48 sm:border-r sm:px-6"><span className="absolute -right-4 -top-8 font-display text-[8rem] leading-none text-ivory-deep transition-transform duration-500 group-hover:rotate-6 group-hover:scale-110" aria-hidden="true">◌</span><Swatch colors={d.colors} size={82} beads={28} label={`${d.name} actual colourway`} className="relative z-10 transition-transform duration-300 group-hover:scale-105"/><span className="relative z-10 min-w-0"><span className="block font-display text-xl leading-tight">{d.name}</span><span className="mt-1 block text-xs text-stone">{d.category} · {d.communityName}</span><span className="mt-3 flex items-center gap-2 text-[0.68rem]"><i className={`h-1.5 w-1.5 rounded-full not-italic ${d.stock <= d.threshold ? "bg-brand-deep" : "bg-success"}`} />{d.stock} in stock</span>{d.priceUSD !== null && <span className="mt-1 block font-mono text-xs text-ink">{formatUSD(d.priceUSD)} · {formatKes(usdToKes(d.priceUSD))}</span>}</span></Link>)}</div> : <div className="border-t border-line px-6 py-10 text-center text-sm text-stone">No designs have been added yet.</div>}
      </section>

      <section className="mt-7 grid gap-3 sm:grid-cols-3">
        {[["People", "Artisans and the communities behind each tradition.", "/admin/artisans", "Meet the makers", "person-woman"], ["Places", "The living communities represented across the catalogue.", "/admin/communities", "Explore communities", "comm-samburu"], ["Stories", "Editorial work that carries context beyond the object.", "/admin/content", "Open the journal", "place-lamu"]].map(([eyebrow, description, href, link, img]) => { const p = photo(img); return <Link key={eyebrow} href={href} className="admin-card admin-card-lift grid grid-cols-[88px_1fr] gap-4 p-3"><div className="media media-zoom h-24 rounded-md"><Image src={p.src} alt={p.alt} width={p.width} height={p.height} sizes="88px" className="object-cover" /></div><div className="py-1"><p className="font-mono text-[0.58rem] uppercase tracking-widest text-stone">{eyebrow}</p><p className="mt-1 text-sm leading-snug">{description}</p><span className="mt-2 block text-xs text-brand underline underline-offset-4">{link} ↗</span></div></Link>})}
      </section>
    </div>
  );
}
