const COLS = 66;
const ROWS = 7;
const PLATE_COLS = 6;
const MID = (ROWS - 1) / 2;
const TAU = Math.PI * 2;
const RGB: Record<string, [number, number, number]> = {
  red: [196, 38, 46], white: [244, 239, 230], green: [31, 122, 76],
  gold: [214, 162, 58], blue: [38, 80, 154], black: [26, 21, 18]
};

function mulberry(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function weave(seed: number): string[][] {
  const random = mulberry(seed);
  const grid = Array.from({ length: COLS }, () => Array<string>(ROWS).fill("black"));
  for (let row = 0; row < ROWS; row++) {
    grid[0][row] = "gold";
    grid[PLATE_COLS - 1][row] = "gold";
    for (let col = 1; col < PLATE_COLS - 1; col++) grid[col][row] = "black";
  }

  const bases = ["red", "black", "blue", "green"];
  let baseIndex = Math.floor(random() * bases.length);
  let col = PLATE_COLS;
  const accents = ["white", "gold"];
  while (col < COLS) {
    const separator = random() < 0.5 ? "gold" : "white";
    for (let row = 0; row < ROWS; row++) grid[col][row] = separator;
    col++;
    if (col >= COLS - 1) break;

    const width = 3 + Math.floor(random() * 4);
    const base = bases[baseIndex % bases.length];
    baseIndex += 1 + Math.floor(random() * 2);
    const motif = ["solid", "chevron", "diamond", "bars"][Math.floor(random() * 4)];
    const accent = accents[Math.floor(random() * accents.length)];
    for (let u = 0; u < width && col < COLS - 1; u++, col++) {
      for (let row = 0; row < ROWS; row++) {
        const distance = Math.abs(row - MID);
        let color = base;
        if (row === 0 || row === ROWS - 1) color = "white";
        else if (motif === "chevron" && (u + distance) % 4 === 0) color = "white";
        else if (motif === "diamond") {
          const center = (width - 1) / 2;
          const d = Math.abs(u - center) / Math.max(center, 1) + distance / MID;
          color = d < 0.55 ? "white" : d < 0.95 ? accent : base;
        } else if (motif === "bars" && row % 2 === 0) color = accent;
        grid[col][row] = color;
      }
    }
  }
  for (let row = 0; row < ROWS; row++) grid[COLS - 1][row] = "gold";
  return grid;
}

export type TagRect = { x: number; y: number; w: number; h: number; visible: boolean };

/** Canvas 2D bracelet from bracelet-exact-from-artifact.html, adapted for the live homepage. */
export class ArtifactBracelet {
  private readonly canvas: HTMLCanvasElement;
  private readonly context: CanvasRenderingContext2D;
  private readonly reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  private readonly abort = new AbortController();
  private observer: IntersectionObserver | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private visible = true;
  private frameId = 0;
  private last = 0;
  private weaveAt = performance.now();
  private grid: string[][];
  private rotation: number;
  private velocity = 0;
  private dragging = false;
  private moved = 0;
  private lastX = 0;
  private pointer = { x: 0, y: 0, on: false };
  private ripples: Array<{ x: number; y: number; at: number }> = [];
  private easing: { from: number; to: number; at: number; duration: number; resolve: () => void } | null = null;
  private locked = false;
  private pulseUntil = 0;
  private width = 1;
  private height = 1;
  private radius = 1;
  private bead = 1;
  private rowHeight = 1;
  private bandHeight = 1;
  private ellipseY = 1;
  private lastInteract = -Infinity;
  private seed = 7;
  private onTap: () => void;
  private onDrag: () => void;
  private onHover: (hovering: boolean) => void;
  private hovering = false;
  private didFinishIntro = false;
  onReady?: () => void;

  /** How wide the band is drawn, as a share of the canvas width. */
  private radiusScale = 0.38;
  /** Darkness of the shadow under the band (lighter on a white page). */
  private shadowAlpha = 0.5;
  /** Canvas height as a share of its width. */
  private heightRatio = 0.68;

  constructor(
    canvas: HTMLCanvasElement,
    options: {
      onTap?: () => void;
      onDrag?: () => void;
      onHover?: (hovering: boolean) => void;
      radiusScale?: number;
      shadowAlpha?: number;
      heightRatio?: number;
    }
  ) {
    const context = canvas.getContext("2d", { alpha: true });
    if (!context) throw new Error("The browser could not create a 2D canvas context.");
    this.canvas = canvas;
    this.context = context;
    this.onTap = options.onTap ?? (() => {});
    this.onDrag = options.onDrag ?? (() => {});
    this.onHover = options.onHover ?? (() => {});
    this.radiusScale = options.radiusScale ?? this.radiusScale;
    this.shadowAlpha = options.shadowAlpha ?? this.shadowAlpha;
    this.heightRatio = options.heightRatio ?? this.heightRatio;
    this.grid = weave(this.seed);
    this.rotation = this.plateTarget + 1.15;
    this.resize();
    this.bind();
    this.last = performance.now();
    this.draw(this.last);
    this.frameId = requestAnimationFrame(this.frame);
  }

  private get plateTarget() {
    return -(PLATE_COLS / 2 / COLS) * TAU;
  }

  private plateScreen() {
    const angle = (PLATE_COLS / 2 / COLS) * TAU + this.rotation;
    return {
      x: this.width / 2 + this.radius * Math.sin(angle),
      y: this.height / 2 + this.ellipseY * Math.cos(angle),
      z: Math.cos(angle)
    };
  }

  tagScreen(): TagRect {
    const plate = this.plateScreen();
    return {
      x: plate.x,
      y: plate.y,
      w: this.bead * PLATE_COLS,
      h: this.bandHeight,
      visible: plate.z > 0
    };
  }

  faceTag(duration = 620) {
    this.locked = true;
    return this.easeTo(this.plateTarget, duration);
  }

  pulseTag() {
    const plate = this.plateScreen();
    const now = performance.now();
    for (let i = 0; i < 3; i++) this.ripples.push({ x: plate.x, y: plate.y, at: now + i * 260 });
    this.pulseUntil = now + 1800;
  }

  release() {
    this.locked = false;
    this.lastInteract = performance.now();
  }

  reweave() {
    this.seed = this.seed * 7 + 3;
    this.grid = weave(this.seed);
    this.weaveAt = performance.now();
  }

  destroy() {
    cancelAnimationFrame(this.frameId);
    this.abort.abort();
    this.observer?.disconnect();
    this.resizeObserver?.disconnect();
  }

  private easeTo(target: number, duration: number) {
    const diff = ((target - this.rotation + Math.PI) % TAU + TAU) % TAU - Math.PI;
    this.velocity = 0;
    return new Promise<void>((resolve) => {
      this.easing = { from: this.rotation, to: this.rotation + diff, at: performance.now(), duration, resolve };
    });
  }

  private resize() {
    const width = this.canvas.parentElement?.clientWidth || 320;
    const height = Math.round(width * this.heightRatio);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
    this.canvas.style.height = `${height}px`;
    this.context.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.width = width;
    this.height = height;
    this.radius = width * this.radiusScale;
    this.bead = (TAU * this.radius) / COLS;
    this.rowHeight = this.bead * 0.95;
    this.bandHeight = ROWS * this.rowHeight;
    this.ellipseY = this.radius * 0.36;
  }

  private bind() {
    const signal = this.abort.signal;
    const canvas = this.canvas;
    canvas.addEventListener("pointerdown", (event) => {
      this.dragging = true;
      this.moved = 0;
      this.lastX = event.clientX;
      this.velocity = 0;
      this.easing = null;
      try { canvas.setPointerCapture(event.pointerId); } catch { /* best effort */ }
    }, { signal });
    canvas.addEventListener("pointermove", (event) => {
      const rect = canvas.getBoundingClientRect();
      this.pointer.x = (event.clientX - rect.left) * (this.width / rect.width);
      this.pointer.y = (event.clientY - rect.top) * (this.height / rect.height);
      this.pointer.on = true;
      const plate = this.plateScreen();
      const over = !this.dragging && plate.z > 0 && Math.abs(this.pointer.x - plate.x) < this.width * 0.12 && Math.abs(this.pointer.y - plate.y) < this.bandHeight / 2 + 12;
      if (over !== this.hovering) {
        this.hovering = over;
        this.onHover(over);
      }
      if (!this.dragging || this.locked) return;
      const dx = event.clientX - this.lastX;
      this.lastX = event.clientX;
      this.moved += Math.abs(dx);
      const delta = dx / this.radius;
      this.rotation += delta;
      this.velocity = delta;
      this.lastInteract = performance.now();
      if (this.moved > 6) this.onDrag();
    }, { signal });
    const up = (event: PointerEvent) => {
      if (!this.dragging) return;
      this.dragging = false;
      if (this.moved >= 6) return;
      const rect = canvas.getBoundingClientRect();
      const x = (event.clientX - rect.left) * (this.width / rect.width);
      const y = (event.clientY - rect.top) * (this.height / rect.height);
      const plate = this.plateScreen();
      if (plate.z > 0 && Math.abs(x - plate.x) < this.width * 0.12 && Math.abs(y - plate.y) < this.bandHeight / 2 + 12) this.onTap();
    };
    canvas.addEventListener("pointerup", up, { signal });
    canvas.addEventListener("pointercancel", () => { this.dragging = false; }, { signal });
    canvas.addEventListener("pointerleave", () => {
      if (!this.dragging) this.pointer.on = false;
      if (this.hovering) {
        this.hovering = false;
        this.onHover(false);
      }
    }, { signal });
    if (typeof IntersectionObserver !== "undefined") {
      this.observer = new IntersectionObserver((entries) => { this.visible = entries[0]?.isIntersecting ?? true; });
      this.observer.observe(canvas);
    }
    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      if (canvas.parentElement) this.resizeObserver.observe(canvas.parentElement);
    } else {
      window.addEventListener("resize", () => this.resize(), { signal });
    }
  }

  private frame = (now: number) => {
    this.frameId = requestAnimationFrame(this.frame);
    const delta = Math.min(64, now - this.last);
    this.last = now;
    if (!this.visible || document.hidden) return;
    if (this.easing) {
      const p = Math.min(1, (now - this.easing.at) / (this.reducedMotion ? 1 : this.easing.duration));
      const eased = 1 - Math.pow(1 - p, 3);
      this.rotation = this.easing.from + (this.easing.to - this.easing.from) * eased;
      if (p >= 1) {
        const resolve = this.easing.resolve;
        this.easing = null;
        resolve();
      }
    } else if (!this.dragging) {
      if (Math.abs(this.velocity) > 0.0002) {
        this.rotation += this.velocity;
        this.velocity *= 0.94;
      } else if (!this.locked && !this.reducedMotion && now - this.lastInteract > 1400) {
        this.rotation += delta * 0.00026;
      }
    }
    this.draw(now);
    if (!this.didFinishIntro && now - this.weaveAt > (COLS - PLATE_COLS) * 13 + 320) {
      this.didFinishIntro = true;
      this.onReady?.();
    }
  };

  private draw(now: number) {
    const ctx = this.context;
    const { width: w, height: h, radius, rowHeight, bandHeight, ellipseY, bead } = this;
    const cx = w / 2;
    const cy = h / 2;
    ctx.clearRect(0, 0, w, h);

    // Grounding shadow directly below the band.
    ctx.save();
    ctx.translate(cx, cy + ellipseY + bandHeight * 0.62);
    ctx.scale(1, 0.2);
    const shadow = ctx.createRadialGradient(0, 0, 4, 0, 0, radius * 1.1);
    shadow.addColorStop(0, `rgba(0,0,0,${this.shadowAlpha})`);
    shadow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = shadow;
    ctx.fillRect(-radius * 1.3, -radius * 1.3, radius * 2.6, radius * 2.6);
    ctx.restore();

    this.ripples = this.ripples.filter((ripple) => now - ripple.at < 1800);
    const glowRadiusSquared = 2 * Math.pow(radius * 0.12, 2);
    const glow = (x: number, y: number) => {
      let amount = 0;
      if (this.pointer.on && !this.locked) {
        const dx = x - this.pointer.x;
        const dy = y - this.pointer.y;
        amount += 0.4 * Math.exp(-(dx * dx + dy * dy) / glowRadiusSquared);
      }
      for (const ripple of this.ripples) {
        const age = (now - ripple.at) / 1800;
        if (age < 0) continue;
        const distance = Math.hypot(x - ripple.x, y - ripple.y);
        const ringRadius = (now - ripple.at) * 0.36;
        amount += 0.9 * (1 - age) * Math.exp(-Math.pow(distance - ringRadius, 2) / (2 * 16 * 16));
      }
      return amount;
    };

    const columns = Array.from({ length: COLS }, (_, col) => {
      const angle = ((col + 0.5) / COLS) * TAU + this.rotation;
      return { col, sin: Math.sin(angle), z: Math.cos(angle) };
    }).sort((a, b) => a.z - b.z);

    for (const column of columns) {
      const col = column.col;
      const back = column.z < 0;
      const yOffset = ellipseY * column.z;
      if (col < PLATE_COLS) {
        const left = (col / COLS) * TAU + this.rotation;
        const right = ((col + 1) / COLS) * TAU + this.rotation;
        const xLeft = cx + radius * Math.sin(left);
        const xRight = cx + radius * Math.sin(right);
        const yLeft = cy + ellipseY * Math.cos(left);
        const yRight = cy + ellipseY * Math.cos(right);
        const halfBand = bandHeight / 2;
        const z = Math.cos((left + right) / 2);
        const shade = z < 0 ? 0.3 + 0.2 * -z : 0.55 + 0.45 * z;
        const rgb = RGB[this.grid[col][0]] ?? RGB.black;
        const light = glow((xLeft + xRight) / 2, (yLeft + yRight) / 2) * 0.5;
        ctx.fillStyle = `rgb(${rgb.map((channel) => Math.min(255, channel * (shade + light) | 0)).join(",")})`;
        ctx.strokeStyle = ctx.fillStyle;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(xLeft, yLeft - halfBand);
        ctx.lineTo(xRight, yRight - halfBand);
        ctx.lineTo(xRight, yRight + halfBand);
        ctx.lineTo(xLeft, yLeft + halfBand);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        continue;
      }

      const reveal = (now - this.weaveAt - (col - PLATE_COLS) * 13) / 320;
      const growth = reveal < 0 ? 0 : reveal > 1 ? 1 : 1 - Math.pow(1 - reveal, 3);
      if (growth <= 0) continue;
      const beadX = cx + radius * column.sin;
      const width = Math.max(bead * 0.5 * Math.abs(column.z), 0.6) * growth;
      const height = rowHeight * 0.5 * 0.94 * growth;
      const baseShade = back ? 0.3 + 0.24 * -column.z : 0.5 + 0.5 * column.z;
      for (let row = 0; row < ROWS; row++) {
        const beadY = cy + yOffset + (row - MID) * rowHeight;
        const shade = baseShade + glow(beadX, beadY);
        const rgb = RGB[this.grid[col][row]] ?? RGB.black;
        ctx.fillStyle = `rgb(${rgb.map((channel) => Math.min(255, channel * shade | 0)).join(",")})`;
        ctx.beginPath();
        ctx.ellipse(beadX, beadY, width, height, 0, 0, TAU);
        ctx.fill();
        if (!back && column.z > 0.15) {
          ctx.fillStyle = `rgba(255,255,255,${0.26 * column.z * growth})`;
          ctx.beginPath();
          ctx.ellipse(beadX - width * 0.25, beadY - height * 0.32, width * 0.34, height * 0.3, 0, 0, TAU);
          ctx.fill();
        }
      }
    }

    // The NFC mark is drawn directly on the dark plate beads, as in the artifact.
    const plate = this.plateScreen();
    if (plate.z > 0.2) {
      const pulse = now < this.pulseUntil;
      const size = rowHeight * 0.95;
      ctx.save();
      ctx.translate(plate.x, plate.y);
      ctx.scale(plate.z, 1);
      ctx.strokeStyle = pulse ? "#FFE3A0" : "#E5B95A";
      ctx.fillStyle = ctx.strokeStyle;
      ctx.lineWidth = Math.max(2, size * 0.16);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(-size * 1.1, 0, size * 0.16, 0, TAU);
      ctx.fill();
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath();
        ctx.arc(-size * 1.1, 0, size * (0.5 + i * 0.5), -0.85, 0.85);
        ctx.stroke();
      }
      ctx.restore();
    }

    for (const ripple of this.ripples) {
      const age = (now - ripple.at) / 1800;
      if (age < 0) continue;
      const rippleRadius = (now - ripple.at) * 0.36;
      ctx.strokeStyle = `rgba(229,185,90,${0.75 * (1 - age)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(ripple.x, ripple.y, rippleRadius, rippleRadius * 0.72, 0, 0, TAU);
      ctx.stroke();
    }
  }
}
