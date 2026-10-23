import clsx from "clsx";

/**
 * A person's picture, or their initials when they have not added one.
 * The image is decorative by default (the name is always next to it); pass
 * `label` where the avatar stands alone.
 */
export function UserAvatar({
  name,
  src,
  className,
  initialsClassName,
  label,
  initialsOf = 1
}: {
  name: string;
  src?: string | null;
  className?: string;
  initialsClassName?: string;
  label?: string;
  initialsOf?: 1 | 2;
}) {
  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, initialsOf)
      .map((p) => p[0] ?? "")
      .join("")
      .toUpperCase() || "·";
  return (
    <span
      className={clsx("relative grid flex-none place-items-center overflow-hidden rounded-full bg-brand", className)}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <span className={clsx("font-mono font-medium leading-none text-bone", initialsClassName)}>{initials}</span>
      )}
    </span>
  );
}
