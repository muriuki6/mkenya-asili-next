"use client";

import { useRef, useState, type ReactNode } from "react";
import clsx from "clsx";

export type GalleryItem = { id: string; alt: string; width: number; height: number };

/**
 * The big photograph at the top of the story card. Swipeable (CSS scroll-snap)
 * when a design has more than one picture, with dots; `children` is the
 * caption laid over the foot of the image.
 */
export default function StoryHeroGallery({
  images,
  fallbackAlt,
  children
}: {
  images: GalleryItem[];
  fallbackAlt: string;
  children?: ReactNode;
}) {
  const [active, setActive] = useState(0);
  const strip = useRef<HTMLDivElement>(null);

  function go(i: number) {
    setActive(i);
    const el = strip.current;
    if (el) el.scrollTo({ left: el.clientWidth * i, behavior: "smooth" });
  }

  return (
    <div className="relative bg-sp-dark">
      <div
        ref={strip}
        onScroll={(e) => {
          const el = e.currentTarget;
          const i = Math.round(el.scrollLeft / Math.max(1, el.clientWidth));
          if (i !== active) setActive(i);
        }}
        className="sp-scroll flex snap-x snap-mandatory overflow-x-auto"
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
            className="aspect-[4/3] w-full flex-none snap-center object-cover"
          />
        ))}
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-4 pb-4 pt-24">
        {children}
      </div>
      {images.length > 1 && (
        <div className="absolute inset-x-0 top-3 flex justify-center gap-1.5" role="tablist" aria-label="Choose photograph">
          {images.map((im, i) => (
            <button
              key={im.id}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={`Photograph ${i + 1} of ${images.length}`}
              onClick={() => go(i)}
              className="grid h-6 w-6 place-items-center"
            >
              <span className={clsx("block h-1.5 rounded-full bg-white transition-all", i === active ? "w-5 opacity-100" : "w-1.5 opacity-60")} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
