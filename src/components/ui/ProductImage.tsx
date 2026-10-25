import clsx from "clsx";

type PlaceholderSize = "sm" | "md" | "lg";

/**
 * A product photograph, or an honest placeholder.
 *
 * The platform never substitutes a stock or generated picture for a specific
 * piece, so a design with no photograph gets a flat bone panel and a small
 * photo-frame mark instead. No beads, strands, rings or motion are drawn here.
 *
 * The wrapper reserves whatever aspect ratio the caller gives it through
 * `className`; the image fills it. This component has no state and no effects,
 * so it renders on the server and can be imported by client components too.
 */
export function ProductImage({
  imageId,
  alt,
  className,
  imgClassName,
  priority = false,
  placeholderSize = "md",
  size = "thumb",
  sizes,
  width,
  height,
  aspectRatio
}: {
  imageId?: string | null;
  alt: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
  placeholderSize?: PlaceholderSize;
  /** `thumb` for listings, `full` for large frames such as the hero. */
  size?: "thumb" | "full";
  sizes?: string;
  width?: number;
  height?: number;
  aspectRatio?: string;
}) {
  const src = imageId ? `/api/product-image/${imageId}${size === "thumb" ? "?size=thumb" : ""}` : null;

  return (
    <div className={clsx("relative overflow-hidden bg-bone-dim", className)} style={aspectRatio ? { aspectRatio } : undefined}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          sizes={sizes}
          width={width}
          height={height}
          fetchPriority={priority ? "high" : "auto"}
          className={clsx("h-full w-full object-cover object-center", imgClassName)}
        />
      ) : (
        <div role="img" aria-label={alt} className="absolute inset-0 grid place-items-center bg-[#e8e1d4] text-stone/70">
          {placeholderSize === "sm" ? null : (
            <span className="flex max-w-full flex-col items-center gap-1.5 overflow-hidden px-2 text-center">
              <span aria-hidden="true" className="font-display text-[0.6rem] font-semibold tracking-[0.08em]">Mkenya Asili</span>
              <span
                className={clsx(
                  "font-mono uppercase tracking-[0.14em]",
                  placeholderSize === "lg" ? "text-[0.62rem]" : "text-[0.5rem]"
                )}
              >
                Photo coming soon
              </span>
            </span>
          )}
        </div>
      )}
    </div>
  );
}
