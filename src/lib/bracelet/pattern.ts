import { beadHex, hexToRgb, isBeadColor, parseColorway } from "@/lib/bead-colors";

/**
 * Bead layout for the interactive bracelet.
 *
 * -- On cultural attribution -------------------------------------------------
 * These are *Kenyan-inspired geometric arrangements*: deliberate borders,
 * chevrons, lozenges and stripes built from a documented colourway, in the
 * vocabulary that beadwork across Kenya uses. They are deliberately NOT
 * presented as a named community's specific traditional pattern - this
 * platform's own rule is that a pattern is only ever attributed to a community
 * when that attribution is documented. A real piece's maker and community are
 * named in text; this geometry illustrates its colourway.
 * --------------------------------------------------------------------------
 *
 * The band is a real bead grid - `cols` beads around the wrist, `rows` across
 * the width, packed so neighbours touch. Panels are separated by single-bead
 * dividers and framed by cream edge rows, which is what gives beadwork its
 * structure: colour is placed, never scattered.
 *
 * Every motif is mirrored about the middle row, because a hand-strung band is
 * read from both sides of the wrist, and adjacent panels never repeat their
 * figure colour, so the run reads as one continuous piece of work.
 */

export const FRAME_COLOR = "white";
export const DIVIDER_COLOR = "gold";
export const GROUND_COLOR = "black";

export type Palette = {
  /** Display (sRGB) components in 0..1, one per entry. */
  rgb: [number, number, number][];
  /** Colour name -> palette index. */
  index: Record<string, number>;
  /** Palette index -> colour name, so the renderer can tune the material. */
  names: string[];
};

export type BeadPattern = {
  /** Beads around the wrist. */
  cols: number;
  /** Bead rows across the width of the band. */
  rows: number;
  /** Palette entry per bead, indexed `col * rows + row`. */
  color: Uint8Array;
  /** Per-bead radius multiplier, +/-3%: hand-strung beads are never identical. */
  size: Float32Array;
  /** Per-bead seed, 0..1, driving position, tilt and tone variation. */
  seed: Float32Array;
  palette: Palette;
  /** Bead columns occupied by the NFC tag, centred on angle 0. */
  plateCols: number;
};

/** Deterministic PRNG, so a given piece always renders the same bracelet. */
function mulberry32(a: number) {
  let s = a >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Build the palette: the piece's own colourway first, so its documented
 * colours dominate, then the structural colours the motifs are drawn with.
 */
export function buildPalette(colorway: string[]): Palette {
  const names: string[] = [];
  const push = (n: string) => {
    if (!names.includes(n)) names.push(n);
  };

  for (const n of colorway) if (isBeadColor(n)) push(n);
  for (const n of [FRAME_COLOR, DIVIDER_COLOR, GROUND_COLOR]) push(n);

  const rgb = names.map((n) => hexToRgb(beadHex(n)));
  const index: Record<string, number> = {};
  names.forEach((n, i) => {
    index[n] = i;
  });
  return { rgb, index, names };
}

type Motif = "chevron" | "diamond" | "bars" | "triangle" | "checker" | "step" | "cross" | "plain";

/**
 * The panel vocabulary. `plain` is a rest panel - a run of solid colour that
 * gives the eye somewhere to land between the busy ones.
 */
const MOTIFS: Motif[] = ["chevron", "diamond", "bars", "triangle", "checker", "step", "cross", "plain"];

/** Colour of one cell inside a motif panel, in panel-local coordinates. */
function motifColor(
  motif: Motif,
  u: number,
  v: number,
  width: number,
  rows: number,
  ground: number,
  figure: number,
  accent: number
): number {
  const mid = (rows - 1) / 2;
  const half = Math.max(1, (width - 1) / 2);
  const dRow = Math.abs(v - mid) / Math.max(mid, 1);
  const dCol = Math.abs(u - half) / Math.max(half, 1);
  // Distance from the middle row, counted in whole rows: the zig-zag spine of
  // a chevron and the stripes of a bar panel are both driven by this.
  const step = Math.abs(v - mid);

  switch (motif) {
    case "chevron":
      // A V running the length of the band, mirrored top and bottom.
      return (u + step * 2) % 4 === 0 ? figure : ground;
    case "diamond": {
      // A lozenge with a ring of divider colour around it.
      const d = dCol + dRow;
      if (d < 0.5) return figure;
      if (d < 0.95) return accent;
      return ground;
    }
    case "bars":
      // Stripes across the width, in the figure and accent colours.
      return v % 2 === 0 ? figure : accent;
    case "triangle": {
      // A pyramid growing out from the middle row.
      const reach = (dRow + 1) * half;
      return dCol * half <= reach ? figure : ground;
    }
    case "step": {
      // A staircase: each column steps one row further from the centre.
      const limit = half - Math.round(dCol * half * 2);
      return dRow * half <= limit + 0.01 ? figure : ground;
    }
    case "cross": {
      // A spine down the middle with arms reaching to the frame.
      if (dCol < 0.16) return figure;
      if (Math.abs(u - half) < 0.6 && dRow < 0.55) return figure;
      return accent;
    }
    case "checker":
      return (Math.floor(u / 2) + Math.floor(v / 2)) % 2 === 0 ? figure : ground;
    case "plain":
    default:
      return ground;
  }
}

/**
 * Column index expressed as a signed distance from the tag, in -cols/2..cols/2.
 * The tag straddles the seam, so the second half of the columns counts back
 * towards zero: column `cols - 1` is `-1`, the column just past the tag.
 */
export function signedColumn(cols: number, col: number): number {
  return col < cols / 2 ? col : col - cols;
}

/** True when a column sits under the NFC plate rather than carrying a full panel. */
export function isTagColumn(cols: number, plateCols: number, col: number): boolean {
  return Math.abs(signedColumn(cols, col)) < Math.ceil(plateCols / 2);
}

/**
 * True for the beads the plate is set over.
 *
 * The plate takes the middle rows of its columns only, never the band edges:
 * a real tag is fitted *into* the beadwork and the stringing frame runs
 * unbroken over the top and bottom of it.
 */
export function isPlateCell(
  cols: number,
  rows: number,
  plateCols: number,
  col: number,
  row: number
): boolean {
  return isTagColumn(cols, plateCols, col) && row > 0 && row < rows - 1;
}

export function buildPattern({
  colorway,
  seed,
  cols,
  rows,
  plateCols = 5
}: {
  /** The design's stored colourway, comma separated. */
  colorway: string;
  seed: number;
  cols: number;
  rows: number;
  plateCols?: number;
}): BeadPattern {
  const rnd = mulberry32(seed);
  const palette = buildPalette(parseColorway(colorway));

  const design = colorway
    .split(",")
    .map((c) => c.trim().toLowerCase())
    .filter((c) => isBeadColor(c) && c !== GROUND_COLOR);

  // The design's own colours are the figures. Black is the ground when the
  // design names it - strung beadwork is almost always read as light figures
  // on a dark ground - otherwise the first colour is the ground and the rest
  // are figures.
  const wantsBlack = design.includes(GROUND_COLOR) || design.length === 0;
  const figures = (wantsBlack ? design : design.slice(1)).filter((c) => c !== GROUND_COLOR);
  const groundName = wantsBlack ? GROUND_COLOR : design[0] ?? "red";
  const ground = palette.index[groundName];
  const figuresIdx = figures.map((c) => palette.index[c]);
  if (figuresIdx.length === 0) figuresIdx.push(palette.index["gold"]);

  const frame = palette.index[FRAME_COLOR];
  const divider = palette.index[DIVIDER_COLOR];
  const black = palette.index[GROUND_COLOR];

  const color = new Uint8Array(cols * rows);
  const size = new Float32Array(cols * rows);
  const beadSeed = new Float32Array(cols * rows);

  // The tag is centred on angle 0. Columns are numbered from the far side of
  // the band, so the free run of the band is the second half of the columns.
  const half = Math.ceil(plateCols / 2);

  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const i = c * rows + r;
      // Glass trade beads vary by a millimetre or two; that variance is most of
      // what separates strung work from a printed grid.
      size[i] = 1 + (rnd() - 0.5) * 0.07;
      beadSeed[i] = rnd();
      color[i] = ground;
    }
  }

  // Lay the band out as repeated panel units starting after the tag. Each unit
  // is a cream column, a panel body, then a divider column. `free` is every
  // column the plate does not take, so the run closes cleanly behind it.
  const free = cols - (2 * half + 1);
  const panelCount = Math.max(3, Math.min(12, Math.round(free / 7.5)));
  const budget = free - 2 * panelCount;
  const perPanel = Math.max(2, Math.min(7, Math.floor(budget / panelCount)));
  const remainder = budget - perPanel * panelCount;
  const widths = Array.from({ length: panelCount }, (_, i) => perPanel + (i < remainder ? 1 : 0));

  let c = half + 1;
  let motif = MOTIFS[Math.floor(rnd() * MOTIFS.length)];
  let figure = figuresIdx[Math.floor(rnd() * figuresIdx.length)];
  for (let p = 0; p < widths.length; p++) {
    // Never run the same figure twice in a row, and never repeat a motif
    // back to back: the sequence has to survive being read in either
    // direction around the wrist.
    let next = MOTIFS[Math.floor(rnd() * MOTIFS.length)];
    if (next === motif) next = MOTIFS[(MOTIFS.indexOf(next) + 3) % MOTIFS.length];
    motif = next;
    if (figuresIdx.length > 1) {
      let f = figuresIdx[Math.floor(rnd() * figuresIdx.length)];
      if (f === figure) f = figuresIdx[(figuresIdx.indexOf(f) + 1) % figuresIdx.length];
      figure = f;
    }
    const width = widths[p];
    // Cream grounds the accent so the figure colour always reads as the subject.
    const accent = rnd() < 0.6 ? divider : frame;

    // A cream column opens the panel.
    for (let r = 0; r < rows; r++) color[c * rows + r] = frame;
    c++;

    for (let u = 0; u < width; u++) {
      for (let r = 0; r < rows; r++) {
        const i = c * rows + r;
        if (r === 0 || r === rows - 1 || u === 0 || u === width - 1) {
          color[i] = frame;
          continue;
        }
        color[i] = motifColor(motif, u, r, width, rows, ground, figure, accent);
      }
      c++;
    }

    // A divider column closes it.
    for (let r = 0; r < rows; r++) color[c * rows + r] = r === 0 || r === rows - 1 ? frame : divider;
    c++;
  }

  // The tag's own bead columns are drawn as the tag itself. The two columns
  // either side keep a gold frame so the plate reads as set into the band
  // rather than stuck on top of it, and the middle rows of the tag's own
  // columns are dark, standing in for the plate.
  for (let s = -half; s <= half; s++) {
    const c2 = (((s + cols) % cols) + cols) % cols;
    const shoulder = s === -half || s === half;
    for (let r = 0; r < rows; r++) {
      if (r === 0 || r === rows - 1) continue; // the stringing frame runs over it
      color[c2 * rows + r] = shoulder ? divider : black;
    }
  }

  // The stringing frame: a cream line along both edges of the whole band,
  // with an occasional dark bead so the edge never reads as a flat stripe.
  for (let x = 0; x < cols; x++) {
    const dark = rnd() < 0.14;
    color[x * rows] = dark ? black : frame;
    color[x * rows + (rows - 1)] = dark ? black : frame;
  }

  return { cols, rows, color, size, seed: beadSeed, palette, plateCols };
}
