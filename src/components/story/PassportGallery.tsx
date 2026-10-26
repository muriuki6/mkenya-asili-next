"use client";

import { useRef, useState } from "react";
import clsx from "clsx";

export type GalleryItem = { id: string; alt: string; width: number; height: number };

/** Swipeable photo strip (CSS scroll-snap) with thumbnails; works without JS for the first image. */
export default function PassportGallery({ images, fallbackAlt }: { images: GalleryItem[]; fallbackAlt: string }) {
  const [active, setActive] = useState(0);
  const strip = useRef<HTMLDivElement>(null);

  function go(i: number) {
    setActive(i);
    const el = strip.current;
    if (el) el.scrollTo({ left: el.clientWidth * i, behavior: "smooth" });
  }

  return (
    <div>
      <div
        ref={strip}
        onScroll={(e) => {
          const el = e.currentTarget;
          const i = Math.round(el.scrollLeft / Math.max(1, el.clientWidth));
          if (i !== active) setActive(i);
        }}
        className="pp-scroll flex snap-x snap-mandatory overflow-x-auto"
        role="group"
        aria-label="Photographs"
      >
        {images.map((im, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={im.id}
            src={`/api/product-image/${im.id}`}
            alt={im.alt || fallbackAlt}
            width={im.width}
            height={im.height}
            loading={i === 0 ? "eager" : "lazy"}
            decoding="async"
            className="aspect-[4/5] w-full flex-none snap-center object-cover"
          />
        ))}
      </div>
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto bg-white p-3 pp-scroll" role="tablist" aria-label="Choose photograph">
          {images.map((im, i) => (
            <button
              key={im.id}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={`Photograph ${i + 1} of ${images.length}`}
              onClick={() => go(i)}
              className={clsx(
                "h-14 w-14 flex-none overflow-hidden rounded-lg border-2 transition-opacity",
                i === active ? "border-brand opacity-100" : "border-transparent opacity-60"
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/product-image/${im.id}?size=thumb`} alt="" className="h-full w-full object-cover" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
