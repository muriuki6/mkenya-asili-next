import Link from "next/link";
import type { ReactNode } from "react";
import { ProductImage } from "@/components/ui/ProductImage";
import type { PassportDocData } from "@/lib/passport-doc";
import { IconBook, IconLayers, IconPin, IconShield, IconHash, IconCalendar, IconSpark, IconStar } from "./icons";

/**
 * The bracelet passport, drawn from a PassportDocData. Used by the public page
 * and by the live preview in the admin editor, so both always match.
 * `interactive` turns the two buttons into plain tiles for the preview.
 */
export default function PassportCard({ d, interactive = true, className }: { d: PassportDocData; interactive?: boolean; className?: string }) {
  const base = `/story/${d.code}`;
  const details: { Icon: typeof IconLayers; k: string; v: string }[] = [
    { Icon: IconLayers, k: "Collection", v: d.collection },
    { Icon: IconPin, k: "Origin", v: d.origin },
    { Icon: IconShield, k: "Artisan", v: d.artisanName },
    { Icon: IconHash, k: "Community", v: d.community },
    { Icon: IconCalendar, k: "Created", v: d.created },
    { Icon: IconCalendar, k: "Activated", v: d.activated ?? "Not yet activated" }
  ];

  return (
    <div className={`mx-auto w-full max-w-[544px] ${className ?? ""}`}>
      <article className="relative overflow-hidden rounded-2xl bg-[#2b2726] shadow-2xl shadow-black/40" aria-label={`Passport for ${d.designName}`}>
        <span aria-hidden="true" className="absolute inset-y-0 left-0 z-10 w-2.5 bg-gradient-to-b from-[#b5121b] to-[#c2410c]" />

        {/* ── Red masthead ── */}
        <header className="sp-grad relative overflow-hidden px-6 pb-7 pt-8 pl-8 text-center">
          <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-orange-500/25" />
          <span className="relative mx-auto grid h-14 w-14 place-items-center rounded-full border-2 border-sp-gold/70 bg-sp-gold/15 text-sp-gold">
            <IconBook className="h-6 w-6" />
          </span>
          <p className="relative mt-4 text-[10px] font-semibold uppercase tracking-[0.3em] text-sp-gold">Made in Kenya</p>
          <p className="relative mt-1.5 font-display text-[24px] leading-tight text-white">Mkenya Asili</p>
          <p className="relative mt-1 text-[10.5px] font-medium uppercase tracking-[0.2em] text-white/80">Digital Bracelet Passport</p>
        </header>

        {/* ── The piece ── */}
        <div className="flex items-center gap-4 border-b border-white/10 py-4 pl-8 pr-6">
          <Thumb d={d} />
          <dl className="min-w-0">
            <Label>Design</Label>
            <dd className="mt-0.5 font-display text-[19px] leading-tight text-white">{d.designName}</dd>
            <Label className="mt-2">ID</Label>
            <dd className="mt-0.5 font-mono text-[14px] font-bold text-sp-gold">{d.code}</dd>
            <Label className="mt-2">Edition</Label>
            <dd className="mt-0.5 text-[15px] font-semibold text-white">{d.editionNumber} / {d.editionSize}</dd>
          </dl>
        </div>

        {/* ── Details ── */}
        <section className="border-b border-white/10 py-4 pl-8 pr-6" aria-label="Bracelet details">
          <Caption>Bracelet details</Caption>
          <dl className="mt-3 space-y-2">
            {details.map(({ Icon, k, v }) => (
              <div key={k} className="flex items-start gap-3">
                <Icon className="mt-[1px] h-4 w-4 flex-none text-sp-gold" />
                <dt className="w-[88px] flex-none text-[13px] text-gray-400">{k}</dt>
                <dd className="min-w-0 flex-1 text-[13px] font-semibold text-white">{v}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* ── Stories ── */}
        <section className="border-b border-white/10 py-4 pl-8 pr-6" aria-label="Stories unlocked">
          <Caption icon={<IconSpark className="h-3.5 w-3.5 text-sp-gold" />}>Stories unlocked</Caption>
          <ul className="mt-3 space-y-2">
            {d.stories.map((s) => (
              <li key={s.label} className="flex items-center justify-between gap-3">
                <span className={`text-[13px] ${s.unlocked ? "font-medium text-white" : "text-gray-500"}`}>{s.label}</span>
                <span className={`rounded-full px-2.5 py-[3px] text-[10px] font-semibold ${s.unlocked ? "bg-green-600 text-white" : "bg-white/10 text-gray-400"}`}>
                  {s.unlocked ? "Unlocked" : "Locked"}
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* ── Rewards ── */}
        <section className="py-4 pl-8 pr-6" aria-label="Rewards">
          <Caption icon={<IconStar className="h-3.5 w-3.5 text-sp-gold" />}>Rewards unlocked</Caption>
          <ul className="mt-3 space-y-2">
            {d.rewards.map((r) => (
              <li key={r.label} className="flex items-center justify-between gap-3">
                <span className={`text-[13px] ${r.state === "earned" ? "font-medium text-white" : r.state === "pending" ? "text-gray-500" : "text-gray-300"}`}>
                  {r.label} &mdash; {r.points} pts
                </span>
                {r.state && (
                  <span className={`rounded-full px-2.5 py-[3px] text-[10px] font-semibold ${r.state === "earned" ? "bg-amber-700 text-amber-50" : "bg-white/10 text-gray-400"}`}>
                    {r.state === "earned" ? "Earned" : "Pending"}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>

        {/* ── Machine-readable style footer ── */}
        <div className="bg-black/25 py-3.5 pl-8 pr-6 font-mono text-[9px] leading-relaxed tracking-[0.14em] text-gray-500" aria-hidden="true">
          <p className="break-all">{d.mrz[0]}</p>
          <p className="break-all">{d.mrz[1]}</p>
        </div>
      </article>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <Tile href={interactive ? `${base}/certificate` : undefined} label="View Certificate" icon={<IconShield className="h-[22px] w-[22px]" />} />
        <Tile href={interactive ? `${base}/rewards` : undefined} label="View Rewards" icon={<IconStar className="h-[22px] w-[22px]" />} />
      </div>

      <p className="mt-4 text-center text-[11px] leading-relaxed text-gray-500">
        This passport is unique to bracelet {d.code} &middot; Mkenya Asili {d.collection}
      </p>
    </div>
  );
}

function Label({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <dt className={`text-[9px] font-medium uppercase tracking-[0.14em] text-gray-500 ${className}`}>{children}</dt>;
}

function Caption({ children, icon }: { children: ReactNode; icon?: ReactNode }) {
  return (
    <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-gray-500">
      {icon}
      {children}
    </p>
  );
}

function Thumb({ d }: { d: PassportDocData }) {
  const cls = "h-[96px] w-[80px] flex-none rounded-xl border-2 border-white/25";
  return <ProductImage imageId={d.imageId} alt={`${d.designName} bracelet`} size="thumb" placeholderSize="sm" className={cls} />;
}

function Tile({ href, label, icon }: { href?: string; label: string; icon: ReactNode }) {
  const cls = "flex min-h-[96px] flex-col items-center justify-center gap-3 rounded-xl border border-white/10 bg-[#2b2726] px-3 py-5 text-center text-[13px] font-medium text-white";
  const inner = (
    <>
      <span className="text-sp-gold">{icon}</span>
      {label}
    </>
  );
  return href ? (
    <Link href={href} className={`${cls} transition-colors hover:bg-[#35302e]`}>{inner}</Link>
  ) : (
    <span className={cls}>{inner}</span>
  );
}
