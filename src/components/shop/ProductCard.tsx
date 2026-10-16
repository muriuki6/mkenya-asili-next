import Link from "next/link";
import { Swatch } from "@/components/ui/Swatch";
import { formatUSD, formatKes, usdToKes } from "@/lib/money";

export type ShopCardItem = {
  code: string;
  designName: string;
  designSlug: string;
  designColors: string;
  artisanName: string;
  communityName: string;
  editionNumber: number;
  editionSize: number;
  priceUSD: number;
  stock: number;
  collection: string;
};

/** A collection item, led by a real bracelet photograph and its exact swatch. */
export function ProductCard({ item, priorityLabel }: { item: ShopCardItem; priorityLabel?: boolean }) {
  return (
    <Link href={`/shop/${item.code}`} className="group flex flex-col">
      <div className="media relative aspect-[5/4] bg-bone-dim">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/img/NFC%20bracelet.jpg"
          alt="Hand-strung Kenyan bead bracelet with an NFC tag"
          loading={priorityLabel ? "eager" : "lazy"}
          decoding="async"
          className="h-full w-full object-cover object-center transition-transform duration-[900ms] ease-editorial group-hover:scale-[1.035]"
        />
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-ink/75 via-ink/25 to-transparent p-4 pt-12">
          <span className="font-mono text-[0.625rem] uppercase tracking-[0.14em] text-bone/80">Collection photograph</span>
          <span className="grid h-[4.25rem] w-[4.25rem] flex-none place-items-center rounded-full border border-bone/70 bg-bone shadow-lg">
            <Swatch colors={item.designColors} size={54} beads={20} />
          </span>
        </div>
        <span className="absolute left-3 top-3 rounded-full bg-bone/95 px-3 py-1.5 font-mono text-label tabular-nums text-ink">
          {String(item.stock).padStart(2, "0")}/01
        </span>
        <span className="absolute right-3 top-3 rounded-full bg-ink/70 px-3 py-1.5 font-mono text-label uppercase tracking-wider text-bone">
          {item.stock === 0 ? "Sold out" : item.stock === 1 ? "Only 1 left" : `Only ${item.stock} left`}
        </span>
      </div>

      <div className="mt-4 flex flex-1 flex-col border-b border-ink/12 pb-4">
        <p className="font-mono text-label uppercase tracking-wider text-brand">{item.communityName}</p>
        <h3 className="mt-2 font-display text-[1.3rem] leading-tight text-ink transition-colors duration-200 group-hover:text-brand">
          {item.designName}
        </h3>
        <p className="mt-1.5 text-[0.875rem] text-stone">Made by {item.artisanName}</p>

        <div className="mt-5 flex items-baseline justify-between gap-3">
          <span className="font-display text-[1.2rem] font-medium tabular-nums text-ink">
            {formatUSD(item.priceUSD)}
          </span>
          <span className="font-mono text-meta tabular-nums text-stone">{formatKes(usdToKes(item.priceUSD))}</span>
        </div>
        <span className="mt-3 inline-flex items-center gap-2 font-mono text-label uppercase tracking-wider text-brand">
          View bracelet <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span>
          <span className="sr-only">, item {item.code}{priorityLabel ? ", one of the newest pieces" : ""}</span>
        </span>
      </div>
    </Link>
  );
}
