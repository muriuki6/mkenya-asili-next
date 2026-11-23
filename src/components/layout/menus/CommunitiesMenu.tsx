"use client";

import Link from "next/link";
import { Photo } from "@/components/media/Photo";
import { COMMUNITY_PHOTOS } from "@/lib/media";
import { GroupLabel, MenuRow } from "./parts";
import type { HeaderCommunity } from "@/lib/header-data";

/**
 * The Communities dropdown.
 *
 * The communities that are in the network are listed as places: a small round
 * photograph, the name and the county, each leading to its own page. Communities
 * that are documented but have not joined yet are named in one quiet line
 * without a link, because their pages do not exist yet. The communities page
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
    <div className="p-2">
      <nav aria-label="Communities in the network">
        <GroupLabel>Where the work comes from</GroupLabel>
        {live.length === 0 ? (
          <p className="px-2.5 pb-2 text-[0.9375rem] text-stone">No community is in the network yet.</p>
        ) : (
          <ul>
            {live.map((c) => (
              <li key={c.slug}>
                <Link
                  href={`/communities/${encodeURIComponent(c.slug)}`}
                  onClick={onNavigate}
                  className="group flex items-center gap-3 rounded-xl px-2.5 py-2 transition-colors duration-150 hover:bg-brand-tint/40 focus-visible:bg-brand-tint/40"
                >
                  <span className="h-11 w-11 flex-none overflow-hidden rounded-full ring-1 ring-ink/10">
                    <Photo
                      name={COMMUNITY_PHOTOS[c.slug] ?? "hero-savanna"}
                      ratio="square"
                      sizes="44px"
                      alt=""
                      className="h-full w-full"
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-[1.0625rem] leading-tight text-ink group-hover:text-brand">
                      {c.name}
                    </span>
                    <span className="mt-0.5 block font-mono text-[0.75rem] uppercase tracking-wider text-stone">
                      {c.county}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </nav>

      <div className="mt-1 border-t border-ink/10 pt-1">
        <MenuRow
          href="/communities"
          title="All communities"
          hint={`${live.length} in the network now`}
          onNavigate={onNavigate}
        />
      </div>

      {documented.length > 0 && (
        <p className="px-2.5 pb-2 pt-1 text-[0.8125rem] leading-relaxed text-stone">
          <span className="font-medium text-ink/70">Joining later: </span>
          {documented.map((c) => c.name).join(", ")}
        </p>
      )}
    </div>
  );
}
