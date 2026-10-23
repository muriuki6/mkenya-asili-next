"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import HeroBracelet, { type BraceletHandle } from "./HeroBracelet";
import { DataRow } from "@/components/ui/Stat";

export type FeaturedBraceletData = {
  code: string;
  designName: string;
  designColors: string;
  artisanName: string;
  communityName: string;
  collection: string;
  editionNumber: number;
  editionSize: number;
  county: string;
  createdLabel: string;
};

/**
 * The hero object: the featured piece, rendered live from its own colourway
 * and floating directly on the page — no plate, no card, no box around it.
 *
 * Tapping the tag plays the read and opens that piece's real passport. The
 * gesture is available three ways, because a tap on a canvas is not something
 * everyone can do: tap the plate, press the control under it, or tab to it. The
 * panel shows what the tap on the bracelet would have shown.
 */
export default function HeroTap({ featured }: { featured: FeaturedBraceletData }) {
  const [open, setOpen] = useState(false);
  const [scanning, setScanning] = useState(false);
  const timers = useRef<number[]>([]);
  const bracelet = useRef<BraceletHandle>(null);

  const clear = useCallback(() => {
    for (const t of timers.current) window.clearTimeout(t);
    timers.current = [];
  }, []);

  useEffect(() => clear, [clear]);

  const scan = useCallback(() => {
    if (scanning) return;
    setScanning(true);
    clear();
    timers.current.push(
      window.setTimeout(() => bracelet.current?.face(), 0),
      window.setTimeout(() => bracelet.current?.pulse(), 620),
      window.setTimeout(() => setOpen(true), 760),
      window.setTimeout(() => {
        bracelet.current?.release();
        setScanning(false);
      }, 1700)
    );
  }, [clear, scanning]);

  const close = useCallback(() => {
    clear();
    setScanning(false);
    setOpen(false);
    bracelet.current?.release();
  }, [clear]);

  return (
    <div>
      <div className="relative">
        <HeroBracelet
          ref={bracelet}
          label={`${featured.designName} — a hand-strung beaded bracelet by ${featured.artisanName} of ${featured.communityName}, ${featured.county}. Its plate carries an NFC tag; tap it to open the digital passport.`}
          onScan={scan}
          scanning={scanning}
          className="w-full"
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-bone/15 pt-3">
        <p className="font-mono text-label uppercase tracking-wider text-brand-tint/85">
          The featured piece · {featured.designName}
        </p>
        <button
          type="button"
          onClick={scan}
          className="group inline-flex min-h-[38px] items-center gap-2 font-mono text-label uppercase tracking-wider text-bone/70 transition-colors duration-300 hover:text-brand-tint focus-visible:text-brand-tint"
        >
          <span
            aria-hidden="true"
            className="grid h-6 w-6 place-items-center rounded-full border border-bone/25 transition-colors duration-300 group-hover:border-brand/70"
          >
            <svg width="9" height="9" viewBox="0 0 10 10" fill="none" aria-hidden="true">
              <path d="M5 1v8M1.6 3.2 5 1l3.4 2.2" stroke="currentColor" strokeWidth="1.2" />
            </svg>
          </span>
          Read the passport
        </button>
      </div>

      <div
        className={clsx(
          "grid transition-[grid-template-rows] duration-[500ms] ease-editorial",
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        )}
      >
        <div className="overflow-hidden min-h-0">
          <div className="mt-4 border border-bone/15 bg-bone p-5 text-ink sm:p-6">
            <div className="flex items-start justify-between gap-4 border-b border-ink/10 pb-4">
              <div>
                <p className="font-mono text-label uppercase tracking-wider text-brand">
                  Digital passport · {featured.code}
                </p>
                <h3 className="mt-2 font-display text-title-sm text-ink">{featured.designName}</h3>
              </div>
              <button
                type="button"
                onClick={close}
                aria-label="Close passport preview"
                className="-mr-1 -mt-1 grid h-9 w-9 flex-none place-items-center rounded-[3px] text-stone transition-colors hover:bg-ink/5 hover:text-ink"
              >
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                  <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="1.5" />
                </svg>
              </button>
            </div>

            <dl className="mt-4">
              <DataRow k="Edition" v={`${featured.editionNumber} of ${featured.editionSize}`} />
              <DataRow k="Artisan" v={featured.artisanName} mono={false} />
              <DataRow k="Community" v={featured.communityName} mono={false} />
              <DataRow k="Origin" v={`${featured.county}, Kenya`} mono={false} />
              <DataRow k="Collection" v={featured.collection || "The Collection"} mono={false} />
              <DataRow k="Registered" v={featured.createdLabel} />
            </dl>

            <Link
              href={`/bracelet/${featured.code}`}
              className="mt-6 inline-flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-[3px] bg-brand px-5 text-[0.875rem] font-medium text-bone transition-colors hover:bg-brand-deep"
            >
              Open the full passport
              <svg width="16" height="9" viewBox="0 0 18 10" fill="none" aria-hidden="true">
                <path d="M0 5h16M12 1l4 4-4 4" stroke="currentColor" strokeWidth="1.4" />
              </svg>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
