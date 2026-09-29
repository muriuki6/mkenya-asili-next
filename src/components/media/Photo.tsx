import Image from "next/image";
import clsx from "clsx";
import { photo, type Photo } from "@/lib/media";

type Ratio = "land" | "portrait" | "square" | "wide" | "tall" | "panorama";

/** Intrinsic box ratios. The `media` wrapper plus an explicit aspect ratio
 *  means no image ever causes layout shift. */
const RATIO_CLASS: Record<Ratio, string> = {
  land: "aspect-[4/3]",
  portrait: "aspect-[4/5]",
  square: "aspect-square",
  wide: "aspect-[16/10]",
  tall: "aspect-[3/4]",
  panorama: "aspect-[21/9]"
};

type Props = {
  /** Either a key into the photo registry, or an explicit Photo. */
  name: string | Photo;
  alt?: string;
  ratio?: Ratio;
  sizes?: string;
  priority?: boolean;
  /** Slow crop on hover of the nearest `.group` ancestor. */
  zoom?: boolean;
  className?: string;
  imgClassName?: string;
  quality?: number;
};

/**
 * The only way photography enters the page. Centralising it means ratios,
 * sizes hints, alt-text discipline and the hover treatment can't drift apart
 * between sections.
 */
export function Photo({
  name,
  alt,
  ratio = "land",
  sizes = "100vw",
  priority = false,
  zoom = false,
  className,
  imgClassName,
  quality = 72
}: Props) {
  const p = typeof name === "string" ? photo(name) : name;
  return (
    <div
      className={clsx(
        "media",
        RATIO_CLASS[ratio],
        zoom && "media-zoom",
        className
      )}
    >
      <Image
        src={p.src}
        alt={alt ?? p.alt}
        width={p.width}
        height={p.height}
        sizes={sizes}
        priority={priority}
        quality={quality}
        loading={priority ? undefined : "lazy"}
        className={imgClassName}
      />
    </div>
  );
}
