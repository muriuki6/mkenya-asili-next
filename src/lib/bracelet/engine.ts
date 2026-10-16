import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  DoubleSide,
  DynamicDrawUsage,
  Euler,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  InstancedMesh,
  LinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PMREMGenerator,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Scene,
  Shape,
  ShadowMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Texture,
  TorusGeometry,
  Vector3,
  VSMShadowMap,
  WebGLRenderer
} from "three";
import { buildPattern, isPlateCell, type BeadPattern } from "./pattern";

/**
 * The bracelet, rendered.
 *
 * A real 3D object rather than a drawing of one: a cylindrical band of ~430
 * glass beads, each one an instance of a single sphere, hung on a visible
 * strand, with a metal NFC plate set into the middle of the band. Materials are
 * physically based, so a bead is a small dielectric sphere with a clearcoat
 * highlight, and every bead both receives and casts shadow onto its
 * neighbours - which is what actually makes a few hundred spheres read as
 * strung beadwork rather than as a texture.
 *
 * Nothing is composited behind it. The renderer clears to transparent, there
 * is no background and no image, and the only thing drawn "under" the bracelet
 * is a soft shadow cast onto an invisible plane, so the page shows through on
 * every side.
 *
 * The camera is fixed and small: the object can be turned and tipped, and
 * nothing else. It never spins on its own. Interaction is pointer-accurate
 * rather than fiddly - a drag turns the band and carries a little inertia, a
 * pinch moves the camera, and the plate is tappable with a generous hit area.
 *
 * Everything is built in "bead pitch" units, where one unit is the diameter of
 * a single bead: the band is `cols` beads around the wrist and `rows` across
 * its width, packed so neighbours touch and very slightly overlap, which is
 * what strung glass actually does.
 */

export type Quality = "low" | "high";

export type BraceletOptions = {
  /** The design's stored colourway, comma separated. */
  colorway: string;
  seed: number;
  quality?: Quality;
  /** Fired when the plate is tapped (a tap, not a drag). */
  onTapTag?: () => void;
  /** Fired when the pointer enters or leaves the plate, for affordance states. */
  onHoverTag?: (hovering: boolean) => void;
};

/** Where the plate is on screen, in CSS pixels relative to the canvas. */
export type TagRect = { x: number; y: number; w: number; h: number; visible: boolean };

/**
 * The two quality tiers. The bead layout is identical on purpose - a phone
 * gets the same bracelet, drawn with fewer triangles, a smaller shadow map and
 * a capped pixel ratio, never a different object.
 */
export const TUNING = {
  high: { cols: 76, rows: 6, sphere: [22, 14] as const, dpr: 2, shadow: 1024, antialias: true, clearcoat: true },
  low: { cols: 76, rows: 6, sphere: [12, 8] as const, dpr: 1.5, shadow: 512, antialias: false, clearcoat: false }
};

/** Band radius, in bead pitches. Sets the proportion of bracelet to bead. */
const BAND_R = 1.18;
const TAU = Math.PI * 2;
/** How far the band is tipped off square by default, in radians. */
const REST_TILT = -0.44;
const TILT_MIN = -1.24;
const TILT_MAX = 0.34;
const ZOOM_MIN = 0.82;
const ZOOM_MAX = 1.32;

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
/** Overshoots slightly, then settles: a bead dropping into place. */
const easeOutBack = (t: number) => {
  const c1 = 1.28;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

export { webglSupported } from "@/lib/bracelet/support";

/**
 * Per-colour surface response. Glass trade beads are glossy, but a cream bead
 * and a black one do not catch the light the same way, and pretending they do
 * is most of what makes a rendered object look synthetic.
 */
function beadSurface(name: string): { roughness: number; clearcoat: number; metalness: number } {
  switch (name) {
    case "white":
      return { roughness: 0.23, clearcoat: 0.85, metalness: 0 };
    case "black":
      return { roughness: 0.13, clearcoat: 0.96, metalness: 0 };
    case "gold":
      return { roughness: 0.17, clearcoat: 0.88, metalness: 0.12 };
    case "brown":
      return { roughness: 0.3, clearcoat: 0.6, metalness: 0.05 };
    default:
      return { roughness: 0.17, clearcoat: 0.92, metalness: 0 };
  }
}

/**
 * A small studio, built in code: a warm key panel, a cool fill and a hot rim,
 * pre-filtered into an environment map. Beads are glass, and glass without
 * something to reflect is just a coloured ball.
 */
function studioEnvironment(renderer: WebGLRenderer): Texture | null {
  const size = 64;
  const sky = document.createElement("canvas");
  sky.width = 4;
  sky.height = size;
  const skyCtx = sky.getContext("2d");
  if (!skyCtx) return null;
  const grad = skyCtx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, "#fff3e2");
  grad.addColorStop(0.45, "#b9b3a8");
  grad.addColorStop(0.72, "#5b554d");
  grad.addColorStop(1, "#2a251f");
  skyCtx.fillStyle = grad;
  skyCtx.fillRect(0, 0, 4, size);

  const room = new Scene();
  const shell = new Mesh(
    new BoxGeometry(12, 12, 12),
    new MeshBasicMaterial({ map: new CanvasTexture(sky), side: BackSide })
  );
  room.add(shell);

  const panel = (w: number, h: number, tint: [number, number, number], at: [number, number, number]) => {
    const mesh = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ side: DoubleSide }));
    mesh.material.color.setRGB(tint[0], tint[1], tint[2], SRGBColorSpace);
    mesh.position.set(at[0], at[1], at[2]);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  };
  panel(5, 4, [3.1, 2.85, 2.5], [3.2, 3.4, 2.6]); // key
  panel(6, 6, [0.34, 0.44, 0.62], [-4.2, 0.4, 1.4]); // cool fill
  panel(3, 3, [2.2, 1.5, 0.9], [-1.4, 2.2, -4]); // warm rim

  const pmrem = new PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const target = pmrem.fromScene(room, 0.02);
  pmrem.dispose();
  shell.geometry.dispose();
  room.traverse((o) => {
    if (o instanceof Mesh) o.material.dispose();
  });
  return target.texture;
}

/** The NFC mark, drawn once in warm gold for the inset bezel. */
function nfcGlyph(): CanvasTexture {
  const s = 256;
  const c = document.createElement("canvas");
  c.width = s;
  c.height = s;
  const x = c.getContext("2d");
  if (x) {
    x.translate(s / 2, s / 2);
    x.strokeStyle = "#F5D58F";
    x.fillStyle = "#F5D58F";
    x.lineWidth = s * 0.062;
    x.lineCap = "round";
    x.beginPath();
    x.arc(-s * 0.17, 0, s * 0.05, 0, TAU);
    x.fill();
    for (let i = 1; i <= 3; i++) {
      x.beginPath();
      x.arc(-s * 0.17, 0, s * (0.12 + i * 0.115), -0.92, 0.92);
      x.stroke();
    }
  }
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.minFilter = LinearFilter;
  tex.anisotropy = 4;
  return tex;
}

/** A soft ring, drawn once, used for the pulse that leaves a tapped plate. */
function ringTexture(): CanvasTexture {
  const s = 128;
  const c = document.createElement("canvas");
  c.width = s;
  c.height = s;
  const x = c.getContext("2d");
  if (x) {
    const g = x.createRadialGradient(s / 2, s / 2, s * 0.3, s / 2, s / 2, s * 0.5);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.62, "rgba(255,255,255,0.35)");
    g.addColorStop(0.78, "rgba(255,255,255,1)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.beginPath();
    x.arc(s / 2, s / 2, s / 2, 0, TAU);
    x.fill();
  }
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/**
 * Bend a flat piece of geometry around the band, so anything set into the
 * beadwork follows the curve of the beads instead of standing proud of them
 * like a sticker.
 */
function bendToBand(geo: PlaneGeometry | ExtrudeGeometry, bandR: number, offset: number) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const theta = x / bandR;
    pos.setX(i, bandR * Math.sin(theta));
    pos.setZ(i, pos.getZ(i) + offset + bandR * (1 - Math.cos(theta)));
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/** A rounded rectangle, extruded with a bevel, then bent around the band. */
function plateGeometry(width: number, height: number, radius: number, depth: number, bandR: number, offset = 0) {
  const w = width / 2;
  const h = height / 2;
  const r = Math.min(radius, h * 0.42, w * 0.42);
  const shape = new Shape();
  shape.moveTo(-w + r, -h);
  shape.lineTo(w - r, -h);
  shape.quadraticCurveTo(w, -h, w, -h + r);
  shape.lineTo(w, h - r);
  shape.quadraticCurveTo(w, h, w - r, h);
  shape.lineTo(-w + r, h);
  shape.quadraticCurveTo(-w, h, -w, h - r);
  shape.lineTo(-w, -h + r);
  shape.quadraticCurveTo(-w, -h, -w + r, -h);

  const geo = new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.42,
    bevelSize: depth * 0.34,
    bevelSegments: 2,
    curveSegments: 6
  });

  return bendToBand(geo, bandR, offset);
}

type Plate = {
  group: Group;
  metal: MeshPhysicalMaterial;
  glyph: MeshBasicMaterial;
  mark: Mesh;
  /** Half-width and half-height in world units, for the tap area. */
  halfW: number;
  halfH: number;
  pulse: number;
  ripples: Mesh[];
};

function buildPlate(plateCols: number, rows: number, colPitch: number, rowPitch: number, bandR: number): Plate {
  const group = new Group();
  const width = plateCols * colPitch * 0.96;
  const height = (rows - 2) * rowPitch * 0.86;
  const depth = colPitch * 0.3;
  // Sit the plate so its face finishes flush with the beads it replaces.
  const sitR = bandR + rowPitch * 0.08 - depth * 1.42;

  const edge = new MeshPhysicalMaterial({
    color: new Color(0.52, 0.37, 0.16).convertSRGBToLinear(),
    metalness: 0.76,
    roughness: 0.34,
    envMapIntensity: 0.9
  });

  const plate = new Mesh(plateGeometry(width, height, height * 0.22, depth, sitR), edge);
  plate.castShadow = true;
  plate.receiveShadow = true;
  group.add(plate);

  // Dark, slightly raised inset with a warm metal bevel left visible around it.
  const metal = new MeshPhysicalMaterial({
    color: new Color(0.075, 0.067, 0.052).convertSRGBToLinear(),
    metalness: 0.28,
    roughness: 0.64,
    envMapIntensity: 0.55,
    emissive: new Color(0.08, 0.055, 0.018).convertSRGBToLinear(),
    emissiveIntensity: 0.08
  });
  const insetDepth = depth * 0.18;
  const inset = new Mesh(
    plateGeometry(width * 0.84, height * 0.78, height * 0.17, insetDepth, sitR, depth * 0.9),
    metal
  );
  inset.castShadow = true;
  group.add(inset);

  // The mark sits a hair in front of the plate face and rides the same curve.
  const glyph = new MeshBasicMaterial({
    map: nfcGlyph(),
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    color: new Color(1, 0.82, 0.48).convertSRGBToLinear(),
    toneMapped: false
  });
  const markSize = Math.min(width * 0.64, height * 0.74);
  const mark = new Mesh(
    bendToBand(new PlaneGeometry(markSize, markSize), sitR, depth * 1.1 + 0.006),
    glyph
  );
  mark.renderOrder = 2;
  group.add(mark);

  // Two rings, released on a tap, that read the pulse travelling out of the
  // tag rather than decorating the object at random.
  const ripples: Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const ring = new Mesh(
      bendToBand(new PlaneGeometry(1, 1), sitR, depth * 1.1),
      new MeshBasicMaterial({
        map: ringTexture(),
        color: new Color(0.86, 0.68, 0.35).convertSRGBToLinear(),
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: AdditiveBlending
      })
    );
    ring.visible = false;
    ring.renderOrder = 3;
    group.add(ring);
    ripples.push(ring);
  }

  group.position.z = sitR;
  return { group, metal, glyph, mark, halfW: width / 2, halfH: height / 2, pulse: 0, ripples };
}

type BeadMesh = {
  mesh: InstancedMesh;
  positions: Vector3[];
  quaternions: Quaternion[];
  scales: number[];
  delays: number[];
};

/* ------------------------------------------------------------------ engine */

export class BraceletEngine {
  private canvas: HTMLCanvasElement;
  private opts: BraceletOptions;
  private quality: Quality;
  private renderer: WebGLRenderer | null = null;
  private scene = new Scene();
  private camera = new PerspectiveCamera(26, 1, 0.1, 60);
  private band = new Group();
  private beads: BeadMesh[] = [];
  private plate: Plate | null = null;
  private keyLight: DirectionalLight | null = null;
  private pattern: BeadPattern;
  private colPitch = 1;
  private rowPitch = 1;
  private beadR = 0.5;
  private bandR = BAND_R;

  private running = false;
  private dead = false;
  private raf = 0;
  private last = 0;
  private visible = true;
  private width = 1;
  private height = 1;
  private dist = 6;
  private reduced = false;

  private spin = 0;
  private spinVel = 0;
  private spinTarget: number | null = null;
  private faceRate = 7;
  private tilt = REST_TILT;
  private tiltTarget = REST_TILT;
  private zoom = 1;
  private zoomTarget = 1;
  private introT = 0;
  private introDone = false;
  private scrollP = 0;
  private locked = false;
  private hovering = false;
  private pointerX = 0;
  private pointerY = 0;
  private pointerInside = false;
  private dragMoved = 0;
  private dragging = false;
  private lastX = 0;
  private lastY = 0;
  private pinch = 0;
  private lastInteract = 0;

  private scratch = new Matrix4();
  private scratchScale = new Vector3(1, 1, 1);
  private plateWorld = new Vector3();

  private io: IntersectionObserver | null = null;
  private ro: ResizeObserver | null = null;
  private onLost!: (e: Event) => void;
  private onRestored!: () => void;

  constructor(canvas: HTMLCanvasElement, opts: BraceletOptions) {
    this.canvas = canvas;
    this.opts = opts;
    this.quality = opts.quality === "low" ? "low" : "high";
    this.reduced =
      typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

    const tuning = TUNING[this.quality];
    this.pattern = buildPattern({
      colorway: opts.colorway,
      seed: opts.seed,
      cols: tuning.cols,
      rows: tuning.rows,
      plateCols: 3
    });

    this.colPitch = (TAU * BAND_R) / tuning.cols;
    // A small overlap makes the strand read as hand-packed beads instead of a grid.
    this.beadR = this.colPitch * 0.525;
    this.rowPitch = this.beadR * 2 * 0.965;
    this.bandR = BAND_R;

    try {
      this.renderer = new WebGLRenderer({
        canvas,
        alpha: true,
        antialias: tuning.antialias,
        powerPreference: "high-performance",
        stencil: false
      });
    } catch {
      this.renderer = null;
    }
    if (!this.renderer) return;

    this.renderer.setClearColor(0x000000, 0);
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = VSMShadowMap;

    this.buildScene();
    this.attach();
    this.resize();
    if (this.reduced) {
      this.introT = 2;
      this.introDone = true;
    }
  }

  /* ------------------------------------------------------------- assembly */

  /** False when the browser refused a context, so the page can keep the flat drawing. */
  get ok(): boolean {
    return this.renderer !== null;
  }

  private buildScene() {
    const renderer = this.renderer;
    if (!renderer) return;

    const env = studioEnvironment(renderer);
    if (env) this.scene.environment = env;

    const key = new DirectionalLight(0xfff0d8, 2.4);
    key.position.set(-2.6, 3.4, 2.9);
    key.castShadow = true;
    const shadowSize = TUNING[this.quality].shadow;
    key.shadow.mapSize.set(shadowSize, shadowSize);
    key.shadow.camera.left = -2.4;
    key.shadow.camera.right = 2.4;
    key.shadow.camera.top = 2.4;
    key.shadow.camera.bottom = -2.4;
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 14;
    key.shadow.radius = 5;
    key.shadow.blurSamples = 12;
    key.target.position.set(0, -0.3, 0);
    this.scene.add(key, key.target);
    this.keyLight = key;

    const fill = new DirectionalLight(0xcfe0ff, 0.32);
    fill.position.set(-3.4, 0.6, 1.8);
    this.scene.add(fill);

    const rim = new DirectionalLight(0xffd7a2, 1.35);
    rim.position.set(-1.6, 2.1, -3.2);
    this.scene.add(rim);

    this.scene.add(new HemisphereLight(0xdfe6ee, 0x171411, 0.2));

    // The strand the beads are strung on. Barely visible, but the band would
    // read as a ring of floating balls without it.
    const cordR = BAND_R - this.beadR * 0.62;
    const cord = new Mesh(
      new TorusGeometry(cordR, this.beadR * 0.3, 6, 64),
      new MeshStandardMaterial({ color: new Color(0.13, 0.1, 0.08).convertSRGBToLinear(), roughness: 0.92 })
    );
    cord.castShadow = false;
    this.band.add(cord);
    for (let i = 0; i < 2; i++) {
      const edge = new Mesh(
        new TorusGeometry(cordR, this.beadR * 0.22, 5, 64),
        new MeshStandardMaterial({ color: new Color(0.16, 0.13, 0.1).convertSRGBToLinear(), roughness: 0.95 })
      );
      edge.position.y = (i === 0 ? 1 : -1) * this.rowPitch * 0.34;
      this.band.add(edge);
    }

    // Fine warm-metal glints define the upper and lower rims of the bead rows.
    for (const sign of [-1, 1]) {
      const rim = new Mesh(
        new TorusGeometry(BAND_R + this.beadR * 0.95, this.beadR * 0.12, 5, 112),
        new MeshStandardMaterial({
          color: new Color(0.9, 0.78, 0.52).convertSRGBToLinear(),
          emissive: new Color(0.22, 0.16, 0.075).convertSRGBToLinear(),
          roughness: 0.3,
          metalness: 0.28
        })
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.y = sign * (this.rowPitch * ((TUNING[this.quality].rows - 1) / 2) + this.beadR * 0.9);
      rim.castShadow = false;
      this.band.add(rim);
    }

    this.buildBeads();
    this.scene.add(this.band);

    // The only thing under the bracelet: a plane that shows the shadow falling
    // on it and is otherwise invisible. There is no background, no card and no
    // image behind the object, so the page shows through on every side.
    const catcher = new Mesh(
      new PlaneGeometry(9, 9),
      new ShadowMaterial({ opacity: 0.58, transparent: true, depthWrite: false })
    );
    catcher.rotation.x = -Math.PI / 2;
    catcher.position.y = -(this.rowPitch * ((TUNING[this.quality].rows - 1) / 2) + this.beadR * 1.18);
    catcher.receiveShadow = true;
    this.scene.add(catcher);
  }

  private buildBeads() {
    const p = this.pattern;
    const cols = p.cols;
    const rows = p.rows;
    const geometry = new SphereGeometry(1, TUNING[this.quality].sphere[0], TUNING[this.quality].sphere[1]);
    const clearcoat = TUNING[this.quality].clearcoat;

    // One instanced mesh per colour: fewer draw calls than a per-bead mesh,
    // but each colour still gets the surface it should have.
    const buckets = new Map<number, number[]>();
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        if (isPlateCell(cols, rows, p.plateCols, c, r)) continue;
        const i = c * rows + r;
        const key = p.color[i];
        const list = buckets.get(key);
        if (list) list.push(i);
        else buckets.set(key, [i]);
      }
    }

    for (const [colorIndex, cells] of buckets) {
      const name = p.palette.names[colorIndex] ?? "red";
      const surface = beadSurface(name);
      const material = clearcoat
        ? new MeshPhysicalMaterial({
            roughness: surface.roughness,
            metalness: surface.metalness,
            clearcoat: surface.clearcoat,
            clearcoatRoughness: 0.16,
            envMapIntensity: 1.05
          })
        : new MeshStandardMaterial({
            roughness: surface.roughness,
            metalness: surface.metalness,
            envMapIntensity: 1.05
          });

      const mesh = new InstancedMesh(geometry, material, cells.length);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;

      const base = new Color().setRGB(
        p.palette.rgb[colorIndex][0],
        p.palette.rgb[colorIndex][1],
        p.palette.rgb[colorIndex][2],
        SRGBColorSpace
      );
      const tint = new Color();
      const shadowTint = new Color().setRGB(0.018, 0.021, 0.028, SRGBColorSpace);
      const positions: Vector3[] = [];
      const quaternions: Quaternion[] = [];
      const scales: number[] = [];
      const delays: number[] = [];

      cells.forEach((i, n) => {
        const col = Math.floor(i / rows);
        const row = i % rows;
        const a = ((col + 0.5) / cols) * TAU;
        const s1 = p.seed[i];
        const s2 = (p.seed[i] * 7.31) % 1;
        const s3 = (p.seed[i] * 3.17) % 1;

        const radius = BAND_R + (s1 - 0.5) * this.beadR * 0.14;
        const tangent = (s2 - 0.5) * this.colPitch * 0.08;
        const pos = new Vector3(
          Math.sin(a) * (radius + tangent),
          (row - (rows - 1) / 2) * this.rowPitch + (s3 - 0.5) * this.rowPitch * 0.06,
          Math.cos(a) * (radius + tangent)
        );

        // A hand-strung bead sits wherever the string let it, so each one is
        // nudged off its grid position and rolled a few degrees.
        const quat = new Quaternion().setFromEuler(
          new Euler((s2 - 0.5) * 0.26, (s3 - 0.5) * 0.26, (s1 - 0.5) * 0.22)
        );
        const scale = this.beadR * p.size[i] * (0.985 + s2 * 0.03);

        positions.push(pos);
        quaternions.push(quat);
        scales.push(scale);
        // Beads appear in stringing order, so the band is seen being made.
        delays.push((col / cols) * 0.62 + (row / rows) * 0.12 + n * 0.0015);

        const tone = 0.97 + s1 * 0.12;
        const front = clamp((Math.cos(a) + 0.2) / 1.2, 0, 1);
        const edge = Math.abs((row - (rows - 1) / 2) / ((rows - 1) / 2));
        const verticalLight = 1.04 - 0.14 * Math.pow(edge, 1.5);
        tint.copy(base).lerp(shadowTint, (1 - front) * 0.28);
        tint.multiplyScalar((0.72 + front * 0.35) * verticalLight * tone);
        mesh.setColorAt(n, tint);
      });

      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      this.beads.push({ mesh, positions, quaternions, scales, delays });
      this.band.add(mesh);
    }

    this.plate = buildPlate(p.plateCols, rows, this.colPitch, this.rowPitch, BAND_R);
    this.band.add(this.plate.group);
  }

  /* ------------------------------------------------------------- geometry */

  private writeMatrices(progress: number) {
    const dummy = this.scratch.identity();
    const scale = this.scratchScale;
    for (const bead of this.beads) {
      const { mesh, positions, quaternions, scales, delays } = bead;
      for (let n = 0; n < positions.length; n++) {
        const t = clamp((progress - delays[n]) / 0.42, 0, 1);
        const s = t <= 0 ? 0.0001 : t >= 1 ? 1 : easeOutBack(t);
        const size = scales[n] * s;
        scale.set(size, size * 0.97, size);
        dummy.makeRotationFromQuaternion(quaternions[n]);
        dummy.scale(scale);
        dummy.setPosition(positions[n]);
        mesh.setMatrixAt(n, dummy);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  /** Project the plate's centre into CSS pixels, for the tap area and the phone. */
  tagScreen(): TagRect | null {
    if (!this.renderer || !this.plate) return null;
    this.band.updateMatrixWorld(true);
    this.camera.updateMatrixWorld(true);
    this.plate.mark.getWorldPosition(this.plateWorld);
    this.plateWorld.project(this.camera);
    if (this.plateWorld.z > 1) return { x: 0, y: 0, w: 0, h: 0, visible: false };
    const cx = (this.plateWorld.x * 0.5 + 0.5) * this.width;
    const cy = (-this.plateWorld.y * 0.5 + 0.5) * this.height;
    // The plate is at the centre of the band, so its apparent size follows from
    // the camera distance and the field of view.
    const worldPerPixel = (2 * Math.tan((this.camera.fov * Math.PI) / 360) * this.dist) / this.height;
    return {
      x: cx,
      y: cy,
      w: (this.plate.halfW * 2) / worldPerPixel,
      h: (this.plate.halfH * 2) / worldPerPixel,
      visible: true
    };
  }

  private isOverPlate(px: number, py: number): boolean {
    const rect = this.tagScreen();
    if (!rect || !rect.visible) return false;
    return Math.abs(px - rect.x) < rect.w * 0.75 + 14 && Math.abs(py - rect.y) < rect.h * 0.8 + 14;
  }

  /* ---------------------------------------------------------------- input */

  private attach() {
    const canvas = this.canvas;
    const pointers = new Map<number, { x: number; y: number }>();

    const localPoint = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / Math.max(rect.width, 1)) * this.width,
        y: ((e.clientY - rect.top) / Math.max(rect.height, 1)) * this.height
      };
    };

    const down = (e: PointerEvent) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        this.pinch = Math.hypot(a.x - b.x, a.y - b.y);
        this.dragging = false;
        return;
      }
      this.dragging = true;
      this.dragMoved = 0;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.spinVel = 0;
      this.spinTarget = null;
      this.lastInteract = performance.now();
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        /* capture is best effort */
      }
    };

    const move = (e: PointerEvent) => {
      const point = localPoint(e);
      this.pointerX = point.x;
      this.pointerY = point.y;
      this.pointerInside = true;
      if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (this.pinch > 0) this.addZoom((d - this.pinch) * 0.006);
        this.pinch = d;
        this.lastInteract = performance.now();
        return;
      }

      if (this.dragging && !this.locked) {
        const dx = e.clientX - this.lastX;
        const dy = e.clientY - this.lastY;
        this.lastX = e.clientX;
        this.lastY = e.clientY;
        this.dragMoved += Math.abs(dx) + Math.abs(dy);
        this.spin += dx / (this.width * 0.42);
        this.spinVel = dx / (this.width * 0.42);
        this.tiltTarget = clamp(this.tiltTarget + dy / (this.height * 0.9), TILT_MIN, TILT_MAX);
        this.lastInteract = performance.now();
        return;
      }

      const over = this.isOverPlate(point.x, point.y);
      if (over !== this.hovering) {
        this.hovering = over;
        this.opts.onHoverTag?.(over);
      }
    };

    const up = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) this.pinch = 0;
      if (!this.dragging) return;
      this.dragging = false;
      if (this.dragMoved < 8) {
        const point = localPoint(e);
        if (this.isOverPlate(point.x, point.y)) this.opts.onTapTag?.();
      }
    };

    const leave = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) this.pinch = 0;
      this.pointerInside = false;
      if (this.hovering) {
        this.hovering = false;
        this.opts.onHoverTag?.(false);
      }
      if (e.pointerType !== "mouse") this.dragging = false;
    };

    // Only a pinch zooms: a plain wheel has to keep scrolling the page.
    const wheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      this.addZoom(-e.deltaY * 0.0022);
      this.lastInteract = performance.now();
    };

    const dbl = (e: MouseEvent) => {
      e.preventDefault();
      this.zoomTarget = this.zoomTarget > 1.08 ? 1 : 1.24;
      this.lastInteract = performance.now();
    };

    const contextLost = (e: Event) => {
      e.preventDefault();
      this.stop();
    };
    const contextRestored = () => {
      this.renderer?.resetState();
      this.resize();
      this.start();
    };

    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", leave);
    canvas.addEventListener("pointerleave", leave);
    canvas.addEventListener("wheel", wheel, { passive: false });
    canvas.addEventListener("dblclick", dbl);
    canvas.addEventListener("webglcontextlost", contextLost, false);
    canvas.addEventListener("webglcontextrestored", contextRestored, false);
    this.onLost = contextLost;
    this.onRestored = contextRestored;

    if (typeof IntersectionObserver !== "undefined") {
      this.io = new IntersectionObserver(
        (entries) => {
          this.visible = entries[0].isIntersecting;
        },
        { threshold: 0 }
      );
      this.io.observe(canvas);
    }
    if (typeof ResizeObserver !== "undefined") {
      this.ro = new ResizeObserver(() => this.resize());
      this.ro.observe(canvas);
    } else {
      window.addEventListener("resize", this.onWindowResize);
    }
  }

  private onWindowResize = () => this.resize();

  /* ------------------------------------------------------------- lifecycle */

  start() {
    if (this.dead || this.running || !this.renderer) return;
    this.running = true;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  destroy() {
    this.dead = true;
    this.stop();
    const canvas = this.canvas;
    canvas.removeEventListener("webglcontextlost", this.onLost);
    canvas.removeEventListener("webglcontextrestored", this.onRestored);
    this.io?.disconnect();
    this.ro?.disconnect();
    window.removeEventListener("resize", this.onWindowResize);
    this.scene.traverse((object) => {
      const mesh = object as Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const material = mesh.material as { dispose?: () => void } | undefined;
      material?.dispose?.();
    });
    this.renderer?.dispose();
    this.renderer = null;
    this.beads = [];
    this.plate = null;
  }

  resize() {
    const renderer = this.renderer;
    if (!renderer) return;
    const w = Math.max(1, Math.round(this.canvas.clientWidth || 320));
    const h = Math.max(1, Math.round(this.canvas.clientHeight || Math.round(w * 0.7)));
    this.width = w;
    this.height = h;
    const dpr = Math.min(window.devicePixelRatio || 1, TUNING[this.quality].dpr);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    this.camera.aspect = w / h;

    // Frame the object so it never touches the edge of the canvas, at any
    // aspect ratio from a 375px phone to a wide desktop panel.
    const half = BAND_R * 1.42;
    const fov = (this.camera.fov * Math.PI) / 180;
    const fitHeight = half / Math.tan(fov / 2);
    const fitWidth = half / Math.tan(Math.atan(Math.tan(fov / 2) * this.camera.aspect));
    this.dist = Math.max(fitHeight, fitWidth) * 1.04;
    this.camera.updateProjectionMatrix();
  }

  /* ---------------------------------------------------------------- motion */

  setPointer(x: number, y: number, inside: boolean) {
    this.pointerX = x;
    this.pointerY = y;
    this.pointerInside = inside;
  }

  setScroll(p: number) {
    this.scrollP = clamp(p, 0, 1);
  }

  setLocked(locked: boolean) {
    this.locked = locked;
    if (locked) this.spinVel = 0;
  }

  addZoom(delta: number) {
    this.zoomTarget = clamp(this.zoomTarget + delta, ZOOM_MIN, ZOOM_MAX);
  }

  /**
   * Turn the plate to face the viewer before the read, and hold it there.
   *
   * The band is locked for the duration: a phone is about to be read off the
   * tag, so neither the slow drift nor the inertia left over from a drag gets
   * to move it mid-read. `release` hands control back when the phone lifts.
   */
  faceTag(duration = 620) {
    this.spinTarget = 0;
    this.tiltTarget = REST_TILT;
    this.spinVel = 0;
    this.locked = true;
    // Roughly the number of time constants that has to elapse to get there.
    this.faceRate = Math.max(2, 7 * (620 / Math.max(duration, 120)));
  }

  /** Light the plate and let the ripple rings out of it. */
  pulseTag() {
    if (!this.plate) return;
    this.plate.pulse = 1;
    this.plate.ripples.forEach((ring, i) => {
      ring.visible = true;
      ring.userData.t0 = performance.now() + i * 300;
    });
  }

  release() {
    this.locked = false;
    this.spinTarget = null;
    this.lastInteract = performance.now();
  }

  /* ------------------------------------------------------------------ loop */

  private frame = (now: number) => {
    if (this.dead) return;
    this.raf = requestAnimationFrame(this.frame);
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (!this.visible || document.hidden || !this.renderer) return;

    if (!this.introDone) {
      this.introT += dt;
      const t = clamp(this.introT / 1.5, 0, 1);
      this.writeMatrices(t);
      if (t >= 1) {
        this.introDone = true;
        this.lastInteract = now;
      }
    }

    // Spin: free inertia after a drag, or an eased turn to face the plate.
    if (this.spinTarget !== null) {
      const diff = this.spinTarget - this.spin;
      this.spin += diff * (1 - Math.exp(-this.faceRate * dt));
      if (Math.abs(diff) < 0.0005) {
        this.spin = this.spinTarget;
        this.spinTarget = null;
      }
    } else if (Math.abs(this.spinVel) > 0.00004) {
      this.spin += this.spinVel;
      this.spinVel *= Math.pow(0.93, dt * 60);
    }

    this.tilt += (this.tiltTarget - this.tilt) * (1 - Math.exp(-9 * dt));
    this.zoom += (this.zoomTarget - this.zoom) * (1 - Math.exp(-7 * dt));

    // A very slow drift, only while the visitor is not touching it, so the
    // object is never dead on screen but never a turntable either.
    if (!this.reduced && !this.locked && now - this.lastInteract > 5200) {
      this.spin += dt * 0.035;
    }

    // Scrolling the hero away lifts and turns the object as it leaves.
    const lift = this.scrollP * 0.9;
    this.band.rotation.set(this.tilt - this.scrollP * 0.22, 0, this.spin);
    this.band.position.y = lift;

    // Pointer parallax, on the camera and on the key light, so highlights
    // travel across the beads as the pointer moves.
    const px = this.pointerInside ? (this.pointerX / this.width - 0.5) : 0;
    const py = this.pointerInside ? (this.pointerY / this.height - 0.5) : 0;
    const easeX = px * 0.34;
    const easeY = -py * 0.24;
    this.camera.position.x += (easeX - this.camera.position.x) * (1 - Math.exp(-4 * dt));
    this.camera.position.y += (0.16 + easeY - this.camera.position.y) * (1 - Math.exp(-4 * dt));
    this.camera.position.z = this.dist * (this.zoom + this.scrollP * 0.1);
    this.camera.lookAt(0, 0, 0);

    if (this.keyLight) {
      this.keyLight.position.x = -2.6 + easeX * 2.2;
      this.keyLight.position.y = 3.4 - easeY * 1.6;
    }

    this.updatePlate(dt, now);
    this.renderer.render(this.scene, this.camera);
  };

  private updatePlate(dt: number, now: number) {
    const plate = this.plate;
    if (!plate) return;
    if (plate.pulse > 0) {
      plate.pulse = Math.max(0, plate.pulse - dt * 0.9);
      const bump = Math.sin(plate.pulse * Math.PI) * 0.55;
      plate.metal.emissiveIntensity = bump;
      plate.glyph.opacity = 0.92 + bump * 0.5;
    }
    for (const ring of plate.ripples) {
      if (!ring.visible) continue;
      const t0 = ring.userData.t0 as number;
      const age = (now - t0) / 1500;
      if (age < 0) continue;
      if (age >= 1) {
        ring.visible = false;
        continue;
      }
      const s = 0.5 + easeOutCubic(age) * 5.2;
      ring.scale.setScalar(s);
      const material = ring.material as MeshBasicMaterial;
      material.opacity = 0.7 * (1 - age) * (1 - age);
    }
  }
}
