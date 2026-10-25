import type { ReactNode } from "react";
import { ProductImage } from "@/components/ui/ProductImage";

/** A story page. Every page paints its own ground, as in the prototype. */
export function Screen({ bg, children, className = "" }: { bg: string; children: ReactNode; className?: string }) {
  return <div className={`${bg} min-h-[calc(100vh-44px)] pb-24 ${className}`}>{children}</div>;
}

export const TILE_TONES = {
  orange: "bg-orange-500",
  purple: "bg-purple-600",
  red: "bg-red-600",
  green: "bg-green-600",
  blue: "bg-blue-600",
  pink: "bg-pink-600"
} as const;

/** Solid coloured square with a white icon (the Explore tiles). */
export function IconTile({ tone, children, size = 40 }: { tone: keyof typeof TILE_TONES; children: ReactNode; size?: number }) {
  return (
    <span className={`grid flex-none place-items-center rounded-xl text-white ${TILE_TONES[tone]}`} style={{ width: size, height: size }}>
      {children}
    </span>
  );
}

const SOFT = {
  purple: "bg-purple-100 text-purple-600",
  amber: "bg-amber-100 text-amber-600",
  green: "bg-green-100 text-green-600",
  rose: "bg-rose-100 text-rose-600",
  gray: "bg-gray-100 text-gray-400",
  blue: "bg-blue-100 text-blue-600",
  red: "bg-red-100 text-red-600"
} as const;

/** Pale tile with a coloured icon (card headers, list rows). */
export function SoftTile({ tone, children, size = 28 }: { tone: keyof typeof SOFT; children: ReactNode; size?: number }) {
  return (
    <span className={`grid flex-none place-items-center rounded-lg ${SOFT[tone]}`} style={{ width: size, height: size }}>
      {children}
    </span>
  );
}

export function Card({ children, className = "", as: Tag = "section" }: { children: ReactNode; className?: string; as?: "section" | "div" | "li" | "article" }) {
  return <Tag className={`sp-card-shadow rounded-2xl border border-gray-100 bg-white ${className}`}>{children}</Tag>;
}

/** Small spaced capitals above a heading ("YOUR JOURNEY"). */
export function Caption({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`text-[9.5px] font-medium uppercase tracking-[0.14em] text-gray-400 ${className}`}>{children}</p>;
}

export function Heading({ children, id, className = "" }: { children: ReactNode; id?: string; className?: string }) {
  return <h2 id={id} className={`font-display text-[16px] leading-snug text-sp-red ${className}`}>{children}</h2>;
}

export function Body({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`whitespace-pre-line text-[12.5px] leading-relaxed text-gray-700 ${className}`}>{children}</p>;
}

/** A square portrait, or the neutral placeholder when no photograph has been added. */
export function Portrait({
  src,
  alt,
  colors,
  className = "",
  swatchSize = 120
}: {
  src: string | null;
  alt: string;
  colors: string;
  className?: string;
  swatchSize?: number;
}) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} className={`object-cover ${className}`} loading="eager" decoding="async" />;
  }
  return (
    <ProductImage imageId={null} alt={alt} placeholderSize="sm" className={className} />
  );
}

/** The sp-grad call-to-action block used at the foot of several pages. */
export function GradBlock({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section className={`sp-grad relative overflow-hidden rounded-2xl p-5 text-white ${className}`}>
      <span aria-hidden="true" className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-white/[0.07]" />
      <div className="relative">{children}</div>
    </section>
  );
}

export const GOLD = "text-sp-gold";
