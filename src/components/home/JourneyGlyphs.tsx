import clsx from "clsx";

/**
 * Marks for "The problem" and "The loop" sections. Drawn inline in
 * `currentColor`, so no icon package is added and each takes the colour of the
 * circle it sits in. Solid marks (32 grid) go in coloured circles; line marks
 * (24 grid) go in blush circles.
 */

type P = { className?: string; size?: number };

function Solid({ className, size = 28, children }: P & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={clsx("flex-none", className)}
    >
      {children}
    </svg>
  );
}

function Line({ className, size = 26, children }: P & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={clsx("flex-none", className)}
    >
      {children}
    </svg>
  );
}

/* ───────────── solid: the loop ───────────── */

/** Beadwork: a diamond built from small diamond beads. */
export function CraftGlyph(p: P) {
  const centres: Array<[number, number]> = [
    [16, 5.5], [10.8, 10.7], [21.2, 10.7], [5.6, 16], [16, 16], [26.4, 16], [10.8, 21.3], [21.2, 21.3], [16, 26.5]
  ];
  return (
    <Solid {...p}>
      {centres.map(([x, y], i) => (
        <path key={i} d={`M${x} ${y - 3.3}L${x + 3.3} ${y}L${x} ${y + 3.3}L${x - 3.3} ${y}Z`} />
      ))}
    </Solid>
  );
}

/** A station: a small building with a door. */
export function StationGlyph(p: P) {
  return (
    <Solid {...p}>
      <path
        fillRule="evenodd"
        d="M16 3.2 2.6 14.4h3.7V27.2c0 .9.7 1.6 1.6 1.6h16.2c.9 0 1.6-.7 1.6-1.6V14.4h3.7L16 3.2ZM13 28.8v-8.2a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v8.2h-6Z"
      />
    </Solid>
  );
}

/** Customer: a cart. */
export function CartGlyph(p: P) {
  return (
    <Solid {...p}>
      <path d="M9.300 9.400h18.800l-2.700 9.500a1.700 1.700 0 0 1-1.600 1.200H12.200Z" />
      <path
        d="M2.800 5.200h3.800l3 15.300h13.300"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.500"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12.400" cy="25.400" r="2.300" />
      <circle cx="22.200" cy="25.400" r="2.300" />
    </Solid>
  );
}

/** Community impact: a leaf, drawn in line so its vein shows. */
export function LeafGlyph(p: P) {
  return (
    <Solid {...p}>
      <g fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round">
        <path d="M27.200 4.800C14 4.800 6 11.300 6 19.600c0 2.400.7 4.300 1.900 5.700 1.400 1.600 3.500 2.500 6 2.500 8.600 0 13.300-9.700 13.300-23Z" />
        <path d="M4.200 29c3-7.600 8-13.200 15.200-17.600" />
      </g>
    </Solid>
  );
}

/* ───────────── line: "The Mkenya Asili way" ───────────── */

export function BookLine(p: P) {
  return (
    <Line {...p}>
      <path d="M3.5 5.700C3.500 4.800 4.200 4 5.200 4H11v14.500H5.200c-1 0-1.700-.7-1.700-1.600Z" />
      <path d="M20.500 5.700c0-.9-.7-1.700-1.700-1.700H13v14.500h5.800c1 0 1.700-.7 1.700-1.600Z" />
      <path d="M11 19.500c-.6 1-1.700 1.500-3 1.500M13 19.500c.6 1 1.700 1.500 3 1.500" />
    </Line>
  );
}

export function PeopleLine(p: P) {
  return (
    <Line {...p}>
      <circle cx="12" cy="8" r="3" />
      <path d="M6 19.200c0-3.500 2.700-5.700 6-5.700s6 2.200 6 5.700" />
      <circle cx="5" cy="10" r="2" />
      <path d="M1.600 17.400c0-2.200 1.400-3.700 3.400-3.700" />
      <circle cx="19" cy="10" r="2" />
      <path d="M22.400 17.400c0-2.200-1.400-3.700-3.400-3.700" />
    </Line>
  );
}

export function PatternLine(p: P) {
  return (
    <Line {...p}>
      <circle cx="12" cy="12" r="2" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <ellipse key={a} cx="12" cy="6.400" rx="2.100" ry="3.200" transform={`rotate(${a} 12 12)`} />
      ))}
    </Line>
  );
}

export function BoxLine(p: P) {
  return (
    <Line {...p}>
      <path d="M12 3 4 7.300v9.400L12 21l8-4.300V7.300Z" />
      <path d="m4 7.300 8 4.400 8-4.400M12 11.700V21" />
    </Line>
  );
}

export function LinkLine(p: P) {
  return (
    <Line {...p}>
      <path d="M10.200 13.800a3.600 3.600 0 0 0 5.100 0l3.100-3.100a3.600 3.600 0 0 0-5.100-5.100l-1 1" />
      <path d="M13.800 10.200a3.600 3.600 0 0 0-5.100 0l-3.100 3.100a3.600 3.600 0 0 0 5.100 5.100l1-1" />
    </Line>
  );
}

export function BagLine(p: P) {
  return (
    <Line {...p}>
      <path d="M5.500 8h13l1 12.500h-15Z" />
      <path d="M9 8V6.500a3 3 0 0 1 6 0V8" />
    </Line>
  );
}
