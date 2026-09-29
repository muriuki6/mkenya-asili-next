"use client";

import Link from "next/link";
import { Photo } from "@/components/media/Photo";
import { COMMUNITY_PHOTOS } from "@/lib/media";
import { ArrowHead, PanelHeading, PanelLink } from "./parts";
import type { HeaderCommunity } from "@/lib/header-data";

/**
 * The Communities panel.
 *
 * The communities are the argument the platform is making, so they get the whole
 * panel rather than a list of words. Each live community is shown as the place it
 * is, with its own photograph, and leads to its page.
 *
 * Communities that are documented but not yet in the network are named at the
 * foot of the panel without a link, because their pages do not exist yet — the
 * communities page makes the same distinction, and a menu that quietly linked to
 * a dead route would undo it.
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
    <div className="shell grid grid-cols-12 gap-x-10 gap-y-9 py-9 lg:py-11">
      {/* 1 — the way in, and what is still to come */}
      <nav aria-label="Ways into communities" className="col-span-12 lg:col-span-3">
        <PanelHeading>The network</PanelHeading>

        <ul className="mt-5">
          <li>
            <PanelLink href="/communities" onNavigate={onNavigate} emphasis>
              All communities
            </PanelLink>
          </li>
          <li>
            <PanelLink href="/communities" onNavigate={onNavigate} quiet>
              {live.length} in the network now
            </PanelLink>
          </li>
        </ul>

        {documented.length > 0 && (
          <>
            <PanelHeading className="mt-8">Documented, joining later</PanelHeading>
            <ul className="mt-5">
              {documented.map((c) => (
                <li
                  key={c.slug}
                  className="flex items-baseline gap-2 py-1.5 text-ink/45"
                >
                  <span
                    aria-hidden="true"
                    className="h-1 w-1 flex-none translate-y-[-2px] rounded-full bg-ink/25"
                  />
                  {c.name}
                  <span className="font-mono text-label uppercase tracking-wider text-stone-faint">
                    {c.county}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-4 max-w-prose text-meta leading-relaxed text-stone">
              Participation, authenticity, readiness, quality, demand, consent
              and feasibility decide which communities join next.
            </p>
          </>
        )}
      </nav>

      {/* 2 — the live communities, shown as places */}
      <section aria-label="Communities in the network" className="col-span-12 lg:col-span-9">
        <PanelHeading>Where the work comes from</PanelHeading>

        {live.length === 0 ? (
          <p className="mt-5 text-[0.9375rem] text-stone">
            No community is in the network yet.
          </p>
        ) : (
          <ul className="mt-5 grid grid-cols-1 gap-x-7 gap-y-8 sm:grid-cols-3">
            {live.map((c) => (
              <li key={c.slug}>
                <Link
                  href={`/communities/${c.slug}`}
                  onClick={onNavigate}
                  className="group block"
                >
                  <Photo
                    name={COMMUNITY_PHOTOS[c.slug] ?? "hero-savanna"}
                    ratio="land"
                    sizes="(min-width: 1024px) 24vw, (min-width: 640px) 30vw, 92vw"
                    zoom
                    className="transition-opacity duration-500 group-hover:opacity-90"
                  />
                  <div className="mt-4">
                    <h3 className="font-display text-[1.25rem] leading-tight text-ink transition-colors duration-200 group-hover:text-moss">
                      {c.name}
                    </h3>
                    <p className="mt-1.5 font-mono text-label uppercase tracking-wider text-stone">
                      {c.county}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}

        <Link
          href="/communities"
          onClick={onNavigate}
          className="mt-7 inline-flex items-center gap-2 font-mono text-label uppercase tracking-wider text-ink transition-colors duration-200 hover:text-moss"
        >
          Every community
          <ArrowHead />
        </Link>
      </section>
    </div>
  );
}
