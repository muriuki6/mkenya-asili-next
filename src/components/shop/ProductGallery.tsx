"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { Swatch } from "@/components/ui/Swatch";

type Img = { id: string; alt: string; width: number; height: number };

const src = (id: string, thumb = false) => `/api/product-image/${id}${thumb ? "?size=thumb" : ""}`;

/**
 * The product page's photographs.
 *
 * Main frame, thumbnail strip, swipe and arrow-key navigation, and a lightbox
 * for the full-size file. Frames reserve their aspect ratio and show a pulse
 * until the image arrives, so nothing shifts. With no photographs it shows the
 * drawn colourway rather than a stock picture, because the platform never
 * presents imagery as a specific piece when it is not.
 */
export function ProductGallery({
  images,
  name,
  colors,
  colorLabel,
  badge
}: {
  images: Img[];
  name: string;
  colors: string;
  colorLabel: string;
  badge: string;
}) {
  const [i, setI] = useState(0);
  const [loaded, setLoaded] = useState<Record<string, boolean>>({});
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const touch = useRef<number | null>(null);
  const n = images.length;
  const go = (d: number) => setI((x) => (x + d + n) % n);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  if (n === 0) {
    return (
      <div>
        <div className="media relative grid aspect-[4/3] place-items-center rounded-[1.25rem] bg-bone-dim ring-1 ring-ink/10">
          <Swatch colors={colors} size={240} beads={36} label={colorLabel} className="max-h-[70%] w-auto" />
          <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1.5 font-mono text-label tabular-nums text-ink shadow-sm">{badge}</span>
        </div>
      </div>
    );
  }

  const cur = images[i];
  const key = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") go(1);
    if (e.key === "ArrowLeft") go(-1);
  };

  return (
    <div onKeyDown={key}>
      <div
        className="media relative aspect-[4/3] touch-pan-y rounded-[1.25rem] bg-bone-dim ring-1 ring-ink/10"
        onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touch.current === null || n < 2) return;
          const dx = e.changedTouches[0].clientX - touch.current;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
          touch.current = null;
        }}
      >
        {!loaded[cur.id] && <div aria-hidden="true" className="absolute inset-0 animate-pulse bg-ink/5" />}
        <button type="button" onClick={() => setOpen(true)} aria-label={`Enlarge photo ${i + 1} of ${n}`} className="block h-full w-full cursor-zoom-in focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={cur.id}
            src={src(cur.id)}
            alt={cur.alt}
            width={cur.width}
            height={cur.height}
            fetchPriority={i === 0 ? "high" : "auto"}
            decoding="async"
            // The photo can finish loading before hydration, when `onLoad` is missed and the
            // image would stay invisible. Catch that case here; the same-state return avoids a loop.
            ref={(el) => {
              if (el && el.complete && el.naturalWidth > 0) setLoaded((l) => (l[cur.id] ? l : { ...l, [cur.id]: true }));
            }}
            onLoad={() => setLoaded((l) => ({ ...l, [cur.id]: true }))}
            className={clsx("h-full w-full object-cover transition-opacity duration-300", loaded[cur.id] ? "opacity-100" : "opacity-0")}
          />
        </button>
        <span className="pointer-events-none absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1.5 font-mono text-label tabular-nums text-ink shadow-sm">{badge}</span>
        <span className="pointer-events-none absolute bottom-4 right-4 grid h-20 w-20 place-items-center rounded-full border border-ink/10 bg-bone shadow-xl sm:h-24 sm:w-24">
          <Swatch colors={colors} size={66} beads={28} label={colorLabel} />
        </span>
        {n > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className="absolute left-2.5 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/95 text-ink shadow-md hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 5-7 7 7 7" /></svg></button>
            <button type="button" onClick={() => go(1)} aria-label="Next photo" className="absolute right-2.5 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/95 text-ink shadow-md hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 5 7 7-7 7" /></svg></button>
          </>
        )}
      </div>

      {n > 1 && (
        <ul className="mt-3 flex gap-2 overflow-x-auto pb-1" aria-label="Product photographs">
          {images.map((im, idx) => (
            <li key={im.id} className="flex-none">
              <button
                type="button"
                onClick={() => setI(idx)}
                aria-label={`Show photo ${idx + 1} of ${n}`}
                aria-current={idx === i ? "true" : undefined}
                className={clsx("block h-16 w-16 overflow-hidden rounded-xl border-2 sm:h-20 sm:w-20", idx === i ? "border-brand" : "border-transparent opacity-75 hover:opacity-100")}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src(im.id, true)} alt="" loading={idx < 4 ? "eager" : "lazy"} decoding="async" className="h-full w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <dialog
        ref={dialog}
        onClose={() => setOpen(false)}
        onKeyDown={key}
        aria-label={`${name} photographs`}
        className="m-0 h-full max-h-none w-full max-w-none bg-transparent p-0 backdrop:bg-ink/90"
      >
        <div className="relative flex h-full w-full items-center justify-center p-4" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          {open && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src(cur.id)} alt={cur.alt} className="max-h-[88vh] max-w-full object-contain" />
          )}
          <button type="button" onClick={() => setOpen(false)} autoFocus aria-label="Close enlarged photo" className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-bone text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand">✕</button>
          {n > 1 && (
            <>
              <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className="absolute left-4 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-bone text-ink">←</button>
              <button type="button" onClick={() => go(1)} aria-label="Next photo" className="absolute right-4 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-bone text-ink">→</button>
              <p className="absolute bottom-4 left-1/2 -translate-x-1/2 font-mono text-label tracking-wider text-bone">{i + 1} / {n}</p>
            </>
          )}
        </div>
      </dialog>
    </div>
  );
}
