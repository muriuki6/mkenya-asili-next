import Link from "next/link";
import { Swatch } from "@/components/ui/Swatch";
import AddToCartButton from "@/components/shop/AddToCartButton";
import { formatUSD, formatKes, usdToKes } from "@/lib/money";

export type ShopCardItem = {
  id: string;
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

/** A collection item: its primary photograph when it has one, otherwise its drawn colourway. */
export function ProductCard({ item, priorityLabel, image, motion = true }: { item: ShopCardItem; priorityLabel?: boolean; image?: { id: string; alt: string } | null; motion?: boolean }) {
  return (
    <article className="flex flex-col">
      <Link href={`/shop/${item.code}`} className={`group -m-2 flex flex-col rounded-[14px] p-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${motion ? "transition-[transform,box-shadow,background-color] duration-300 ease-editorial hover:-translate-y-1 hover:bg-bone hover:shadow-[0_22px_40px_-28px_rgb(20_18_15/0.55)] motion-reduce:transition-none motion-reduce:hover:translate-y-0" : ""}`}>
        <div className="media relative aspect-[5/4] overflow-hidden rounded-[10px] bg-bone-dim">
          {image ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/product-image/${image.id}?size=thumb`}
                alt={image.alt}
                loading={priorityLabel ? "eager" : "lazy"}
                decoding="async"
                className={`h-full w-full object-cover object-center ${motion ? "transition-transform duration-[900ms] ease-editorial group-hover:scale-[1.035]" : ""}`}
              />
              <span className="absolute bottom-3 right-3 grid h-[4.25rem] w-[4.25rem] flex-none place-items-center rounded-full border border-bone/70 bg-bone shadow-lg">
                <Swatch colors={item.designColors} size={54} beads={20} />
              </span>
            </>
          ) : (
            <div className="grid h-full w-full place-items-center">
              <Swatch colors={item.designColors} size={150} beads={30} label={`Colourway of ${item.designName}`} />
            </div>
          )}
          <span className="absolute left-3 top-3 rounded-full bg-bone/95 px-3 py-1.5 font-mono text-label tabular-nums text-ink">
            {String(item.stock).padStart(2, "0")}/01
          </span>
          <span className="absolute right-3 top-3 rounded-full bg-ink/70 px-3 py-1.5 font-mono text-label uppercase tracking-wider text-bone">
            {item.stock === 0 ? "Sold out" : item.stock === 1 ? "Only 1 left" : `Only ${item.stock} left`}
          </span>
        </div>

        <div className="mt-4 flex flex-1 flex-col border-b border-ink/12 pb-4">
          <p className="font-mono text-label uppercase tracking-wider text-brand">{item.communityName}</p>
          <h3 className={`mt-2 font-display text-[1.3rem] leading-tight text-ink ${motion ? "transition-colors duration-200 group-hover:text-brand" : ""}`}>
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
            View bracelet <span aria-hidden="true" className={motion ? "transition-transform group-hover:translate-x-1" : ""}>→</span>
            <span className="sr-only">, item {item.code}{priorityLabel ? ", one of the newest pieces" : ""}</span>
          </span>
        </div>
      </Link>
      <div className="mt-3 px-2">
        <AddToCartButton braceletId={item.id} disabled={item.stock <= 0} />
      </div>
    </article>
  );
}
