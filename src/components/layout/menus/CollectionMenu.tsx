"use client";

import Link from "next/link";
import { ProductImage } from "@/components/ui/ProductImage";
import { AIcon } from "@/components/account/AccountBits";
import type { HeaderCollection, HeaderPiece } from "@/lib/header-data";

/**
 * The Collection dropdown.
 *
 * Two columns. On the left, the ways into the shop as one list: the published
 * collections first (each with its own cover photograph), then the published
 * categories, up to seven rows, and a red "View All Products" button. On the
 * right, one photograph with an invitation and four short promises.
 *
 * Every destination is a URL the site already serves: collections are the
 * published ones (`/collections/[slug]`), categories are the published category
 * names the shop filters by (`/shop?category=`). The photograph on the right is
 * the first design photograph the shop has; with none uploaded yet it is the
 * site's own editorial photograph. Nothing is drawn to stand in for a piece.
 */

type Row = { key: string; label: string; href: string; imageId: string | null; hint: string };

const MAX_ROWS = 7;

const TRUST = [
  { src: "/img/ref/menu-trust-gem.webp", label: "Authentic Craftsmanship" },
  { src: "/img/ref/menu-trust-shield.webp", label: "Digitally Verified" },
  { src: "/img/ref/menu-trust-heart.webp", label: "Supports Communities" },
  { src: "/img/ref/menu-trust-kenya.webp", label: "Made in Kenya" }
];

export function CollectionMenu({
  collectionLinks,
  categories,
  pieces,
  onNavigate
}: {
  collectionLinks: HeaderCollection[];
  categories: string[];
  pieces: HeaderPiece[];
  onNavigate: () => void;
}) {
  const rows: Row[] = [
    ...collectionLinks.map((c) => ({
      key: `c-${c.slug}`,
      label: c.label,
      href: `/collections/${encodeURIComponent(c.slug)}`,
      imageId: c.coverImageId,
      hint: `Collection · ${c.pieceCount === 0 ? "none on sale" : `${c.pieceCount} ${c.pieceCount === 1 ? "piece" : "pieces"}`}`
    })),
    ...categories.map((c) => ({
      key: `k-${c}`,
      label: c,
      href: `/shop?category=${encodeURIComponent(c)}`,
      imageId: null,
      hint: "Category"
    }))
  ].slice(0, MAX_ROWS);

  const coverId = pieces.find((p) => p.imageId)?.imageId ?? null;

  return (
    <div className="grid grid-cols-[minmax(0,15.5rem)_minmax(0,1fr)] gap-5 p-5">
      <section aria-label="Browse the collection" className="flex min-w-0 flex-col">
        <header className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/ref/menu-flower.webp" alt="" aria-hidden="true" width={32} height={28} className="flex-none mix-blend-multiply" />
          <div className="min-w-0">
            <h2 className="font-display text-[1.35rem] font-semibold leading-tight text-ink">Our Collection</h2>
            <p className="text-[0.8125rem] leading-snug text-stone">Authentic Kenyan craftsmanship</p>
          </div>
        </header>

        <ul className="mt-3 divide-y divide-ink/[0.07] border-t border-ink/10">
          <li>
            <Link
              href="/shop"
              onClick={onNavigate}
              className="group flex min-h-[2.75rem] items-center gap-3 py-1.5 transition-colors hover:text-brand"
            >
              <span aria-hidden="true" className="grid h-9 w-9 flex-none place-items-center rounded-full bg-brand-tint/60 text-brand">
                <AIcon name="grid" size={18} />
              </span>
              <span className="min-w-0 flex-1 truncate text-[0.9375rem] font-semibold text-ink group-hover:text-brand">Every piece</span>
              <AIcon name="chevron" size={16} className="text-ink/60 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </li>
          {rows.map((r) => (
            <li key={r.key}>
              <Link
                href={r.href}
                onClick={onNavigate}
                className="group flex min-h-[2.75rem] items-center gap-3 py-1.5 transition-colors"
                title={r.hint}
              >
                {r.imageId ? (
                  <ProductImage
                    imageId={r.imageId}
                    alt=""
                    placeholderSize="sm"
                    size="thumb"
                    width={36}
                    height={36}
                    className="h-9 w-9 flex-none rounded-full ring-1 ring-ink/10"
                  />
                ) : (
                  <span aria-hidden="true" className="grid h-9 w-9 flex-none place-items-center rounded-full bg-brand-tint/60 text-brand">
                    <AIcon name="tag" size={18} />
                  </span>
                )}
                <span className="min-w-0 flex-1 truncate text-[0.9375rem] font-semibold text-ink group-hover:text-brand">{r.label}</span>
                <AIcon name="chevron" size={16} className="text-ink/60 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </li>
          ))}
        </ul>

        <Link
          href="/shop"
          onClick={onNavigate}
          className="mt-4 inline-flex min-h-[2.75rem] items-center justify-center gap-2 rounded-full bg-brand px-5 text-[0.9375rem] font-semibold text-bone shadow-[0_14px_26px_-16px_rgb(var(--brand-deep-rgb)/0.85)] transition-colors hover:bg-brand-deep"
        >
          View All Products
          <AIcon name="arrow" size={17} />
        </Link>
      </section>

      <div className="flex min-w-0 flex-col gap-3">
        <div className="relative isolate min-h-[14rem] flex-1 overflow-hidden rounded-2xl bg-ink">
          {coverId ? (
            <ProductImage
              imageId={coverId}
              alt=""
              placeholderSize="md"
              size="full"
              sizes="420px"
              className="absolute inset-0 h-full w-full"
              imgClassName="h-full w-full object-cover"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src="/img/feat-beadwork-set.webp"
              alt=""
              width={640}
              height={427}
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
          <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-l from-ink/80 via-ink/35 to-transparent" />
          <div className="absolute inset-y-0 right-0 flex w-[62%] flex-col items-center justify-center px-4 text-center text-bone">
            <p className="font-display text-[1.55rem] font-semibold leading-[1.08] [text-shadow:0_2px_8px_rgb(0_0_0/0.45)]">
              Discover
              <br />
              Our Collection
            </p>
            <p className="mt-2 text-[0.8125rem] leading-snug text-bone/90">Timeless Kenyan Craftsmanship</p>
            <Link
              href="/shop"
              onClick={onNavigate}
              className="mt-3 inline-flex min-h-[2.5rem] items-center gap-2 rounded-full border border-bone/70 px-4 text-[0.875rem] font-medium text-bone transition-colors hover:bg-bone/15"
            >
              Explore More
              <AIcon name="arrow" size={16} />
            </Link>
          </div>
        </div>

        <ul className="grid grid-cols-4 divide-x divide-brand/20 rounded-2xl bg-brand-tint/50 px-1 py-3">
          {TRUST.map((t) => (
            <li key={t.label} className="flex min-w-0 flex-col items-center gap-1.5 px-0.5 text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={t.src} alt="" aria-hidden="true" width={48} height={48} loading="lazy" className="h-12 w-12 flex-none" />
              <span className="text-[0.6875rem] font-medium leading-tight text-ink [overflow-wrap:break-word] xl:text-[0.75rem]">{t.label}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
