"use client";

import { useMemo } from "react";
import clsx from "clsx";
import { buildPattern, isPlateCell } from "@/lib/bracelet/pattern";
import { beadHex, seedFromString } from "@/lib/bead-colors";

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
    const plateCols = 4;
    const pattern = buildPattern({ colorway, seed: seedFromString(colorway), cols, rows, plateCols });
    const rx = 30.5;
    const ry = 13.4;
    const bead = 5.4;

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
      {beads.list.map((b, i) => (
        <g key={i} opacity={0.28 + b.depth * 0.72}>
          <circle cx={b.x} cy={b.y} r={b.r} fill={b.fill} />
          <circle
            cx={b.x - b.r * 0.28}
            cy={b.y - b.r * 0.3}
            r={b.r * 0.3}
            fill="#fff"
            opacity={0.1 + b.shine * 0.2}
          />
        </g>
      ))}
      <g opacity={0.9 + beads.plate.y / 200}>
        <rect
          x={beads.plate.x - beads.plate.w / 2}
          y={beads.plate.y - beads.plate.h / 2}
          width={beads.plate.w}
          height={beads.plate.h}
          rx={2.2}
          fill="#C9962F"
        />
        <rect
          x={beads.plate.x - beads.plate.w / 2 + 0.6}
          y={beads.plate.y - beads.plate.h / 2 + 0.6}
          width={beads.plate.w - 1.2}
          height={beads.plate.h - 1.2}
          rx={1.8}
          fill="#E5B95A"
          opacity={0.55}
        />
      </g>
    </svg>
  );
}
