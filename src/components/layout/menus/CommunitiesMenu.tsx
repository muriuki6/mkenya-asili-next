"use client";

import Link from "next/link";
import { Photo } from "@/components/media/Photo";
import { AIcon } from "@/components/account/AccountBits";
import { COMMUNITY_PHOTOS } from "@/lib/media";
import type { HeaderCommunity } from "@/lib/header-data";

/**
 * The Communities dropdown.
 *
 * The communities that are in the network are listed as places: a round
 * photograph, the name and the county, and how many pieces from it are on sale
 * now (counted by the shop's own listing). Each leads to its own page.
 * Communities that are documented but have not joined yet are named in one quiet
 * line without a link, because their pages do not exist yet. The communities page
 * makes the same distinction, and a menu that quietly linked to a dead route
 * would undo it.
 */
export function CommunitiesMenu({
  communities,
  onNavigate
}: {
  communities: HeaderCommunity[];
  onNavigate: () => void;
}) {
  const live = communities.filter((c) => c.status === "ACTIVE");
  const documented = communities.filter((c) => c.status !== "ACTIVE");

  return (
    <div className="p-5">
      <header className="flex items-center justify-between gap-3 border-b border-ink/10 pb-3">
        <h2 className="flex min-w-0 items-center gap-3 font-display text-[1.25rem] font-semibold leading-tight text-ink">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/ref/menu-communities.webp" alt="" aria-hidden="true" width={37} height={26} className="flex-none mix-blend-multiply" />
          <span className="min-w-0 truncate">Our Communities</span>
        </h2>
        <Link
          href="/communities"
          onClick={onNavigate}
          className="inline-flex flex-none items-center gap-1.5 text-[0.8125rem] font-semibold text-brand hover:text-brand-deep"
        >
          View all communities
          <AIcon name="arrow" size={15} />
        </Link>
      </header>

      <nav aria-label="Communities in the network">
        {live.length === 0 ? (
          <p className="py-4 text-[0.9375rem] text-stone">No community is in the network yet.</p>
        ) : (
          <ul className="divide-y divide-ink/[0.08]">
            {live.map((c) => (
              <li key={c.slug}>
                <Link
                  href={`/communities/${encodeURIComponent(c.slug)}`}
                  onClick={onNavigate}
                  className="group flex items-center gap-3.5 py-2.5"
                >
                  <span className="h-14 w-14 flex-none overflow-hidden rounded-full ring-2 ring-white shadow-[0_0_0_1px_rgb(var(--hair-rgb)/0.12)]">
                    <Photo
                      name={COMMUNITY_PHOTOS[c.slug] ?? "hero-savanna"}
                      ratio="square"
                      sizes="56px"
                      alt=""
                      className="h-full w-full"
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[1rem] font-semibold leading-tight text-ink group-hover:text-brand">{c.name}</span>
                    <span className="mt-0.5 block truncate text-[0.875rem] text-stone">{c.county}</span>
                  </span>
                  <span className="inline-flex flex-none items-center gap-1 rounded-full bg-ink/[0.045] py-1.5 pl-3 pr-2 text-[0.8125rem] font-medium tabular-nums text-ink transition-colors group-hover:bg-brand-tint/60">
                    {c.pieceCount} {c.pieceCount === 1 ? "item" : "items"}
                    <AIcon name="chevron" size={14} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </nav>

      <Link
        href="/communities"
        onClick={onNavigate}
        className="mt-3 flex min-h-[2.75rem] items-center justify-center gap-2 rounded-full bg-brand-tint/60 px-5 text-[0.9375rem] font-semibold text-brand-deep transition-colors hover:bg-brand-tint"
      >
        <AIcon name="people" size={19} className="text-brand" />
        View all communities
        <AIcon name="chevron" size={16} />
      </Link>

      {documented.length > 0 && (
        <p className="px-1 pt-3 text-[0.8125rem] leading-relaxed text-stone">
          <span className="font-medium text-ink/70">Joining later: </span>
          {documented.map((c) => c.name).join(", ")}
        </p>
      )}
    </div>
  );
}
