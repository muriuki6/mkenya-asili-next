import Link from "next/link";
import clsx from "clsx";
import { Container } from "@/components/ui/Container";

type Action = { href: string; label: string };

/**
 * The single header used by every section on the site, so the vertical rhythm
 * and the eyebrow/heading/lede hierarchy are impossible to get wrong.
 */
export function SectionHeader({
  eyebrow,
  title,
  lede,
  action,
  tone = "light",
  align = "start",
  className,
  as: Tag = "h2",
  id
}: {
  eyebrow?: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  action?: Action;
  /** `light` = on bone backgrounds, `dark` = on ink/moss backgrounds. */
  tone?: "light" | "dark";
  align?: "start" | "center";
  className?: string;
  as?: "h1" | "h2" | "h3";
  id?: string;
}) {
  const dark = tone === "dark";
  return (
    <div
      className={clsx(
        "flex flex-col gap-5",
        action && "lg:flex-row lg:items-end lg:justify-between lg:gap-12",
        align === "center" && "items-center text-center lg:flex-col lg:items-center",
        className
      )}
    >
      <div className={clsx("max-w-2xl", align === "center" && "mx-auto")}>
        {eyebrow && (
          /* The eyebrow is a label, so on a dark ground it must take the
             lifted ochre like every other label — the moss weight of
             `.eyebrow` is invisible against ink. */
          <p className={clsx(dark ? "eyebrow-inv" : "eyebrow", "mb-4 flex items-center gap-3", align === "center" && "justify-center")}>
            <span aria-hidden="true" className={clsx("h-px w-8", dark ? "bg-brand/60" : "bg-brand/40")} />
            {eyebrow}
          </p>
        )}
        <Tag
          id={id}
          className={clsx(
            "text-title",
            dark ? "text-bone" : "text-ink",
            align === "center" && "text-balance"
          )}
        >
          {title}
        </Tag>
        {lede && (
          <p className={clsx("lede mt-5", dark ? "text-bone/70" : "text-stone")}>{lede}</p>
        )}
      </div>

      {action && (
        <Link
          href={action.href}
          className={clsx(
            "group/link inline-flex flex-none items-center gap-2.5 font-mono text-label uppercase tracking-wider",
            /* On a dark or green field the label takes the lifted ochre (5.10:1 on deep
               green); the brand ochre may fill but must not set a word there.
               Hover goes brighter still, never darker. */
            dark ? "text-brand-tint hover:text-bone" : "text-brand hover:text-brand-deep",
            align === "center" && "justify-center"
          )}
        >
          {action.label}
          <Arrow className="transition-transform duration-300 ease-editorial group-hover/link:translate-x-1" />
        </Link>
      )}
    </div>
  );
}

/** Shared right-pointing arrow. */
export function Arrow({ className }: { className?: string }) {
  return (
    <svg
      width="18"
      height="10"
      viewBox="0 0 18 10"
      fill="none"
      aria-hidden="true"
      className={clsx("flex-none", className)}
    >
      <path d="M0 5h16M12 1l4 4-4 4" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

/** Thin full-width rule, optionally labelled. Used to separate registers. */
export function Rule({ label, tone = "light" }: { label?: string; tone?: "light" | "dark" }) {
  return (
    <div
      className={clsx(
        "flex items-center gap-4",
        label && "font-mono text-label uppercase tracking-wider",
        tone === "dark" ? "text-bone/50" : "text-stone"
      )}
    >
      <span aria-hidden="true" className={clsx("h-px flex-1", tone === "dark" ? "bg-bone/20" : "bg-hair/15")} />
      {label}
      <span aria-hidden="true" className={clsx("h-px flex-1", tone === "dark" ? "bg-bone/20" : "bg-hair/15")} />
    </div>
  );
}

/** Small inline status/label chip. Deliberately flat — no pill shadows. */
export function Chip({
  children,
  tone = "neutral",
  className
}: {
  children: React.ReactNode;
  tone?: "neutral" | "brand" | "ink" | "danger" | "inv";
  className?: string;
}) {
  const tones = {
    neutral: "text-stone border-hair/20",
    brand: "text-brand border-brand/30 bg-brand/5",
    ink: "text-brand-deep border-brand-deep/25 bg-brand-deep/5",
    danger: "text-danger border-danger/30 bg-danger/5",
    inv: "text-bone/75 border-bone/25 bg-bone/5"
  } as const;
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 border px-2.5 py-1 font-mono text-label uppercase tracking-wider",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

/** Photo figure with a place credit line, used wherever documentary
 *  photography illustrates a place or a craft. */
export function Figure({
  children,
  caption,
  className
}: {
  children: React.ReactNode;
  caption?: React.ReactNode;
  className?: string;
}) {
  return (
    <figure className={className}>
      {children}
      {caption && (
        <figcaption
          className={clsx(
            "mt-2.5 font-mono text-label uppercase tracking-wider text-stone"
          )}
        >
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

/** Full-bleed photographic band that separates two registers of the page. */
export function PhotoBand({
  children,
  caption
}: {
  children: React.ReactNode;
  caption?: React.ReactNode;
}) {
  return (
    <section className="relative isolate bg-ink" aria-label={typeof caption === "string" ? caption : "Photograph"}>
      {children}
      {caption && (
        <Container className="pb-4 pt-3">
          <p className="font-mono text-label uppercase tracking-wider text-bone/60">{caption}</p>
        </Container>
      )}
    </section>
  );
}
