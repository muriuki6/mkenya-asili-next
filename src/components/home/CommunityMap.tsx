"use client";

import { useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { Chip } from "@/components/ui/SectionHeader";

export type MapCommunity = {
  slug: string;
  name: string;
  county: string;
  status: "ACTIVE" | "FUTURE";
  summary: string;
  lat: number;
  lon: number;
};

/** Schematic outline of Kenya (lon, lat). The page says so on the page rather
 *  than implying survey-grade accuracy. */
const OUTLINE: [number, number][] = [
  [33.9, 0.1], [34.1, 0.5], [34.4, 0.9], [34.9, 1.5], [34.6, 1.9], [34.4, 2.9], [34.0, 3.6], [34.0, 4.2],
  [34.7, 4.4], [35.9, 4.6], [36.0, 4.4], [37.0, 4.3], [38.1, 3.6], [39.0, 3.4], [39.9, 3.9], [41.0, 3.95],
  [41.9, 3.98], [41.4, 3.2], [41.0, 2.9], [40.95, 2.0], [41.0, 0.2], [41.0, -0.9], [41.5, -1.7], [40.9, -2.25],
  [40.1, -3.2], [39.85, -3.65], [39.67, -4.05], [39.22, -4.67], [38.5, -4.05], [37.8, -3.5], [37.6, -3.0],
  [36.9, -2.9], [36.2, -2.0], [35.5, -1.5], [34.9, -1.3], [34.0, -1.0]
];

const URBAN: [string, number, number][] = [
  ["Nairobi", 36.82, -1.29],
  ["Nakuru", 36.07, -0.3],
  ["Mombasa", 39.67, -4.04]
];

const LON0 = 33.9;
const LAT0 = 4.7;
const K = 55;
const OX = 24;
const OY = 24;
const px = (lon: number, lat: number): [number, number] => [
  (lon - LON0) * K + OX,
  (LAT0 - lat) * K + OY
];

const BONE = "rgb(var(--bone-rgb))";
const STONE = "rgb(var(--stone-rgb))";
const INK = "rgb(var(--ink-rgb))";
const MOSS = "rgb(var(--brand-rgb))";
const OCHRE = "rgb(var(--brand-deep-rgb))";

export default function CommunityMap({ communities }: { communities: MapCommunity[] }) {
  const [selected, setSelected] = useState(
    communities.find((c) => c.status === "ACTIVE")?.slug ?? communities[0]?.slug
  );
  const current = communities.find((c) => c.slug === selected);
  const outline =
    "M" + OUTLINE.map(([lo, la]) => px(lo, la).map((n) => n.toFixed(1)).join(",")).join("L") + "Z";

  return (
    <div className="mt-14 grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
      <div className="w-full max-w-md lg:mx-0">
        <svg
          viewBox="0 0 488 565"
          role="group"
          aria-label="Schematic map of Kenya showing the communities"
          className="h-auto w-full overflow-visible"
        >
          <path d={outline} fill={BONE} stroke={STONE} strokeWidth="1.2" strokeLinejoin="round" />
          {/* a hint of the highlands, drawn as two hairlines — schematic, not data */}
          <path d="M120 250 L 250 190" stroke={STONE} strokeWidth="0.6" strokeDasharray="1 6" opacity="0.5" fill="none" />
          <path d="M110 330 L 300 300" stroke={STONE} strokeWidth="0.6" strokeDasharray="1 6" opacity="0.5" fill="none" />

          {URBAN.map(([name, lo, la]) => {
            const [x, y] = px(lo, la);
            return (
              <g key={name}>
                <rect x={x - 3.5} y={y - 3.5} width="7" height="7" fill={STONE} opacity="0.7" />
                <text x={x + 9} y={y + 4} fontSize="10.5" fill={STONE} opacity="0.9">
                  {name}
                </text>
              </g>
            );
          })}

          {communities.map((c) => {
            const [x, y] = px(c.lon, c.lat);
            const active = c.status === "ACTIVE";
            const sel = c.slug === selected;
            const fill = active ? MOSS : BONE;
            const ring = active ? MOSS : OCHRE;
            return (
              <g
                key={c.slug}
                transform={`translate(${x.toFixed(1)},${y.toFixed(1)})`}
                tabIndex={0}
                role="button"
                aria-label={`${c.name}, ${c.status === "ACTIVE" ? "active" : "future partner"}`}
                onClick={() => setSelected(c.slug)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelected(c.slug);
                  }
                }}
                className="cursor-pointer outline-none focus-visible:opacity-100 [&:focus-visible_circle:last-of-type]:stroke-ink"
              >
                <circle r="18" fill={fill} opacity={sel ? 0.16 : 0} />
                <circle r={sel ? 9 : 7} fill={fill} stroke={ring} strokeWidth={sel ? 2 : 1.8} />
                <text
                  x="13"
                  y="4"
                  fontSize="12.5"
                  fontWeight={sel ? 600 : 400}
                  fill={sel ? INK : STONE}
                  paintOrder="stroke"
                  stroke={BONE}
                  strokeWidth="3.5"
                >
                  {c.name}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 border-t border-ink/10 pt-4">
          <span className="inline-flex items-center gap-2 font-mono text-label uppercase tracking-wider text-stone">
            <i className="h-2.5 w-2.5 rounded-full bg-brand" /> Active
          </span>
          <span className="inline-flex items-center gap-2 font-mono text-label uppercase tracking-wider text-stone">
            <i className="h-2.5 w-2.5 rounded-full border-[1.8px] border-brand-deep bg-bone" /> Future
          </span>
          <span className="inline-flex items-center gap-2 font-mono text-label uppercase tracking-wider text-stone">
            <i className="h-2 w-2 bg-stone/70" /> Urban station
          </span>
        </div>
      </div>

      <div>
        <div aria-live="polite" className="min-h-[13rem]">
          {current && (
            <>
              <p className="font-mono text-label uppercase tracking-wider text-stone">{current.county}</p>
              <h3 className="mt-3 font-display text-title text-ink">{current.name}</h3>
              <div className="mt-4">
                <Chip tone={current.status === "ACTIVE" ? "brand" : "ink"}>
                  {current.status === "ACTIVE" ? "Active partner" : "Future partner"}
                </Chip>
              </div>
              <p className="mt-5 max-w-prose text-[1.05rem] leading-relaxed text-stone">{current.summary}</p>
              {current.status === "ACTIVE" && (
                <Link
                  href={`/communities/${current.slug}`}
                  className="mt-7 inline-flex items-center gap-2.5 font-mono text-label uppercase tracking-wider text-brand transition-colors hover:text-ink"
                >
                  Meet the artisans
                  <svg width="16" height="9" viewBox="0 0 18 10" fill="none" aria-hidden="true">
                    <path d="M0 5h16M12 1l4 4-4 4" stroke="currentColor" strokeWidth="1.3" />
                  </svg>
                </Link>
              )}
            </>
          )}
        </div>

        <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Communities">
          {communities.map((c) => (
            <button
              key={c.slug}
              type="button"
              aria-pressed={c.slug === selected}
              onClick={() => setSelected(c.slug)}
              className={clsx(
                "min-h-[40px] rounded-[3px] border px-4 text-[0.875rem] transition-colors duration-200",
                c.slug === selected
                  ? "border-brand bg-brand text-bone"
                  : "border-ink/20 text-ink hover:border-brand hover:text-brand"
              )}
            >
              {c.name}
            </button>
          ))}
        </div>

        <p className="mt-6 max-w-prose text-meta leading-relaxed text-stone">
          Schematic map with approximate positions plotted from each community&rsquo;s stored coordinates.
          Not a fixed list: participation, authenticity, readiness, quality, demand, consent and
          feasibility guide expansion.
        </p>
      </div>
    </div>
  );
}
