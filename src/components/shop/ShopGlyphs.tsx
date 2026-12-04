import clsx from "clsx";
import { BagLine, PatternLine } from "@/components/home/JourneyGlyphs";

/**
 * Line marks for the shop's category strip. Drawn inline in `currentColor`
 * (24 grid) so no icon package is added. Beads are drawn as a dotted stroke:
 * a zero-length dash with round caps is a dot.
 */
type P = { className?: string; size?: number };

function Line({ className, size = 34, children }: P & { children: React.ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className={clsx("flex-none", className)}>
      {children}
    </svg>
  );
}

const BEADS = { strokeWidth: 2.6, strokeDasharray: "0.01 3.5" } as const;

export function BraceletMark(p: P) {
  return (
    <Line {...p}>
      <ellipse cx="12" cy="12" rx="8.500" ry="5.500" {...BEADS} />
      <ellipse cx="12" cy="12" rx="5" ry="3" strokeWidth="1.2" />
    </Line>
  );
}

export function EarringsMark(p: P) {
  return (
    <Line {...p}>
      <path d="M7 3.500c0 1.400 1.200 1.800 1.200 3.200M17 3.500c0 1.400-1.200 1.800-1.200 3.200" />
      <path d="M8.200 8.200 5.800 12l2.400 3.800 2.400-3.800ZM15.800 8.200 13.400 12l2.400 3.800 2.400-3.800Z" />
      <path d="M8.200 17.800v2.200M15.800 17.800v2.200" />
    </Line>
  );
}

export function NecklaceMark(p: P) {
  return (
    <Line {...p}>
      <path d="M3.500 5.500C4.500 14 8 17 12 17s7.500-3 8.500-11.500" {...BEADS} />
      <path d="m12 17.500-2.200 2.700L12 23l2.200-2.800Z" strokeWidth="1.4" />
    </Line>
  );
}

/** The mark for a category name; anything unrecognised gets the bead flower. */
export function CategoryMark({ name, size = 34 }: { name: string; size?: number }) {
  const n = name.toLowerCase();
  if (/(bracelet|bangle|cuff|wrist)/.test(n)) return <BraceletMark size={size} />;
  if (/earring/.test(n)) return <EarringsMark size={size} />;
  if (/(necklace|collar|choker|pendant)/.test(n)) return <NecklaceMark size={size} />;
  if (/(bag|purse|clutch)/.test(n)) return <BagLine size={size} />;
  return <PatternLine size={size} />;
}

export function HeartMark({ size = 20, filled }: { size?: number; filled?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M12 20.500S3.500 15 3.500 9.200A4.700 4.700 0 0 1 12 6.700a4.700 4.700 0 0 1 8.500 2.500C20.500 15 12 20.500 12 20.500Z" />
    </svg>
  );
}

export function EyeMark({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export function CartMark({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M3 4h2.500l2.200 11h10.300l2-8H6.800" />
      <circle cx="9.500" cy="19.500" r="1.400" />
      <circle cx="17" cy="19.500" r="1.400" />
    </svg>
  );
}

export function SearchMark({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" focusable="false">
      <circle cx="11" cy="11" r="6.500" />
      <path d="m16 16 4.500 4.500" />
    </svg>
  );
}
