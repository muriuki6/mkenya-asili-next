import Link from "next/link";
import { Swatch } from "@/components/ui/Swatch";
import { formatUSD, formatKES } from "@/lib/money";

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
  priceKES: number;
  collection: string;
};

/**
 * A piece in the collection.
 *
 * No card chrome: a grid of four identical bordered boxes is what makes a shop
 * look like a template. The pieces are separated by the grid itself, and the
 * drawing of the actual colourway stands in for photography — we do not have
 * consented photographs of the makers' work, and inventing them would break the
 * one rule this platform is built on.
 */
export function ProductCard({ item, priorityLabel }: { item: ShopCardItem; priorityLabel?: boolean }) {
  return (
    <Link href={`/shop/${item.code}`} className="group flex flex-col">
      <div className="media relative aspect-[4/5] bg-bone-dim">
        <span
          aria-hidden="true"
          className="absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          style={{ background: "radial-gradient(circle at 50% 45%, rgb(var(--bone-rgb)) 0%, transparent 68%)" }}
        />
        <div className="absolute inset-0 grid place-items-center p-8">
          <Swatch
            colors={item.designColors}
            size={168}
            beads={30}
            className="transition-transform duration-[900ms] ease-editorial group-hover:scale-[1.06]"
          />
        </div>

        <span className="absolute left-4 top-4 font-mono text-label tabular-nums text-stone">
          {String(item.editionNumber).padStart(2, "0")}
          <span className="text-stone-faint">/{item.editionSize}</span>
        </span>
        <span className="absolute right-4 top-4 font-mono text-label uppercase tracking-wider text-stone">
          {item.collection}
        </span>
      </div>

      <div className="mt-5 flex flex-1 flex-col">
        <p className="font-mono text-label uppercase tracking-wider text-moss">{item.communityName}</p>
        <h3 className="mt-2.5 font-display text-[1.25rem] leading-tight text-ink transition-colors duration-200 group-hover:text-moss">
          {item.designName}
        </h3>
        <p className="mt-1.5 text-[0.875rem] text-stone">Made by {item.artisanName}</p>

        <div className="mt-auto flex items-baseline justify-between gap-3 border-t border-ink/12 pt-3.5 [&:has(+p)]:mt-4">
          <span className="font-display text-[1.2rem] font-medium tabular-nums text-ink">
            {formatUSD(item.priceUSD)}
          </span>
          <span className="font-mono text-meta tabular-nums text-stone">{formatKES(item.priceKES)}</span>
        </div>
        <p className="mt-1.5 font-mono text-label tabular-nums tracking-wider text-stone-faint">
          {item.code}
          {priorityLabel && <span className="sr-only"> — one of the newest pieces</span>}
        </p>
      </div>
    </Link>
  );
}
