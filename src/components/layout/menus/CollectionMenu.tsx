"use client";

import Link from "next/link";
import { formatKes, usdToKes } from "@/lib/money";
import { ArrowHead, PanelHeading, PanelLink } from "./parts";
import type { HeaderPiece } from "@/lib/header-data";

/**
 * The Collection panel.
 *
 * Three columns, the way a contents page is set rather than the way a dropdown
 * is built: a way in, something worth looking at, and one photograph to say what
 * the section is about.
 *
 * Every destination here is a URL the shop route already accepts. The sort
 * orders and collection values come from the live catalogue, while the newest
 * pieces retain their own recorded colourway swatches.
 */
export function CollectionMenu({
  collections,
  pieces,
  onNavigate
}: {
  collections: string[];
  pieces: HeaderPiece[];
  onNavigate: () => void;
}) {
  const SORTS: { label: string; href: string }[] = [
    { label: "Newest arrivals", href: "/shop?sort=newest" },
    { label: "Price, low to high", href: "/shop?sort=price_asc" },
    { label: "Price, high to low", href: "/shop?sort=price_desc" },
    { label: "By name", href: "/shop?sort=name_asc" }
  ];

  return (
    <div className="shell grid grid-cols-12 gap-x-10 gap-y-9 py-9 lg:py-11">
      {/* 1 — the way in */}
      <nav aria-label="Ways into the collection" className="col-span-12 md:col-span-4 lg:col-span-3">
        <PanelHeading>Ways in</PanelHeading>

        <ul className="mt-5">
          <li>
            <PanelLink href="/shop" onNavigate={onNavigate} emphasis>
              Every piece
            </PanelLink>
          </li>
          <li>
            <PanelLink href="/collections" onNavigate={onNavigate}>
              All collections
            </PanelLink>
          </li>
          {collections.map((c) => (
            <li key={c}>
              <PanelLink href={`/shop?collection=${encodeURIComponent(c)}`} onNavigate={onNavigate}>
                {c}
              </PanelLink>
            </li>
          ))}
        </ul>

        <PanelHeading className="mt-8">Order by</PanelHeading>
        <ul className="mt-5">
          {SORTS.map((s) => (
            <li key={s.href}>
              <PanelLink href={s.href} onNavigate={onNavigate} quiet>
                {s.label}
              </PanelLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* 2 — the newest pieces, drawn rather than photographed */}
      <section aria-label="Newest pieces" className="col-span-12 md:col-span-8 lg:col-span-5">
        <PanelHeading>Newest pieces</PanelHeading>

        {pieces.length === 0 ? (
          <p className="mt-5 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
            Nothing is in stock at the moment. The collection is restocked as
            pieces come off the bench.
          </p>
        ) : (
          <ul className="mt-5 grid grid-cols-3 gap-x-5">
            {pieces.map((p) => (
              <li key={p.code}>
                <Link href={`/shop/${p.code}`} onClick={onNavigate} className="group flex h-full flex-col">
                  <div className="relative aspect-square overflow-hidden bg-bone-dim">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/img/NFC%20bracelet.jpg"
                      alt={`Beaded NFC bracelet from the ${p.designName} collection`}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/70 to-transparent px-2 pb-2 pt-8 font-mono text-[0.55rem] uppercase tracking-wider text-bone">
                      Collection photograph
                    </span>
                    <span className="absolute left-2.5 top-2.5 font-mono text-label tabular-nums text-stone">
                      {String(p.editionNumber).padStart(2, "0")}
                      <span>/{p.editionSize}</span>
                    </span>
                  </div>

                  <p className="mt-3.5 font-mono text-label uppercase tracking-wider text-brand">
                    {p.communityName}
                  </p>
                  <h3 className="mt-1.5 font-display text-[1.0625rem] leading-tight text-ink transition-colors duration-200 group-hover:text-brand">
                    {p.designName}
                  </h3>
                  <p className="mt-auto pt-2.5 font-mono text-meta tabular-nums text-stone">
                    {formatKes(usdToKes(p.priceUSD))}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}

        <Link
          href="/shop"
          onClick={onNavigate}
          className="mt-7 inline-flex items-center gap-2 font-mono text-label uppercase tracking-wider text-ink transition-colors duration-200 hover:text-brand"
        >
          Open the collection
          <ArrowHead />
        </Link>
      </section>

      {/* 3 — one photograph, saying what the section is about */}
      <div className="col-span-12 lg:col-span-4">
        <Link href="/shop" onClick={onNavigate} className="group block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/img/NFC%20bracelet.jpg"
            alt="Hand-strung beaded NFC bracelet from the collection"
            loading="lazy"
            className="aspect-[4/3] w-full object-cover"
          />
          <div className="mt-4 border-t border-ink/12 pt-3.5">
            <p className="font-mono text-label uppercase tracking-wider text-brand-deep">
              Finished by hand
            </p>
            <p className="mt-2 text-[0.9375rem] leading-relaxed text-stone">
              Each one-off piece carries its maker, community, and digital passport with it.
            </p>
          </div>
        </Link>
      </div>
    </div>
  );
}
