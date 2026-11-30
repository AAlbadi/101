// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, KID, SK_SOLDIER, NK_SOLDIER, FARMER, ACTIVIST, GUARD, WORKER, fxContact, fxShadow, fxBurst, fxWave, fxPuff, fxSweat,
  fxButt, fxRoll, fxPoop, fxBag, fxSpill, fxLeaflet, fxDollar, fxUSB, fxWolf, fxGear, fxGhost, fxSeed, fxGust, fxNoteC,
  Outfit, Expr, FrontOpts, SideOpts,
} from "./toon";
import { FPS, D0, SHOTS, V3, smooth, clamp01, easeIn, easeOut, hash, LS, SPK, CB, LY, AF, FARM, HOME, OFF, HEAP, STREET, KIDP, balloonsAt, speakersOn, northOn, BURST2 } from "./story";
import { LIGHTS } from "./lights";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
export const SU_SWING = 2.3 / 1830; // swing canvas: rope of 1830 units = 2.3 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
/** world roots that hold actors (to find the scene's sun when world.ts does not pass it) */
const ROOTS = new Set<THREE.Object3D>();

/** lit flat character: cardShade() material, receives shadows (dims to the bright floor only), casts its silhouette
 *  when world.ts says so (golden). Drawn after the contact blobs (renderOrder 1). */
export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    // rim width is in output pixels: tell the card shader the render height (1920 = 1080 x 1920 frame)
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
    ROOTS.add(parent);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
/** unlit effect card: hard cut-out (ink drawings), soft see-through (dust, mist) or a multiply ground blob */
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      // no mipmaps: at grazing views the mip chain averages the blob with its white surround and it fades out
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    }
    else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; geo?: "body" | "swing"; roll?: number; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
/** sun = world direction TOWARD the sun (optional: when absent the scene's shadow-casting light is used) */
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const FARMERS = [0, 1, 2].map((v) => FARMER(v));
const vOf = (i: number) => (i * 7 + (i >> 2)) % 4;
/** head-shape seed: 7 shapes, so marching soldiers in step still share canvases */
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
/** drawing resolution by distance: [canvas w, h, scale from the 600 x 1000 design]; sized for the 1440 x 2560 final */
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

// ---------------- light ----------------
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
let LNAME: "day" | "golden" = "day";
const sunOf = (root: THREE.Object3D) => {
  let s: THREE.DirectionalLight | null = null;
  root.traverse((o) => { if (!s && o instanceof THREE.DirectionalLight && o.castShadow) s = o; });
  return s as THREE.DirectionalLight | null;
};
/** the sun of the world that is calling: the attached root whose sun target sits on this camera's view axis */
const findSun = (cam: CamInfo, out: THREE.Vector3) => {
  if (cam.sun) return out.copy(cam.sun).normalize();
  let best: THREE.DirectionalLight | null = null, err = Infinity;
  for (const r of ROOTS) {
    if (!r.parent) continue;
    const s = sunOf(r);
    if (!s) continue;
    const d = tmp.copy(s.target.position).sub(cam.pos), e = Math.abs(d.dot(cam.right)) / (d.length() || 1);
    if (e < err) { err = e; best = s; }
  }
  return best ? out.copy(best.position).sub(best.target.position).normalize() : out;
};
/** canvas angle the sun comes FROM on an upright card facing the camera, in 45-degree steps (small texture cache) */
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

/** front / side view and mirroring for someone at (x, z) walking along (dx, dz); fs = foreshortening of the walk */
const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  return { side: c < 0.57, mirror: dx * cam.right.x + dz * cam.right.z < 0, fs: Math.round(Math.sqrt(Math.max(0, 1 - c * c)) * 20) / 20 };
};

// ---------------- life: blinks and reaction timing ----------------
/** reference expression and action changes land 0-3 f before the word onset */
const LEAD = 2 / FPS;
/** eyelid 0 open .. 1 shut. Reference: gaps 0.5-2.3 s, 4-frame blink half / shut / shut / half, plus a blink across
 *  every expression swap (the shut frames hide the swap) */
const LID = [0.5, 1, 1, 0.5];
const SWAPS: Record<number, number[]> = { 1: [47 / FPS], 4: [432 / FPS, 463 / FPS], 8: [969 / FPS], 14: [1745 / FPS], 16: [2063 / FPS] };
const lidAt = (t: number, i: number, swaps: number[] = []) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - Math.round((ts - LEAD) * FPS) + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13)); // next blink 0.5-2.3 s later
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

type Who = { i: number; o: Outfit; okey: string };
/** one character drawing in the 600 x 1000 design space, sized by distance, lit from the scene's sun */
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1): Place & { tierKey: string } => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = seedOf(who.i);
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return {
    key, x, y, z, scale, mirror, tierKey: `${w}`,
    draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)),
    size: [w, h, k],
  };
};

/** ground shadow under a standing / sitting card (review rounds 2-4), multiply, blue-violet: a TIGHT contact pool right under
 *  the feet (~.5 on screen at the core) so nobody floats, plus by day (cards cast no real shadow) a lighter soft tail
 *  stretched AWAY from the sun, length ~1.6 m / tan(sun elevation), capped. Golden: world.ts casts real card shadows. */
const CONTACT: Record<"day" | "golden", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h; // feet at v = .2 of the card
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c,
      w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc,
    w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

// ---------------- the cast by shot ----------------
export type Stage = { places: Place[]; fx: FxPlace[] };
const T = (f: number) => f / FPS;
const fr = (t: number) => t * FPS;

/** a standing / walking person seen from the front or the side; side views face screen-right unless mirrored */
const stand = (out: Stage, cam: CamInfo, t: number, i: number, o: Outfit, okey: string, x: number, y: number, z: number, fo: FrontOpts, sideTo?: [number, number], so: SideOpts = {}, scale = 1, shadow = true) => {
  const who: Who = { i, o, okey };
  const view = sideTo ? viewOf(cam, x, z, sideTo[0], sideTo[1]) : { side: false, mirror: false, fs: 1 };
  const blink = lidAt(t, i, SWAPS[curId]);
  out.places.push(person(cam, who, x, y, z, view, { blink, ...fo }, { blink, ...so }, scale));
  if (shadow) blob(out, x, y, z, scale);
};
let curId = 1;

/** sound rings travelling from p along dir (unit), n of them */
const waves = (out: Stage, t: number, p: V3, dir: V3, n: number, len: number, size: number, alpha = 1) => {
  for (let k = 0; k < n; k++) {
    const u = (t * 0.9 + k / n) % 1, s = size * (0.5 + 1.2 * u);
    out.fx.push({ key: `wave${q(u, 30)}|${q(alpha, 10)}`, cw: 400, ch: 400, draw: (pp) => fxWave(pp, q(u, 30), q(alpha, 10)), x: p[0] + dir[0] * len * u, y: p[1] + dir[1] * len * u, z: p[2] + dir[2] * len * u,
      w: s, h: s, soft: true });
  }
};
const NOTE_COLS = ["#ff5fa2", "#ffd84a", "#4fd1ff", "#b56bff", "#ff8a3d"];
/** the speaker wall blasting: rings off every cone and coloured notes streaming north (len m) */
const CONES: [number, number][] = [[-3.85, 2.2], [0, 2.2], [3.85, 2.2], [-3.85, 5.4], [0, 5.4], [3.85, 5.4]];
const blast = (out: Stage, t: number, len: number, notes = 10, ringA = 0.8, near = 0) => {
  CONES.forEach(([cx, cy], k) => {
    if (k % 2 === 0 || ringA > 0.5) waves(out, t * 1.4 + k * 0.17, [SPK[0] + cx, cy, SPK[2] + 1.1 + near], [0, 0.02, 1], 2, Math.min(len, 9), 2.6, ringA);
  });
  for (let i = 0; i < notes; i++) {
    const u = (t * 0.32 + hash(i, 2)) % 1, [cx, cy] = CONES[i % 6], col = NOTE_COLS[i % 5], kind = i % 2;
    const z = SPK[2] + 1.2 + near + u * len, x = SPK[0] + cx + 1.4 * Math.sin(u * 9 + i), y = cy + 1.6 * Math.sin(u * 7 + i * 2) + u * 2.5;
    const sz = 0.9 + 0.5 * hash(i, 4);
    out.fx.push({ key: `note${kind}${col}`, cw: 220, ch: 240, draw: (pp) => fxNoteC(pp, kind, col), x, y, z, w: sz, h: sz * 1.09, rot: 0.3 * Math.sin(t * 6 + i) });
  }
};
/** something falling and spinning: card at p0 -> p1 between f0 and f1 (gravity ease), spinning `spin` turns per second */
const drop = (out: Stage, f: number, key: string, cw: number, ch: number, draw: (u: number) => (p: Pen) => void, p0: V3, p1: V3, f0: number, f1: number, w: number, h: number, spin = 1, i = 0) => {
  if (f < f0) return;
  const k = easeIn((f - f0) / (f1 - f0)), u = f >= f1 ? 0 : q(((f - f0) / FPS * spin + hash(i, 8)) % 1, 16);
  out.fx.push({ key: `${key}${u}`, cw, ch, draw: draw(u), x: p0[0] + (p1[0] - p0[0]) * k, y: p0[1] + (p1[1] - p0[1]) * k, z: p0[2] + (p1[2] - p0[2]) * k, w, h });
};
/** a trash bag card standing on the ground (size m), optional gift bow 0..1 */
const bag = (out: Stage, x: number, y: number, z: number, c: number, size = 0.8, bow = 0) => {
  const b = q(bow, 20);
  out.fx.push({ key: `bag${c}|${b}`, cw: 400, ch: 400, draw: (pp) => fxBag(pp, c, b), x, y: y + size * 0.45, z, w: size, h: size });
};
const spill = (out: Stage, x: number, y: number, z: number, c: number, size = 1.6) =>
  out.fx.push({ key: `spill${c}`, cw: 400, ch: 400, draw: (pp) => fxSpill(pp, c), x, y: y + 0.02, z, w: size, h: size, flat: true, rot: 0.5 });
const burst = (out: Stage, f: number, f0: number, x: number, y: number, z: number, s = 1.2, n = 7) => {
  if (f < f0 || f >= f0 + n) return;
  const u = q((f - f0) / n, 30);
  out.fx.push({ key: `burst${u}`, cw: 500, ch: 500, draw: (pp) => fxBurst(pp, u), x, y, z, w: s, h: s });
};
const puff = (out: Stage, f: number, f0: number, x: number, y: number, z: number, s = 1, n = 14) => {
  if (f < f0 || f >= f0 + n) return;
  const u = q((f - f0) / n, 20);
  out.fx.push({ key: `puff${u}`, cw: 300, ch: 300, draw: (pp) => fxPuff(pp, u), x, y, z, w: s, h: s, soft: true });
};
/** papers bursting out of the activists' bundle and fluttering down over the North village */
const papers = (out: Stage, f: number, b: V3) => {
  if (f < BURST2) return;
  const t = (f - BURST2) / FPS, tau = 0.8;
  for (let i = 0; i < 46; i++) {
    const kind = i < 26 ? 0 : i < 38 ? 1 : 2, a = hash(i, 1) * Math.PI * 2, e = (hash(i, 2) - 0.3) * 1.2, v = 7 + 9 * hash(i, 3);
    const r = 0.6 * v * tau * (1 - Math.exp(-t / tau)), fall = (kind === 2 ? 3.4 : 1.5 + 0.6 * hash(i, 4)) * t;
    const x = b[0] + r * Math.cos(a) * Math.cos(e) + 0.5 * Math.sin(t * 2.3 + i), z = b[2] + r * Math.sin(a) * Math.cos(e) - 0.6 * t, y = b[1] + r * Math.sin(e) - fall;
    if (y < 0.05) continue;
    const u = q((t * (0.7 + 0.6 * hash(i, 5)) + hash(i, 6)) % 1, 16);
    if (kind === 0) { const tn = i % 3; out.fx.push({ key: `leaf${tn}|${u}`, cw: 200, ch: 200, draw: (pp) => fxLeaflet(pp, u, tn), x, y, z, w: 0.7, h: 0.7 }); }
    else if (kind === 1) out.fx.push({ key: `dollar${u}`, cw: 240, ch: 140, draw: (pp) => fxDollar(pp, u), x, y, z, w: 0.8, h: 0.47 });
    else out.fx.push({ key: `usb${u}`, cw: 200, ch: 120, draw: (pp) => fxUSB(pp, u), x, y, z, w: 0.45, h: 0.27 });
  }
};
/** the North's tower blaring: rings off the four horns, plus a creature card drifting out of them */
const tower = (out: Stage, t: number, f: number, creatures: boolean, cam?: CamInfo) => {
  for (const [dx, y] of [[-1.1, 11.2], [1.1, 11.2], [-1.1, 13.0], [1.1, 13.0]]) waves(out, t * 1.6, [LS[0] + dx, y, LS[2] - 1.7], [0.3, -0.1, -0.95], 2, 3.4, 1.4, 0.8);
  if (!creatures || !cam) return;
  const C: [number, number, (pp: Pen, u: number) => void, string, number][] = [[1508, 1548, fxWolf, "wolf", -1.1], [1538, 1580, fxGear, "gear", 1.1], [1566, 1612, fxGhost, "ghost", 0]];
  for (const [a, b, draw, key, dx] of C) {
    if (f < a || f >= b) continue;
    const u = (f - a) / (b - a), uq = q(u, 40);
    const o = new THREE.Vector3(LS[0] + dx * 0.6, 12.0, LS[2] - 1.6), d = cam.pos.clone().sub(o), L = d.length();
    d.normalize();
    const p = o.addScaledVector(d, L * (0.15 + 0.35 * u)).addScaledVector(cam.right, dx * 0.9 * (1 - u));
    out.fx.push({ key: `${key}${uq}`, cw: 400, ch: 400, draw: (pp) => draw(pp, uq), x: p.x, y: p.y - 0.6 * u, z: p.z, w: 2.0 + 1.2 * u, h: 2.0 + 1.2 * u });
  }
};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1], f = fr(t);
  curId = id;
  LNAME = s.light;
  findSun(cam, SUN);
  const soldiers = (exS: Expr, exN: Expr) => {
    stand(out, cam, t, 1, SK_SOLDIER, "sk", 0, 0.16, -0.62, { mode: "stand", expr: exS }, [0, 1], { mode: "stand", expr: exS });
    stand(out, cam, t, 2, NK_SOLDIER, "nk", 0, 0.16, 0.62, { mode: "stand", expr: exN }, [0, -1], { mode: "stand", expr: exN });
  };
  switch (id) {
    case 1: {
      const ex: Expr = f >= 47 - 2 ? "shock" : "stern";
      if (f < 56) soldiers(ex, ex);
      else stand(out, cam, t, 1, SK_SOLDIER, "sk", 0, 0.16, -0.62, { mode: "stand", expr: "grin" }, [0, 1], { mode: "stand", expr: "grin" });
      drop(out, f, "bagfall", 400, 400, () => (pp) => fxBag(pp, 0), [0.3, 5.5, 0.1], [0.15, 0.55, 0.05], 36, 47, 0.8, 0.8, 0);
      if (f >= 47) { bag(out, 0.15, 0.16, 0.05, 0, 0.75); spill(out, 0.2, 0.16, 0.1, 0, 1.4); }
      burst(out, f, 47, 0.15, 0.6, 0.05, 1.3);
      if (f >= 56) blast(out, t, 22, 14, 0.85);
      break;
    }
    case 2: {
      if (f < 200) { // two activists; one holds the bundle up until "floated"
        const held = f < 151 - 2;
        stand(out, cam, t, 3, ACTIVIST(0), "ac0", AF[0] - 0.2, 0, AF[2] + 1.0, { mode: "stand", expr: held ? "smile" : "grin", wave: held ? 1 : q(Math.sin(t * 9), 30) });
        stand(out, cam, t, 4, ACTIVIST(1), "ac1", AF[0] + 0.7, 0, AF[2] + 1.6, { mode: "stand", expr: held ? "smile_closed" : "laugh", wave: held ? undefined : q(Math.sin(t * 8 + 1), 30) });
      } else {
        const b = balloonsAt(2, f)[0].p;
        papers(out, f, [b[0], b[1] - 2.6, b[2]]);
        burst(out, f, BURST2, b[0], b[1] - 2.4, b[2], 5);
        if (f >= 270) {
          const ex: Expr = f >= 297 - 2 ? "grin" : f >= 285 - 2 ? "smile" : "shock";
          stand(out, cam, t, 5, NK_SOLDIER, "nk", STREET[0], 0, STREET[2], { mode: "stand", expr: ex, prop: f >= 288 ? "hold" : null, look: f < 285 ? 0 : -0.6 });
          const hx = STREET[0] + cam.right.x * 0.1, hz = STREET[2] + cam.right.z * 0.1 - 0.05;
          drop(out, f, "usbin", 200, 120, (u) => (pp) => fxUSB(pp, u), [hx + 0.2, 2.4, hz], [hx, 0.98, hz], 272, 288, 0.2, 0.12, 2);
          if (f >= 288) out.fx.push({ key: "usbheld", cw: 200, ch: 120, draw: (pp) => fxUSB(pp, 0.85), x: hx, y: 1.0, z: hz, w: 0.2, h: 0.12 });
        }
      }
      break;
    }
    case 3: case 12: { // the launch yard: three soldiers, each holding a bag under a balloon; released on cue
      const rel = id === 3 ? 338 : 1438;
      [[LY[0] - 2.6, LY[2] - 0.4], [LY[0], LY[2] + 0.4], [LY[0] + 2.6, LY[2] - 0.2]].forEach(([x, z], k) => {
        const holding = f < rel + k * 3;
        let ex: Expr = holding ? "stern" : "grin";
        let wave: number | undefined = holding ? 0.9 : undefined;
        if (id === 12 && k === 1 && f >= 1374 && f < 1418) { ex = "lick"; wave = 1; }
        if (id === 12 && k !== 1 && f >= 1398 && holding) ex = "smile";
        stand(out, cam, t, 20 + k, NK_SOLDIER, "nk", x, 0, z, { mode: "stand", expr: ex, wave });
      });
      break;
    }
    case 4: {
      if (f < 400) { // bags under every balloon of the flock are part of the 3D balloons
        break;
      }
      const ex: Expr = f >= 463 - 2 ? (f >= 476 ? "dazed" : "pained") : f >= 432 - 2 ? "shock" : "nervous";
      stand(out, cam, t, 10, FARMERS[0], "fa0", FARM[0], 0, FARM[2], { mode: "stand", expr: ex, look: -0.3, headTilt: f < 432 ? -6 : 0 });
      for (let i = 0; i < 7; i++) {
        const f0 = 402 + i * 5, dx = (hash(i, 1) - 0.5) * 2.6, dz = (hash(i, 2) - 0.5) * 1.6;
        drop(out, f, `butt${i}`, 160, 160, (u) => (pp) => fxButt(pp, u), [FARM[0] + dx, 7, FARM[2] + dz], [FARM[0] + dx * 0.8, 0.08, FARM[2] + dz], f0, f0 + 26, 0.3, 0.3, 2, i);
      }
      const rk = q(clamp01((f - 434) / 14), 12);
      if (f >= 422) drop(out, f, `roll${rk}`, 400, 400, () => (pp) => fxRoll(pp, rk), [FARM[0] - 0.3, 7, FARM[2] + 0.3], [FARM[0] + 0.2, 1.9, FARM[2] + 0.15], 422, 440, 0.55, 0.55, 0);
      if (f >= 452 && f < 466) drop(out, f, "poopfall", 300, 300, () => (pp) => fxPoop(pp, 0), [FARM[0] + 0.05, 6, FARM[2] + 0.12], [FARM[0] - 0.12, 1.86, FARM[2] + 0.12], 452, 466, 0.34, 0.34, 0);
      if (f >= 466) { out.fx.push({ key: "poophat", cw: 300, ch: 300, draw: (pp) => fxPoop(pp, 0.6), x: FARM[0] - 0.12, y: 1.86, z: FARM[2] + 0.12, w: 0.34, h: 0.34 }); puff(out, f, 466, FARM[0] - 0.12, 1.95, FARM[2] + 0.15, 0.8); }
      break;
    }
    case 5: {
      const bow = f < 520 ? 0 : Math.min(1.15, easeOut((f - 520) / 6) * 1.15) - 0.15 * smooth((f - 526) / 6);
      bag(out, FARM[0] + 0.9, 0, FARM[2] - 0.2, 0, 0.9, bow);
      spill(out, FARM[0] + 1.6, 0, FARM[2] + 0.4, 0, 1.2);
      out.fx.push({ key: "poophat", cw: 300, ch: 300, draw: (pp) => fxPoop(pp, 0.6), x: FARM[0] - 0.38, y: 1.98, z: FARM[2] - 1.18, w: 0.34, h: 0.34 });
      stand(out, cam, t, 10, FARMERS[0], "fa0", FARM[0] - 0.4, 0, FARM[2] - 1.3, { mode: "stand", expr: f >= 534 - 2 ? "stern" : "pained" });
      for (let i = 0; i < 4; i++) { const a = t * 6 + i * 1.7; out.fx.push({ key: "fly", cw: 120, ch: 120, draw: (pp) => pp.dot(60, 60, 26), x: FARM[0] + 0.9 + 0.35 * Math.cos(a), y: 1.05 + 0.18 * Math.sin(a * 1.3), z: FARM[2] - 0.2 + 0.3 * Math.sin(a), w: 0.04, h: 0.04 }); }
      burst(out, f, 520, FARM[0] + 0.9, 0.75, FARM[2] - 0.1, 0.9);
      break;
    }
    case 6: {
      if (f < 640) break;
      stand(out, cam, t, 12, GUARD, "gd", OFF[0] + 2.6, 0, OFF[2] + 29.5, { mode: "stand", expr: f >= 659 - 2 ? "shock" : "neutral" });
      drop(out, f, "bagoff", 400, 400, () => (pp) => fxBag(pp, 0), [OFF[0] + 0.9, 12, OFF[2] + 28.5], [OFF[0] + 0.9, 0.45, OFF[2] + 28.5], 645, 659, 0.85, 0.85, 0);
      if (f >= 659) { bag(out, OFF[0] + 0.9, 0, OFF[2] + 28.5, 0, 0.8); spill(out, OFF[0] + 1.1, 0, OFF[2] + 28.9, 0, 1.6); }
      burst(out, f, 659, OFF[0] + 0.9, 0.6, OFF[2] + 28.5, 1.6);
      break;
    }
    case 7: case 8: case 15: {
      const on = speakersOn(id, f);
      const soldierHere = id === 7 || (id === 8 && f < 812) || id === 15;
      if (soldierHere) {
        const ex: Expr = id === 7 ? (f >= 765 - 2 ? "smile" : "stern") : id === 8 ? "grin" : f >= 1852 + 4 ? "smile_closed" : "neutral";
        stand(out, cam, t, 30, SK_SOLDIER, "sk", CB[0] - 0.78, 0, CB[2] + 0.5, { mode: "stand", expr: ex, wave: 0.15 });
      }
      if (id === 8 && f >= 812 && f < 845) CONES.forEach(([cx, cy], k) => puff(out, f, 815 + k * 4, SPK[0] + cx, cy + 0.6, SPK[2] + 1.0, 2.2, 18));
      if (on && (id !== 8 || f < 928)) blast(out, t, id === 8 && f >= 858 ? 70 : 24, id === 8 && f >= 858 ? 26 : 12, id === 8 && f >= 858 ? 0.9 : 0.8);
      if (id === 8 && f >= 928) { // the North soldier in his street: hands on ears -> secretly bopping along
        const bop = f >= 974;
        const ex: Expr = bop ? "smile_closed" : f >= 969 - 2 ? "dazed" : f >= 947 - 2 ? "pained" : "stern";
        stand(out, cam, t, 31, NK_SOLDIER, "nk", STREET[0], bop ? 0.04 * Math.abs(Math.sin(t * 8)) : 0, STREET[2], { mode: "stand", expr: ex, prop: bop ? null : "ears", headTilt: bop ? q(7 * Math.sin(t * 8), 1) : 0 });
        for (let i = 0; i < 8; i++) {
          const u = (t * 0.45 + hash(i, 7)) % 1, col = NOTE_COLS[i % 5], kind = i % 2;
          out.fx.push({ key: `note${kind}${col}`, cw: 220, ch: 240, draw: (pp) => fxNoteC(pp, kind, col), x: STREET[0] - 2.2 + 4.4 * hash(i, 8), y: 0.8 + 2.4 * hash(i, 9) + 0.3 * Math.sin(u * 8), z: STREET[2] - 3.5 + 8 * u, w: 0.32, h: 0.35, rot: 0.3 * Math.sin(t * 5 + i) });
        }
        waves(out, t * 1.2, [STREET[0], 1.6, STREET[2] - 3.2], [0, 0, 1], 2, 4.5, 1.6, 0.6);
      }
      break;
    }
    case 9: {
      if (f < 1066) stand(out, cam, t, 40, NK_SOLDIER, "nk", HEAP[0] + 2.8, 0, HEAP[2] - 3.8, { mode: "stand", expr: "grin", wave: 1 });
      else { stand(out, cam, t, 41, SK_SOLDIER, "sk", 3.0, 0.18, -9.6, { mode: "stand", expr: f >= 1092 ? "laugh" : "grin", wave: 1 }); blast(out, t, 22, 12, 0.6); }
      break;
    }
    case 10: { // gusts shove the balloon about
      const b = balloonsAt(10, f)[0].p;
      for (const [g0, dir] of [[1166, 1], [1206, -1], [1226, 1]] as const) {
        if (f < g0 || f >= g0 + 22) continue;
        const u = q((f - g0) / 22, 22);
        out.fx.push({ key: `gust${u}`, cw: 600, ch: 200, draw: (pp) => fxGust(pp, u), x: b[0] - dir * 3.5, y: b[1] - 1.5 + (g0 % 3), z: b[2] - 1, w: 7 * dir, h: 2.3 });
      }
      break;
    }
    case 11: {
      const k = f < 1303 ? 1 : 1 - clamp01((f - 1303) / 10);
      const ex: Expr = f >= 1315 ? "grin" : f >= 1296 ? "whistle" : f >= 1281 ? "smile_closed" : "smile";
      stand(out, cam, t, 50, KID, "kid", KIDP[0], 0, KIDP[2], { mode: "stand", expr: ex, prop: ["dandelion", q(k, 14)] }, undefined, {}, 0.72);
      if (f >= 1303) for (let i = 0; i < 22; i++) {
        const tt = (f - 1303 - (i % 5)) / FPS;
        if (tt < 0) continue;
        const sx = -0.6 - 0.5 * hash(i, 1), sy = 0.25 + 0.3 * hash(i, 2), sz = -0.4 - 0.4 * hash(i, 3), spread = (hash(i, 4) - 0.5) * 0.6;
        const g = smooth((f - 1318) / 25) * 1.6; // the wind takes them
        out.fx.push({ key: "seed", cw: 120, ch: 120, draw: fxSeed, x: KIDP[0] - 0.13 + (sx - g) * tt + spread * tt, y: 0.92 + sy * tt + 0.08 * Math.sin(tt * 5 + i), z: KIDP[2] + 0.05 + (sz - g * 0.4) * tt + spread * 0.5, w: 0.12, h: 0.12, rot: 0.3 * Math.sin(tt * 3 + i) });
      }
      if (f >= 1318 && f < 1346) { const u = q((f - 1318) / 28, 22); out.fx.push({ key: `gust${u}`, cw: 600, ch: 200, draw: (pp) => fxGust(pp, u), x: KIDP[0] - 0.2, y: 1.5, z: KIDP[2] - 0.6, w: -2.4, h: 0.8 }); }
      break;
    }
    case 13: tower(out, t, f, true, cam); break;
    case 14: {
      const relief = f >= 1745 - 2;
      stand(out, cam, t, 60, FARMERS[1], "fa1", HOME[0] + 0.8, 0, HOME[2] + 5.4, { mode: "stand", expr: relief ? "relief" : "dazed", prop: relief ? null : "ears" });
      if (!relief) waves(out, t * 1.3, [HOME[0] + 0.8, 1.7, HOME[2] + 8.5], [0, 0, -1], 3, 3.0, 1.2, 0.55);
      if (f >= 1709) stand(out, cam, t, 61, WORKER, "wk", HOME[0] - 1.4, 0, HOME[2] + 5.0, { mode: "stand", expr: "grin", prop: "window" });
      if (!relief && f < 1709) out.fx.push({ key: "sweat", cw: 120, ch: 160, draw: (pp) => fxSweat(pp), x: HOME[0] + 1.12, y: 1.98 - 0.12 * ((t * 0.8) % 1), z: HOME[2] + 5.5, w: 0.08, h: 0.11 });
      break;
    }
    case 16: {
      const content = f >= 2063 - 2;
      soldiers(content ? "smile_closed" : "neutral", content ? "smile_closed" : "neutral");
      break;
    }
  }
  if (id === 15 && f >= 1865) {
    const quiet = !northOn(15, f);
    if (!quiet) tower(out, t, f, false);
    stand(out, cam, t, 70, NK_SOLDIER, "nk", LS[0] + 2.4, 0, LS[2] - 4.4, { mode: "stand", expr: quiet ? "relief" : "pained", prop: quiet ? null : "ears" });
  }
  void bodyFront; void bodySide; void fxContact; void fxShadow; void D0; void HOME; void LEAD;
  return out;
};
export { FPS };
