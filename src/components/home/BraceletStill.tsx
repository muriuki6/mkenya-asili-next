"use client";

import { useMemo } from "react";
import clsx from "clsx";
import { buildPattern, isPlateCell } from "@/lib/bracelet/pattern";
import { beadHex, seedFromString } from "@/lib/bead-colors";

function tintHex(hex: string, amount: number): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const channels = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((value) =>
    Math.round(value + ((amount > 0 ? 255 : 0) - value) * Math.abs(amount))
  );
  return `rgb(${channels[0]} ${channels[1]} ${channels[2]})`;
}

/**
 * The bracelet, drawn flat.
 *
 * Two jobs, one drawing: it is what the server sends as the hero's poster, so
 * the first paint is a real object rather than an empty box, and it is what a
 * visitor without WebGL keeps for good. The bead grid, the palette and the
 * plate position all come from the same pattern the 3D object is strung from,
 * so handing over between the two is a change of light, not a change of object.
 */
export default function BraceletStill({
  colorway,
  label,
  className
}: {
  colorway: string;
  label: string;
  className?: string;
}) {
  const beads = useMemo(() => {
    const cols = 34;
    const rows = 5;
    const plateCols = 3;
    const pattern = buildPattern({ colorway, seed: seedFromString(colorway), cols, rows, plateCols });
    const rx = 30.5;
    const ry = 13.4;
    const bead = 5.8;

    type Bead = { x: number; y: number; r: number; fill: string; depth: number; shine: number };
    const list: Bead[] = [];
    const plate: { x: number; y: number; w: number; h: number } = { x: 0, y: 0, w: 0, h: 0 };

    for (let c = 0; c < cols; c++) {
      const a = ((c + 0.5) / cols) * Math.PI * 2;
      const sin = Math.sin(a);
      const cos = Math.cos(a);
      for (let r = 0; r < rows; r++) {
        const i = c * rows + r;
        const x = 50 + sin * rx;
        const y = 50 + cos * ry + (r - (rows - 1) / 2) * bead * 0.92;
        if (isPlateCell(cols, rows, plateCols, c, r)) continue;
        // Light from the upper left, so the near side of the band lifts.
        const facing = (sin * -0.42 + cos * 0.3 + 1) / 1.72;
        const depth = (cos + 1) / 2;
        list.push({
          x,
          y,
          r: bead / 2,
          fill: beadHex(pattern.palette.names[pattern.color[i]] ?? "black"),
          depth,
          shine: facing * 0.55 + 0.45
        });
      }
      if (isPlateCell(cols, rows, plateCols, c, 1)) {
        plate.x = 50 + sin * rx;
        plate.y = 50 + cos * ry;
        plate.w = (Math.PI * 2 * rx * plateCols) / cols;
        plate.h = (rows - 2) * bead * 0.92;
      }
    }
    list.sort((a, b) => a.depth - b.depth);
    return { list, plate };
  }, [colorway]);

  return (
    <svg
      viewBox="0 0 100 100"
      role="img"
      aria-label={label}
      className={clsx("absolute inset-0 h-full w-full", className)}
    >
      <defs>
        <filter id="bracelet-ground-shadow" x="-30%" y="-100%" width="160%" height="300%">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
        <radialGradient id="bead-glint" cx="28%" cy="24%" r="78%">
          <stop offset="0" stopColor="#fff" stopOpacity="0.78" />
          <stop offset="0.35" stopColor="#fff" stopOpacity="0.26" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        {beads.list.map((bead, i) => (
          <radialGradient key={i} id={`bead-gradient-${i}`} cx="28%" cy="24%" r="78%">
            <stop offset="0" stopColor={tintHex(bead.fill, 0.78)} />
            <stop offset="0.3" stopColor={tintHex(bead.fill, 0.27)} />
            <stop offset="0.68" stopColor={bead.fill} />
            <stop offset="1" stopColor={tintHex(bead.fill, -0.48)} />
          </radialGradient>
        ))}
      </defs>
      <ellipse
        cx="50"
        cy="76"
        rx="31"
        ry="4.2"
        fill="#000"
        opacity="0.34"
        filter="url(#bracelet-ground-shadow)"
      />
      <ellipse cx="50" cy="50" rx="31" ry="13.8" fill="none" stroke="#F1D89E" strokeWidth="0.45" opacity="0.42" />
      {beads.list.map((b, i) => (
        <g key={i} opacity={0.42 + b.depth * 0.58}>
          <circle
            cx={b.x}
            cy={b.y}
            r={b.r}
            fill={`url(#bead-gradient-${i})`}
            stroke="#090A0D"
            strokeWidth="0.42"
          />
          <circle
            cx={b.x - b.r * 0.28}
            cy={b.y - b.r * 0.3}
            r={b.r * 0.42}
            fill="url(#bead-glint)"
            opacity={0.48 + b.shine * 0.4}
          />
        </g>
      ))}
      <g opacity={0.9 + beads.plate.y / 200}>
        <rect
          x={beads.plate.x - beads.plate.w / 2}
          y={beads.plate.y - beads.plate.h / 2}
          width={beads.plate.w}
          height={beads.plate.h}
          rx={2.6}
          fill="#7B5A25"
          stroke="#E4BE69"
          strokeWidth="0.75"
        />
        <rect
          x={beads.plate.x - beads.plate.w * 0.42}
          y={beads.plate.y - beads.plate.h * 0.39}
          width={beads.plate.w * 0.84}
          height={beads.plate.h * 0.78}
          rx={2}
          fill="#191815"
          stroke="#332918"
          strokeWidth="0.45"
        />
        <circle cx={beads.plate.x - 2.1} cy={beads.plate.y} r="0.72" fill="#F5D58F" />
        <path
          d={`M ${beads.plate.x - 1.05} ${beads.plate.y - 2.1} A 2.1 2.1 0 0 1 ${beads.plate.x - 1.05} ${beads.plate.y + 2.1} M ${beads.plate.x + 0.05} ${beads.plate.y - 3.5} A 3.5 3.5 0 0 1 ${beads.plate.x + 0.05} ${beads.plate.y + 3.5}`}
          fill="none"
          stroke="#F5D58F"
          strokeWidth="0.72"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
