"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import HeroBracelet, { type BraceletHandle } from "./HeroBracelet";
import PassportPreview from "./PassportPreview";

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
export default function HeroTap({
  featured,
  tone = "dark",
  large = false,
}: {
  featured: FeaturedBraceletData;
  tone?: "dark" | "light";
  /** Bigger bracelet for narrow screens; the colours still follow `tone`. */
  large?: boolean;
}) {
  const light = tone === "light";
  const [open, setOpen] = useState(false);
  const [scanning, setScanning] = useState(false);
  const timers = useRef<number[]>([]);
  const bracelet = useRef<BraceletHandle>(null);
  const readBtnRef = useRef<HTMLButtonElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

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
      }, 1700),
    );
  }, [clear, scanning]);

  const close = useCallback(() => {
    clear();
    setScanning(false);
    setOpen(false);
    bracelet.current?.release();
  }, [clear]);

  return (
    <div ref={rootRef}>
      <div className="relative">
        <HeroBracelet
          ref={bracelet}
          label={`${featured.designName} — a hand-strung beaded bracelet by ${featured.artisanName} of ${featured.communityName}, ${featured.county}. Its plate carries an NFC tag; tap it to open the digital passport.`}
          onScan={scan}
          scanning={scanning}
          className="w-full"
          tone={tone}
          large={large}
        />
      </div>

      <div
        className={
          light
            ? "mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-ink/10 pt-3"
            : "mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-bone/15 pt-3"
        }
      >
        <p
          className={
            light
              ? "font-mono text-label uppercase tracking-wider text-brand"
              : "font-mono text-label uppercase tracking-wider text-brand-tint/85"
          }
        >
          The featured piece · {featured.designName}
        </p>
        {!large && (
          <button
            ref={readBtnRef}
            type="button"
            onClick={scan}
            className="group inline-flex min-h-[44px] items-center gap-2 font-mono text-label uppercase tracking-wider text-bone/70 transition-colors duration-300 hover:text-brand-tint focus-visible:text-brand-tint"
          >
            <span
              aria-hidden="true"
              className="grid h-6 w-6 place-items-center rounded-full border border-bone/25 transition-colors duration-300 group-hover:border-brand/70"
            >
              <svg
                width="9"
                height="9"
                viewBox="0 0 10 10"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M5 1v8M1.6 3.2 5 1l3.4 2.2"
                  stroke="currentColor"
                  strokeWidth="1.2"
                />
              </svg>
            </span>
            Read the passport
          </button>
        )}
      </div>

      <PassportPreview
        featured={featured}
        open={open}
        onClose={close}
        returnFocusTo={() =>
          readBtnRef.current ??
          rootRef.current?.querySelector<HTMLElement>(
            ".artifact-bracelet-tap",
          ) ??
          null
        }
      />
    </div>
  );
}
