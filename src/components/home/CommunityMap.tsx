"use client";

import { useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { COUNTY_PATHS } from "./kenya-counties";

export type MapCommunity = {
  slug: string;
  name: string;
  county: string;
  status: "ACTIVE" | "FUTURE";
  summary: string;
  lat: number;
  lon: number;
};

const URBAN: [string, number, number][] = [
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

const BONE = "#F4E6D3"; // sand-toned land
const STONE = "rgb(var(--stone-rgb))";
const INK = "rgb(var(--ink-rgb))";
const MOSS = "rgb(var(--brand-rgb))";
const OCHRE = "rgb(var(--brand-deep-rgb))";

export default function CommunityMap({ communities }: { communities: MapCommunity[] }) {
  const [selected, setSelected] = useState(
    communities.find((c) => c.status === "ACTIVE")?.slug ?? communities[0]?.slug
  );
  const current = communities.find((c) => c.slug === selected);
  const countyOf = (c?: MapCommunity) => (c ? c.county.replace(/\s*county$/i, "").trim() : "");
  const focusCounty = countyOf(current);

  return (
    <div className="mt-10">
      <div className="mb-6 flex justify-start lg:-mt-24 lg:justify-end">
        <p className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-full border border-ink/10 bg-white/70 py-2 pl-2 pr-5 text-[0.8125rem] text-brand-deep shadow-[0_10px_24px_-18px_rgb(60_30_20/0.5)]">
          <span aria-hidden="true" className="grid h-8 w-8 place-items-center rounded-full bg-brand-tint/70">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2.4" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M15.5 14.4c3 .2 5.5 2.4 5.5 5.6" /></svg>
          </span>
          <span>Real people</span><span aria-hidden="true" className="text-stone">/</span>
          <span>Authentic crafts</span><span aria-hidden="true" className="text-stone">/</span>
          <span>Lasting impact</span>
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="paper-card relative p-5 sm:p-8">
          <svg
            viewBox="0 0 488 565"
            role="group"
            aria-label="Schematic map of Kenya showing the communities"
            className="mx-auto h-auto w-full max-w-md overflow-visible"
          >
            <defs>
              <linearGradient id="kenya-land" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#F7ECDD" />
                <stop offset="1" stopColor="#EBD7BC" />
              </linearGradient>
              <filter id="kenya-shadow" x="-10%" y="-10%" width="120%" height="125%">
                <feDropShadow dx="0" dy="6" stdDeviation="7" floodColor="#8a5a2b" floodOpacity="0.22" />
              </filter>
            </defs>
            <g filter="url(#kenya-shadow)" strokeLinejoin="round">
              {Object.entries(COUNTY_PATHS).map(([name, d]) => (
                <path key={name} d={d} fill="url(#kenya-land)" stroke="#DCC7A6" strokeWidth="0.7" />
              ))}
            </g>
            {Object.entries(COUNTY_PATHS)
              .filter(([name]) => name === focusCounty)
              .map(([name, d]) => (
                <path key={name} d={d} fill="#E8A9A6" fillOpacity="0.62" stroke="#C98A82" strokeWidth="1" strokeLinejoin="round" />
              ))}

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
              const fill = sel ? MOSS : BONE;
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
                  <circle r="18" fill={MOSS} opacity={sel ? 0.16 : 0} />
                  <circle r={sel ? 9 : 6.5} fill={fill} stroke={ring} strokeWidth={sel ? 2 : 1.8} />
                  <text
                    x={c.slug.includes("pokot") ? -13 : 13}
                    textAnchor={c.slug.includes("pokot") ? "end" : "start"}
                    y="4"
                    fontSize="12.5"
                    fontWeight={sel ? 600 : 400}
                    fill={sel ? INK : STONE}
                    paintOrder="stroke"
                    stroke="#F7ECDD"
                    strokeWidth="3"
                  >
                    {c.name}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* compass */}
          <div aria-hidden="true" className="absolute bottom-5 left-5 grid h-14 w-14 place-items-center rounded-full border border-brand/25 bg-white/70 text-brand sm:bottom-7 sm:left-7">
            <span className="absolute -top-4 font-mono text-xs text-brand-deep">N</span>
            <svg width="20" height="26" viewBox="0 0 20 26" fill="currentColor"><path d="M10 1 17 24 10 19 3 24Z" /></svg>
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 border-t border-ink/10 pt-4 pl-4 min-[400px]:pl-16 sm:pl-0">
            <span className="inline-flex items-center gap-2 font-mono text-label uppercase tracking-wider text-stone">
              <i className="h-2.5 w-2.5 rounded-full bg-brand" /> Selected
            </span>
            <span className="inline-flex items-center gap-2 font-mono text-label uppercase tracking-wider text-stone">
              <i className="h-2.5 w-2.5 rounded-full border-[1.8px] border-brand bg-[#F4E6D3]" /> Community
            </span>
            <span className="inline-flex items-center gap-2 font-mono text-label uppercase tracking-wider text-stone">
              <i className="h-2 w-2 bg-stone/70" /> Urban station
            </span>
          </div>
        </div>

        <div className="paper-card p-6 sm:p-9">
          <div aria-live="polite" className="min-h-[13rem]">
            {current && (
              <>
                <p className="font-mono text-label uppercase tracking-[0.16em] text-brand">{current.county}</p>
                <h3 className="mt-2 font-display text-[clamp(2.25rem,1.6rem+2.4vw,3.5rem)] leading-none text-ink">{current.name}</h3>
                <p
                  className={clsx(
                    "mt-4 inline-flex items-center gap-2 rounded-md px-3 py-1.5 font-mono text-label uppercase tracking-wider",
                    current.status === "ACTIVE" ? "bg-brand-tint/60 text-[#1f7a4a]" : "bg-ink/5 text-stone"
                  )}
                >
                  <span aria-hidden="true" className={clsx("h-2 w-2 rounded-full", current.status === "ACTIVE" ? "bg-[#2e9e63]" : "bg-stone")} />
                  {current.status === "ACTIVE" ? "Active partner" : "Future partner"}
                </p>
                <p className="mt-5 max-w-prose text-[1.05rem] leading-relaxed text-stone">{current.summary}</p>
              </>
            )}
          </div>

          <div className="mt-6 border-t border-ink/10 pt-6">
            {current?.status === "ACTIVE" ? (
              <Link
                href={`/communities/${current.slug}`}
                className="inline-flex items-center gap-2.5 font-mono text-label uppercase tracking-[0.14em] text-brand transition-colors hover:text-ink"
              >
                Meet the artisans
                <svg width="16" height="9" viewBox="0 0 18 10" fill="none" aria-hidden="true">
                  <path d="M0 5h16M12 1l4 4-4 4" stroke="currentColor" strokeWidth="1.3" />
                </svg>
              </Link>
            ) : (
              <p className="font-mono text-label uppercase tracking-[0.14em] text-stone">Documented for later</p>
            )}

            <div className="mt-4 flex flex-wrap gap-2.5" role="group" aria-label="Communities">
              {communities.map((c) => (
                <button
                  key={c.slug}
                  type="button"
                  aria-pressed={c.slug === selected}
                  onClick={() => setSelected(c.slug)}
                  className={clsx(
                    "inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-[0.875rem] shadow-[0_6px_16px_-12px_rgb(60_30_20/0.5)] transition-colors duration-200",
                    c.slug === selected
                      ? "border-brand bg-brand text-bone"
                      : "border-ink/10 bg-white/80 text-ink hover:border-brand hover:text-brand"
                  )}
                >
                  <svg width="14" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" /></svg>
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 flex items-start gap-4 rounded-xl bg-brand-tint/35 p-4 sm:p-5">
            <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-tint/80 text-brand">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2.4" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M15.5 14.4c3 .2 5.5 2.4 5.5 5.6" /></svg>
            </span>
            <p className="min-w-0 text-meta leading-relaxed text-stone [overflow-wrap:anywhere]">
              County boundaries: geoBoundaries (CC BY 4.0), simplified. Community positions are approximate, plotted from each community&rsquo;s stored coordinates.
              Not a fixed list: participation, authenticity, readiness, quality, demand, consent and
              feasibility guide expansion.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
