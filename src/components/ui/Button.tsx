import Link from "next/link";
import clsx from "clsx";
import type { ButtonHTMLAttributes } from "react";

/**
 * Buttons and links-as-buttons.
 *
 * Shape is a rectangle with a 2px radius, not a stadium: the identity is
 * editorial, so the controls are cut rather than inflated. Hierarchy comes
 * from fill and weight, not from colour alone.
 */
type Variant = "solid" | "accent" | "outline" | "quiet" | "onDark" | "onDarkOutline" | "danger";
type Size = "sm" | "md" | "lg";

const base =
  "group/btn relative inline-flex items-center justify-center gap-2.5 rounded-[10px] font-medium " +
  "transition-[background-color,color,border-color,transform,box-shadow] duration-200 ease-editorial " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-2 focus-visible:ring-offset-bone " +
  "disabled:pointer-events-none disabled:opacity-45 active:translate-y-px";

const variants: Record<Variant, string> = {
  solid: "bg-brand text-white shadow-[0_1px_0_rgb(255_255_255/0.18)_inset] hover:bg-brand-deep",
  accent: "bg-brand-deep text-bone hover:bg-ink/95",
  outline: "border border-line bg-white text-ink hover:border-brand/60 hover:text-brand-deep",
  quiet: "text-ink underline decoration-1 underline-offset-[6px] decoration-stone-faint/70 hover:decoration-ink",
  onDark: "bg-bone text-ink hover:bg-brand hover:text-ink",
  onDarkOutline: "border border-bone/35 text-bone hover:border-bone hover:bg-bone/10",
  danger: "border border-danger/40 text-danger hover:bg-danger hover:text-bone"
};

const sizes: Record<Size, string> = {
  sm: "min-h-[40px] px-4 text-[0.8125rem]",
  md: "min-h-[46px] px-5 text-[0.875rem]",
  lg: "min-h-[54px] px-7 text-[0.9375rem]"
};

type Common = {
  variant?: Variant;
  size?: Size;
  className?: string;
  children: React.ReactNode;
};

export function Button({
  variant = "solid",
  size = "md",
  className,
  children,
  ...rest
}: Common & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={clsx(base, variants[variant], sizes[size], className)} {...rest}>
      {children}
    </button>
  );
}

export function LinkButton({
  href,
  variant = "solid",
  size = "md",
  className,
  children,
  ...rest
}: Common & { href: string; target?: string; rel?: string; prefetch?: boolean }) {
  return (
    <Link
      href={href}
      target={rest.target}
      rel={rest.rel}
      prefetch={rest.prefetch}
      className={clsx(base, variants[variant], sizes[size], className)}
    >
      {children}
    </Link>
  );
}

/** Primary CTA with a rule that grows on hover — used sparingly, in heroes. */
export function CtaLink({
  href,
  children,
  tone = "light",
  className
}: {
  href: string;
  children: React.ReactNode;
  tone?: "light" | "dark";
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={clsx(
        "group/cta inline-flex min-h-11 flex-col justify-center gap-2 font-display text-[1.35rem] leading-none transition-colors",
        tone === "dark" ? "text-bone hover:text-brand-tint" : "text-ink hover:text-brand",
        className
      )}
    >
      <span className="relative inline-block">
        {children}
        <span
          aria-hidden="true"
          className={clsx(
            "absolute -bottom-1.5 left-0 h-px w-full origin-left scale-x-100 transition-transform duration-300 ease-editorial",
            tone === "dark" ? "bg-brand" : "bg-brand"
          )}
        />
      </span>
    </Link>
  );
}
