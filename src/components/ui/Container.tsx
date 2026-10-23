import clsx from "clsx";

type Tone = "bone" | "ink" | "brand";

type ShellProps = {
  children: React.ReactNode;
  className?: string;
  /** `shell` = full editorial width (92rem), `narrow` = reading width (72rem). */
  width?: "shell" | "narrow";
  as?: "div" | "section" | "header" | "footer" | "nav" | "article" | "aside";
};

/** Horizontal rhythm container. Every page uses one of these. */
export function Container({
  children,
  className,
  width = "shell",
  as: Tag = "div"
}: ShellProps) {
  return (
    <Tag className={clsx(width === "narrow" ? "shell-narrow" : "shell", className)}>
      {children}
    </Tag>
  );
}

type SectionProps = {
  children: React.ReactNode;
  className?: string;
  tone?: Tone;
  /** Vertical padding scale. */
  space?: "default" | "tight" | "none";
  id?: string;
  labelledBy?: string;
  as?: "section" | "div" | "footer" | "header" | "aside";
};

const TONES: Record<Tone, string> = {
  bone: "bg-transparent text-ink",
  ink: "bg-ink text-bone on-dark",
  brand: "bg-brand text-bone on-dark"
};

/** A page section. Carries the tone so contrast pairs can't be got wrong. */
export function Section({
  children,
  className,
  tone = "bone",
  space = "default",
  id,
  labelledBy,
  as: Tag = "section"
}: SectionProps) {
  return (
    <Tag
      id={id}
      aria-labelledby={labelledBy}
      className={clsx(
        TONES[tone],
        space === "default" && "section-y",
        space === "tight" && "section-y-tight",
        tone !== "bone" && "relative",
        tone !== "bone" && "grain",
        className
      )}
    >
      {children}
    </Tag>
  );
}
