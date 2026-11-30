// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, KID, SK_SOLDIER, NK_SOLDIER, FARMER, PAINTER, fxContact, fxShadow, fxBurst, fxWave, fxPaper, fxSweat,
  Outfit, Expr, FrontOpts, SideOpts,
} from "./toon";
import { FPS, D0, SHOTS, V3, smooth, clamp01, LS, OP, NP } from "./story";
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
const SWAPS: Record<number, number[]> = { 6: [706 / FPS], 13: [1605 / FPS], 17: [1902 / FPS] };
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
const L = LEAD;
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

/** sound rings travelling from p along dir (unit), n of them, period s */
const waves = (out: Stage, t: number, p: V3, dir: V3, n: number, len: number, size: number, alpha = 1) => {
  for (let k = 0; k < n; k++) {
    const u = (t * 0.9 + k / n) % 1, s = size * (0.5 + 1.2 * u);
    out.fx.push({ key: `wave${q(u, 30)}|${q(alpha, 10)}`, cw: 400, ch: 400, draw: (pp) => fxWave(pp, q(u, 30), q(alpha, 10)), x: p[0] + dir[0] * len * u, y: p[1] + dir[1] * len * u, z: p[2] + dir[2] * len * u,
      w: s, h: s, soft: true });
  }
};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1], f = fr(t);
  curId = id;
  LNAME = s.light;
  findSun(cam, SUN);
  switch (id) {
    case 1: { // the line: South soldier (faces +z), North soldier (faces -z), side-on
      stand(out, cam, t, 1, SK_SOLDIER, "sk", 0, 0.16, -0.62, { mode: "stand", expr: "stern" }, [0, 1], { mode: "stand", expr: "stern" });
      stand(out, cam, t, 2, NK_SOLDIER, "nk", 0, 0.16, 0.62, { mode: "stand", expr: "stern" }, [0, -1], { mode: "stand", expr: "stern" });
      break;
    }
    case 4: { // farmers planting rice: they bend and straighten
      const spots: [number, number][] = [[60.5, -111.4], [59.0, -110.1], [57.4, -111.1]];
      spots.forEach(([x, z], k) => {
        const bend = 14 + 14 * Math.sin(t * 2.4 + k * 1.9);
        const expr: Expr = f > 438 - 2 ? (["smile", "grin", "smile_closed"] as Expr[])[k] : "smile_closed";
        stand(out, cam, t, 10 + k, FARMERS[k], `fa${k}`, x, 0.02, z, { mode: "stand", expr, tilt: q(bend, 2) * (k % 2 ? -1 : 1) });
      });
      break;
    }
    case 5: {
      if (f >= 578 && f < 636) for (const [dx, y] of [[-1.1, 11.2], [1.1, 11.2], [-1.1, 13.0], [1.1, 13.0]]) waves(out, t * 1.6, [LS[0] + dx, y, LS[2] - 1.7], [0.3, -0.1, -0.95], 2, 3.2, 1.3, 0.75);
      if (f >= 636) { // a farmer covers his ears; rings arrive from the north
        const shout = f >= 640;
        stand(out, cam, t, 20, FARMERS[0], "fa0", 4, 0, -100, { mode: "stand", expr: shout ? "pained" : "nervous", prop: shout ? "ears" : null });
        waves(out, t, [4.9, 2.6, -98.6], [-0.2, -0.05, -0.98], 2, 1.6, 0.55, 0.55);
      }
      break;
    }
    case 6: { // three farmers in front of the pole base; it shoots up behind them
      const up = f >= 706 - 2, done = f >= 756 - 2;
      const spots: [number, number][] = [[29.2, -86.6], [31.0, -87.4], [32.6, -86.4]];
      spots.forEach(([x, z], k) => {
        const expr: Expr = !up ? "neutral" : !done ? (k === 1 ? "shock" : "relief_open") : (["grin", "laugh", "grin"] as Expr[])[k];
        const hop = done && k === 1 ? Math.max(0, Math.sin((f - 756) * 0.45)) * 0.12 : 0;
        stand(out, cam, t, 30 + k, FARMERS[k], `fa${k}`, x, hop, z, { mode: "stand", expr, wave: done && k !== 1 ? q(Math.sin(t * 9 + k), 30) : undefined }, undefined, {}, 1, true);
      });
      break;
    }
    case 7: { // haulers: four North soldiers hauling the flag rope hand over hand
      if (f >= 858) {
        const spots: [number, number][] = [[NP[0] + 7.4, NP[2] - 9.0], [NP[0] + 6.2, NP[2] - 7.8], [NP[0] + 5.0, NP[2] - 6.6], [NP[0] + 3.8, NP[2] - 5.4]];
        spots.forEach(([x, z], k) => {
          const ph = q(0.5 + 0.5 * Math.sin(t * 5.2 + k * 1.3), 12);
          const expr: Expr = f > 927 - 2 ? (k % 2 ? "pained" : "dazed") : k % 2 ? "nervous" : "pained";
          stand(out, cam, t, 40 + k, NK_SOLDIER, "nk", x, 0, z, { mode: "stand", expr, prop: ["haul", ph], tilt: q(9 + 5 * ph, 2) });
        });
      }
      break;
    }
    case 8: { // the South soldier at the binoculars, side-on, facing north (+z)
      stand(out, cam, t, 50, SK_SOLDIER, "sk", OP[0], 0, OP[2] - 0.16, {}, [0, 1], { mode: "stand", expr: f > 990 ? "stern" : "neutral" });
      break;
    }
    case 10: { // a paper scrap blowing down the empty street
      const u = (t - T(1192)) * 0.55;
      out.fx.push({ key: `paper${q((t * 3) % 1, 12)}`, cw: 200, ch: 200, draw: (pp) => fxPaper(pp, q((t * 3) % 1, 12)), x: 18.8 + Math.sin(t * 1.7) * 0.6, y: 0.25 + 0.5 * Math.abs(Math.sin(t * 3.1)), z: 106 - 5 * u, w: 0.4, h: 0.4 });
      break;
    }
    case 13: { // the kid and the cut-out: watches, waves, walks up, sees it is flat
      const w0 = 1561, w1 = 1604, k = smooth((f - w0) / (w1 - w0));
      const x = -28.4 + (-32.75 + 28.4) * k, z = -148.4 + (-149.0 + 148.4) * k;
      const walking = f >= w0 && f < w1;
      const expr: Expr = f >= 1605 - 2 ? "shock" : f >= 1535 ? "grin" : "smile";
      const phase = walking ? q(((f - w0) / 30 * 1.6) % 1, 40) : 0;
      stand(out, cam, t, 60, KID, "kid", x, 0, z, { mode: "stand", expr, wave: !walking && f > 1535 && f < 1561 ? q(Math.sin(t * 10), 30) : undefined }, [-1, 0],
        { mode: walking ? "march" : "stand", phase, expr, stomp: 0.6, stride: 0.6 }, 0.72);
      break;
    }
    case 15: { // the painter on the ladder, brush going
      const k = Math.sin(t * 7.5);
      const expr: Expr = f > 1686 - 2 ? "grin" : "smile_closed";
      stand(out, cam, t, 70, PAINTER, "pt", 26.78, 3.0, 129.4, { mode: "stand", expr, prop: ["brush", q(k, 20)] }, undefined, {}, 1, false);
      break;
    }
    case 16: { // the South farmers sitting under their pole, perfectly content
      const spots: [number, number][] = [[36.4, -80.2], [38.0, -79.6], [39.6, -80.4]];
      spots.forEach(([x, z], k) => {
        const expr: Expr = f > 1790 - 2 ? (["smile_closed", "grin", "smile_closed"] as Expr[])[k] : (["smile_closed", "relief", "smile"] as Expr[])[k];
        stand(out, cam, t, 80 + k, FARMERS[k], `fa${k}`, x, 0.5, z, { mode: "sit", expr, headTilt: k === 1 && f > 1790 ? 6 : 0 });
      });
      break;
    }
    case 17: case 18: { // the proud North soldier: arm up at his pole -> "until 2010" -> deflated
      if (id === 18 && f < 1997) break;
      const proud = id === 17 && f < 1902 - 2;
      const expr: Expr = proud ? "grin" : id === 17 ? "shock" : "dazed";
      stand(out, cam, t, 90, NK_SOLDIER, "nk", NP[0] + 2, 0, NP[2] - 6, { mode: "stand", expr, wave: proud ? 1 : undefined, headTilt: id === 18 ? -4 : 0 });
      if (id === 18) {
        const u = ((t - T(1997)) * 0.8) % 1;
        out.fx.push({ key: `sweat${q(u, 20)}`, cw: 120, ch: 160, draw: (pp) => fxSweat(pp), x: NP[0] + 1.75, y: 2.0 - 0.15 * u, z: NP[2] - 6.2, w: 0.09, h: 0.12 });
      }
      if (id === 17 && f >= 1902 && f < 1902 + 7) {
        const u = (f - 1902) / 7;
        out.fx.push({ key: `burst${q(u, 30)}`, cw: 500, ch: 500, draw: (pp) => fxBurst(pp, q(u, 30)), x: NP[0] + 2, y: 1.75, z: NP[2] - 6.1, w: 1.2, h: 1.2 });
      }
      break;
    }
  }
  void NP; void bodyFront; void bodySide; void fxContact; void fxShadow; void clamp01; void D0; void L;
  return out;
};
export { FPS };
