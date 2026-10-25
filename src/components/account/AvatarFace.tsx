import clsx from "clsx";

/** A person's photo, or their initial when no photo is available. */
export function AvatarFace({ src, name, textClass = "text-4xl" }: { src: string | null; name: string; textClass?: string }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" className="h-full w-full object-cover" />;
  }
  const initial = name.trim().charAt(0).toUpperCase() || "·";
  return <span className={clsx("grid h-full w-full place-items-center bg-bone/10 font-display", textClass)} aria-hidden="true">{initial}</span>;
}
