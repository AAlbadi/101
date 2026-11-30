// Static scenery for the Flagpole War: ground and the DMZ strip, fences, the demarcation line, the South village
// (low houses with coloured roofs, rice paddies, observation post, the shop), the North village (Kijong-dong:
// concrete blocks with bright blue hip roofs, hollow or painted windows), the loudspeaker tower, hills and trees.
import * as THREE from "three";
import { Batch, boxGeo, quad, tri, lam, V, prop, house, roofMat, setSight, Ray, Style, inTheWay } from "./build";
import { grassHD, stoneHD } from "./paint";
import { blockFacade, winGrid, paddyTex, dirtTex, fieldsTex, shopFront, awningTex, officeFacade, WIN_W, WIN_H } from "./kpaint";
import { OP, LS, SHOP, SPK, CB, SOCK, OFF, AF } from "./story";

const rep2 = (t: THREE.Texture, x: number, y: number) => { const c = t.clone(); c.repeat.set(x, y); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.needsUpdate = true; return c; };
/** horizontal quad facing up at height y covering x0..x1, z0..z1 */
export const flat = (x0: number, x1: number, z0: number, z1: number, y: number, u = 1, v = 1) =>
  quad(V(x0, y, z1), V(x1, y, z1), V(x1, y, z0), V(x0, y, z0), u, v);

// ---------------- the North village ----------------
export type Block = { x: number; z: number; w: number; d: number; h: number; kind: "hollow" | "painted"; lights?: boolean; blankEast?: boolean };
export const BLOCKS: Block[] = [
  { x: -40, z: 100, w: 26, d: 10, h: 16, kind: "hollow" },              // B0: through its holes you see the hills
  { x: 0, z: 98, w: 22, d: 10, h: 19.2, kind: "hollow" },               // B1: the first telescope target
  { x: 38, z: 102, w: 24, d: 10, h: 16, kind: "hollow", lights: true }, // B2: the timer lights
  { x: -19, z: 132, w: 14, d: 10, h: 22.4, kind: "painted", lights: true },
  { x: 19, z: 128, w: 14, d: 10, h: 16, kind: "painted", lights: true, blankEast: true }, // B4: painted front; the painter's side wall (x = 26)
  { x: -74, z: 140, w: 20, d: 10, h: 12.8, kind: "painted", lights: true },
  { x: -19, z: 162, w: 14, d: 12, h: 25.6, kind: "painted", lights: true },
  { x: 62, z: 150, w: 20, d: 10, h: 12.8, kind: "painted", lights: true },
  { x: 19, z: 160, w: 14, d: 10, h: 19.2, kind: "painted", lights: true },
];
/** lit panes (front windows, a few cm inside the facade): world.ts toggles them */
export type Pane = { x: number; y: number; z: number; block: number; i: number };
export const PANES: Pane[] = (() => {
  const out: Pane[] = [];
  BLOCKS.forEach((b, bi) => {
    if (!b.lights) return;
    const zf = b.z - b.d / 2;
    winGrid(b.w, b.h).forEach(([u, y], i) => out.push({ x: b.x - b.w / 2 + u, y, z: zf + (b.kind === "hollow" ? 0.25 : -0.04), block: bi, i }));
  });
  return out;
})();
const BLUE_ROOF = "#2f7fe0";
const block = (bt: Batch, b: Block, key: string) => {
  const hw = b.w / 2, hd = b.d / 2, h = b.h, x = b.x, z = b.z;
  const side = DoubleIf(b.kind === "hollow");
  const front = lam(`kf_${key}`, () => ({ map: blockFacade(`f${key}`, b.w, h, b.kind), alphaTest: 0.5, side }));
  const back = lam(`kb_${key}`, () => ({ map: blockFacade(`b${key}`, b.w, h, b.kind), alphaTest: 0.5, side }));
  const ends = lam(`ke_${key}`, () => ({ map: blockFacade(`e${key}`, b.d, h, "blank"), side }));
  bt.add(quad(V(x + hw, 0, z - hd), V(x - hw, 0, z - hd), V(x - hw, h, z - hd), V(x + hw, h, z - hd)), front); // faces -z (south)
  bt.add(quad(V(x - hw, 0, z + hd), V(x + hw, 0, z + hd), V(x + hw, h, z + hd), V(x - hw, h, z + hd)), back);  // faces +z
  bt.add(quad(V(x - hw, 0, z - hd), V(x - hw, 0, z + hd), V(x - hw, h, z + hd), V(x - hw, h, z - hd)), ends);  // -x
  bt.add(quad(V(x + hw, 0, z + hd), V(x + hw, 0, z - hd), V(x + hw, h, z - hd), V(x + hw, h, z + hd)), ends);  // +x
  // eave band + blue hip roof
  const o = 0.6, rh = 0.32 * b.d, ex0 = x - hw - o, ex1 = x + hw + o, ez0 = z - hd - o, ez1 = z + hd + o, r0 = x - hw + hd, r1 = x + hw - hd;
  bt.add(boxGeo(V(ex0, h - 0.35, ez0), V(ex1, h, ez1), 2, true), lam("eave", () => ({ color: "#f2ede2" })));
  const rm = roofMat(BLUE_ROOF);
  const ru = (b.w + 2 * o) / 3, rv = Math.hypot(hd + o, rh) / 3;
  bt.add(quad(V(ex1, h, ez0), V(ex0, h, ez0), V(r0, h + rh, z), V(r1, h + rh, z), ru, rv), rm);
  bt.add(quad(V(ex0, h, ez1), V(ex1, h, ez1), V(r1, h + rh, z), V(r0, h + rh, z), ru, rv), rm);
  bt.add(tri(V(ex0, h, ez0), V(ex0, h, ez1), V(r0, h + rh, z)), rm);
  bt.add(tri(V(ex1, h, ez1), V(ex1, h, ez0), V(r1, h + rh, z)), rm);
};
const DoubleIf = (d: boolean) => (d ? THREE.DoubleSide : THREE.FrontSide);

// ---------------- the South village ----------------
const KSTYLES: Style[] = [
  { wall: "#f1ebdd", shutter: "#3f6fb5", roof: "#4f7fc4" },
  { wall: "#efe2c6", shutter: "#2f6a43", roof: "#c8574a" },
  { wall: "#f3efe6", shutter: "#5a3b2a", roof: "#5f9a6a" },
  { wall: "#ead9b8", shutter: "#3f6fb5", roof: "#d9853b" },
];
const SOUTH_HOUSES: [number, number][] = [
  [-48, -118], [-36, -120], [-24, -118], [-12, -121], [0, -119], [12, -120],
  [-46, -134], [-20, -136], [-6, -134], [8, -135], [20, -133],
  [-14, -154], [0, -155], [14, -153], [26, -152], [42, -128], [44, -142], [-56, -150],
];

// ---------------- props ----------------
const cyl = (a: THREE.Vector3, b: THREE.Vector3, r0: number, r1 = r0, seg = 10) => {
  const g = new THREE.CylinderGeometry(r1, r0, a.distanceTo(b), seg);
  const m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()), V(1, 1, 1));
  return g.applyMatrix4(m);
};
export { cyl };

export const buildDMZ = (root: THREE.Object3D, rays: Ray[]) => {
  setSight(rays);
  const b = new Batch(), r = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })();
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length) % a.length];
  // ---- ground: farmland outside the fences, wild meadow inside the strip ----
  const G = lam("fieldsK", () => ({ map: rep2(fieldsTex(), 1, 1) }));
  const wild = lam("wildK", () => ({ map: rep2(grassHD(), 1, 1), color: "#aecb86" }));
  for (const [z0, z1] of [[-3000, -236], [236, 3000]]) b.add(flat(-3000, 3000, z0, z1, 0, 6000 / 160, (z1 - z0) / 160), G);
  b.add(flat(-3000, 3000, -236, 236, 0.005, 600, 47.2), wild);
  // patrol roads just inside both fences: two pale lines that draw the strip from the air
  const patrol = lam("patrol", () => ({ map: rep2(dirtTex(), 1, 1), color: "#efe3c8" }));
  for (const zf of [-1, 1]) b.add(flat(-3000, 3000, zf > 0 ? 222 : -230, zf > 0 ? 230 : -222, 0.012, 750, 2), patrol);
  // ---- the demarcation line: a concrete kerb where the soldiers stand, yellow marker posts along it ----
  const conc = lam("kerb", () => ({ map: stoneHD("kerbHD", ["#d8d4cb", "#cfcac0", "#e0dcd3", "#c9c3b8"], "#a9a294") }));
  b.add(boxGeo(V(-30, 0, -0.3), V(30, 0.16, 0.3), 2), conc);
  b.add(flat(-30, 30, -6, -0.3, 0.012, 15, 1.4), lam("gravelS", () => ({ map: rep2(dirtTex(), 1, 1), color: "#e8e2d6" })));
  b.add(flat(-30, 30, 0.3, 6, 0.012, 15, 1.4), lam("gravelN", () => ({ map: rep2(dirtTex(), 1, 1), color: "#d9d3c6" })));
  const post = lam("mpost", () => ({ color: "#6b6b66" })), plate = lam("mplate", () => ({ color: "#f2c230" }));
  for (let x = -1500; x <= 240; x += 30) {
    if (Math.abs(x) < 35) continue;
    b.add(boxGeo(V(x - 0.06, 0, -0.06), V(x + 0.06, 2.2, 0.06)), post);
    b.add(boxGeo(V(x - 0.45, 1.7, -0.03), V(x + 0.45, 2.3, 0.03)), plate);
  }
  // ---- the DMZ fences (posts + wires) ----
  const fp = lam("fpost", () => ({ color: "#8b8f8c" })), wire = lam("fwire", () => ({ color: "#5c605d" }));
  for (const zf of [-230, 230]) {
    for (let x = -1500; x <= 1500; x += 6) b.add(boxGeo(V(x - 0.12, 0, zf - 0.12), V(x + 0.12, 3.6, zf + 0.12)), fp);
    for (const y of [0.8, 1.6, 2.4, 3.2]) b.add(boxGeo(V(-1500, y - 0.025, zf - 0.025), V(1500, y + 0.025, zf + 0.025)), wire);
    for (let x = -1500; x <= 1500; x += 6) b.add(boxGeo(V(x - 0.02, 3.35, zf - 0.3), V(x + 0.02, 3.4, zf + 0.3)), wire);
  }
  // ---- South village ----
  b.add(flat(-62, 52, -129.5, -126.5, 0.014, 38, 1), lam("road", () => ({ map: rep2(dirtTex(), 1, 1) })));
  b.add(flat(-4, -1, -230, -126.5, 0.014, 1, 34), lam("road", () => ({ map: rep2(dirtTex(), 1, 1) })));
  b.add(flat(18, 42, -90, -66, 0.016, 6, 6), lam("plaza", () => ({ map: stoneHD("plazaHD", ["#ddd6c8", "#d3cbbb", "#e4ddd0", "#cbc2b1"], "#ada392") })));
  SOUTH_HOUSES.forEach(([x, z], i) => house(b, x, z, 0, 9, 7, 3.4, i, 0, KSTYLES[i % KSTYLES.length]));
  // paddies east and west of the village: water + seedlings in cells, dikes between
  const pad = lam("paddy", () => ({ map: rep2(paddyTex(), 1, 1) })), dike = lam("dike", () => ({ map: rep2(dirtTex(), 1, 1), color: "#c2b08a" }));
  for (const [x0, x1] of [[46, 166], [-176, -66]]) for (let x = x0; x < x1; x += 20) for (let z = -186; z < -62; z += 16) {
    b.add(flat(x + 0.3, x + 19.7, z + 0.3, z + 15.7, 0.01, 19.4 / 8, 15.4 / 8), pad);
    b.add(boxGeo(V(x - 0.3, 0, z - 0.3), V(x + 20.3, 0.22, z + 0.3)), dike);
    b.add(boxGeo(V(x - 0.3, 0, z - 0.3), V(x + 0.3, 0.22, z + 16.3)), dike);
  }
  // the observation post: sandbag arc in front of the big binoculars
  const sand = lam("sandbag", () => ({ color: "#cdb98e" }));
  for (let row = 0; row < 3; row++) for (let k = -3; k <= 3; k++) {
    const a = k * 0.32 + (row % 2) * 0.16, R = 1.15, cx = OP[0] + Math.sin(a) * R, cz = OP[2] + 0.3 + Math.cos(a) * R * 0.5;
    const g = new THREE.SphereGeometry(1, 12, 8); g.scale(0.32, 0.17, 0.2);
    b.add(g, sand, new THREE.Matrix4().compose(V(cx, 0.17 + row * 0.3, cz + 0.4), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), a), V(1, 1, 1)));
  }
  const iron = lam("scopeIron", () => ({ color: "#3e4a3c" })), black = lam("scopeBlack", () => ({ color: "#26282a" }));
  for (const dx of [-0.12, 0.12]) {
    b.add(cyl(V(OP[0] + dx, 1.45, OP[2] + 0.12), V(OP[0] + dx, 1.45, OP[2] + 0.72), 0.085, 0.11, 14), iron);
    b.add(cyl(V(OP[0] + dx, 1.45, OP[2] + 0.7), V(OP[0] + dx, 1.45, OP[2] + 0.76), 0.12, 0.12, 14), black);
    b.add(cyl(V(OP[0] + dx, 1.45, OP[2] + 0.02), V(OP[0] + dx, 1.45, OP[2] + 0.13), 0.05, 0.05, 10), black);
  }
  b.add(boxGeo(V(OP[0] - 0.12, 1.36, OP[2] + 0.3), V(OP[0] + 0.12, 1.42, OP[2] + 0.5)), iron);
  for (const a of [0, 2.1, 4.2]) b.add(cyl(V(OP[0], 1.36, OP[2] + 0.4), V(OP[0] + Math.sin(a) * 0.55, 0, OP[2] + 0.4 + Math.cos(a) * 0.55), 0.025), iron);
  // the shop (front faces +x at x = SHOP.x), flat roof, awning, dark doorway
  const sx = SHOP[0], sz = SHOP[2] + 2.45; // front spans z = sz .. sz - 6
  b.add(quad(V(sx, 0, sz), V(sx, 0, sz - 6), V(sx, 4.5, sz - 6), V(sx, 4.5, sz)), lam("shopfront", () => ({ map: shopFront() })));
  b.add(boxGeo(V(sx - 6, 0, sz - 6), V(sx - 0.02, 4.5, sz), 0, false), lam("shopwall", () => ({ color: "#efe2c2" })));
  b.add(boxGeo(V(sx - 6.3, 4.5, sz - 6.3), V(sx + 0.3, 4.8, sz + 0.3)), lam("shopcap", () => ({ color: "#e7dcc6" })));
  b.add(quad(V(sx + 0.01, 0.02, sz - 1.5), V(sx + 0.01, 0.02, sz - 3.37), V(sx + 0.01, 2.52, sz - 3.37), V(sx + 0.01, 2.52, sz - 1.5)), lam("doorway", () => ({ color: "#3a2c2e" })));
  const aw = lam("awning", () => ({ map: rep2(awningTex(), 3, 1), side: THREE.DoubleSide }));
  b.add(quad(V(sx + 1.1, 3.0, sz + 0.1), V(sx + 1.1, 3.0, sz - 6.1), V(sx, 3.7, sz - 6.1), V(sx, 3.7, sz + 0.1), 3, 1), aw);
  for (const z of [sz + 0.4, sz - 6.4]) b.add(boxGeo(V(sx + 2.2, 0, z - 0.06), V(sx + 2.32, 1.0, z + 0.06)), lam("bollard", () => ({ color: "#6e4b33" })));
  // ---- North village ----
  b.add(flat(-75, 72, 107.5, 122.5, 0.014, 30, 3), lam("nstreet", () => ({ map: rep2(dirtTex(), 1, 1), color: "#e6e0d4" })));
  b.add(flat(13, 23, 60, 107.5, 0.014, 2, 10), lam("nstreet", () => ({ map: rep2(dirtTex(), 1, 1), color: "#e6e0d4" })));
  BLOCKS.forEach((bl, i) => {
    block(b, bl, String(i));
    if (bl.blankEast) b.add(quad(V(bl.x + bl.w / 2 + 0.01, 0, bl.z + bl.d / 2), V(bl.x + bl.w / 2 + 0.01, 0, bl.z - bl.d / 2), V(bl.x + bl.w / 2 + 0.01, bl.h, bl.z - bl.d / 2), V(bl.x + bl.w / 2 + 0.01, bl.h, bl.z + bl.d / 2)),
      lam("blankEast", () => ({ map: blockFacade("eastblank", bl.d, bl.h, "blank") })));
  });
  // loudspeaker tower: a pole, a frame and four horns facing south
  const grey = lam("lsGrey", () => ({ color: "#8e9399" })), horn = lam("lsHorn", () => ({ color: "#d9dcd8", side: THREE.DoubleSide }));
  b.add(cyl(V(LS[0], 0, LS[2]), V(LS[0], 13.2, LS[2]), 0.28, 0.18, 12), grey);
  b.add(boxGeo(V(LS[0] - 1.8, 10.4, LS[2] - 0.2), V(LS[0] + 1.8, 10.6, LS[2] + 0.2)), grey);
  b.add(boxGeo(V(LS[0] - 1.8, 12.4, LS[2] - 0.2), V(LS[0] + 1.8, 12.6, LS[2] + 0.2)), grey);
  for (const [dx, y] of [[-1.1, 11.5], [1.1, 11.5], [-1.1, 13.3], [1.1, 13.3]]) {
    const g = new THREE.CylinderGeometry(0.85, 0.18, 1.5, 18, 1, true); g.rotateX(-Math.PI / 2 - 0.12);
    b.add(g, horn, new THREE.Matrix4().makeTranslation(LS[0] + dx, y - 0.3, LS[2] - 0.75));
    b.add(cyl(V(LS[0] + dx, y - 0.3, LS[2] + 0.05), V(LS[0] + dx, y - 0.3, LS[2] - 0.05), 0.26, 0.26, 12), grey);
  }

  // ---- the South's speaker wall: a steel frame holding 3 x 2 big black cabinets, on a concrete pad ----
  const steel = lam("spkSteel", () => ({ color: "#8e959c" })), cab = lam("spkCab", () => ({ color: "#33363c" }));
  const spad = lam("spkPad", () => ({ map: stoneHD("kerbHD", ["#d8d4cb", "#cfcac0", "#e0dcd3", "#c9c3b8"], "#a9a294") }));
  b.add(boxGeo(V(SPK[0] - 8, 0, SPK[2] - 3), V(SPK[0] + 11, 0.18, SPK[2] + 3.2), 2), spad);
  for (const dx of [-5.8, 0, 5.8]) {
    b.add(boxGeo(V(SPK[0] + dx - 0.18, 0, SPK[2] - 1.2), V(SPK[0] + dx + 0.18, 8.2, SPK[2] - 0.84)), steel);
    b.add(cyl(V(SPK[0] + dx, 0.2, SPK[2] - 3.0), V(SPK[0] + dx, 7.6, SPK[2] - 1.0), 0.1, 0.1, 6), steel); // back strut
  }
  for (const y of [0.55, 3.75, 6.95]) b.add(boxGeo(V(SPK[0] - 5.98, y, SPK[2] - 1.2), V(SPK[0] + 5.98, y + 0.25, SPK[2] - 0.84)), steel);
  for (const cx of [-3.85, 0, 3.85]) for (const cy of [2.2, 5.4]) {
    b.add(boxGeo(V(SPK[0] + cx - 1.8, cy - 1.45, SPK[2] - 0.84), V(SPK[0] + cx + 1.8, cy + 1.45, SPK[2] + 0.84)), cab);
    // grille ring (cones themselves are posed in world.ts)
    const ring = new THREE.RingGeometry(1.08, 1.26, 40); ring.translate(SPK[0] + cx, cy, SPK[2] + 0.845);
    b.add(ring, lam("spkRing", () => ({ color: "#9aa0a8" })));
  }
  b.add(boxGeo(V(SPK[0] - 6.2, 8.2, SPK[2] - 1.3), V(SPK[0] + 6.2, 8.5, SPK[2] + 0.2)), steel);
  // the control cabinet (the lever is posed in world.ts) and a cable to the wall
  b.add(boxGeo(V(CB[0] - 0.55, 0, CB[2] - 0.32), V(CB[0] + 0.55, 1.5, CB[2] + 0.32)), lam("cabinet", () => ({ color: "#77845f" })));
  b.add(boxGeo(V(CB[0] - 0.6, 1.5, CB[2] - 0.38), V(CB[0] + 0.6, 1.58, CB[2] + 0.38)), lam("cabTop", () => ({ color: "#5f6a4b" })));
  b.add(boxGeo(V(CB[0] - 0.42, 0.25, CB[2] + 0.322), V(CB[0] - 0.02, 1.2, CB[2] + 0.33)), lam("cabDoor", () => ({ color: "#6a7655" })));
  b.add(boxGeo(V(CB[0] + 0.05, 1.05, CB[2] + 0.322), V(CB[0] + 0.45, 1.45, CB[2] + 0.33)), lam("cabPlate", () => ({ color: "#d9d4c4" })));
  b.add(cyl(V(CB[0] - 0.4, 0.05, CB[2] - 0.1), V(SPK[0] + 6, 0.05, SPK[2] + 0.4), 0.05), lam("cable", () => ({ color: "#26282a" })));
  // the North's launch yard: wind sock pole (the sock is posed in world.ts), a few crates
  b.add(cyl(V(SOCK[0], 0, SOCK[2]), V(SOCK[0], 6.2, SOCK[2]), 0.07, 0.05, 8), lam("sockPole", () => ({ color: "#b7bcc2" })));
  b.add(boxGeo(V(-24, 0, 68), V(-22.6, 0.9, 69.2)), lam("crate", () => ({ color: "#a37a4c" })));
  b.add(boxGeo(V(-22.4, 0, 68.2), V(-21.2, 0.8, 69.3)), lam("crate", () => ({ color: "#a37a4c" })));
  b.add(flat(-26, 6, 62, 80, 0.013, 6, 4), lam("yard", () => ({ map: rep2(dirtTex(), 1, 1), color: "#ddd6c8" })));
  // the activists' field: a farm track along the south fence
  b.add(flat(AF[0] - 40, AF[0] + 40, AF[2] - 2.2, AF[2] + 0.4, 0.013, 16, 1), lam("road", () => ({ map: rep2(dirtTex(), 1, 1) })));
  // ---- the presidential office: a long white block, a lawn, a hedge, a flagpole (the flag is posed in world.ts) ----
  const ow = 64, oh = 15, od = 20, ox = OFF[0], oz = OFF[2];
  b.add(flat(ox - 70, ox + 70, oz + od / 2, oz + 90, 0.012, 140 / 8, 80 / 8), lam("lawn", () => ({ map: rep2(grassHD(), 1, 1), color: "#b6d98c" })));
  b.add(quad(V(ox - ow / 2, 0, oz + od / 2), V(ox + ow / 2, 0, oz + od / 2), V(ox + ow / 2, oh, oz + od / 2), V(ox - ow / 2, oh, oz + od / 2)), lam("offF", () => ({ map: officeFacade(ow, oh) })));
  b.add(boxGeo(V(ox - ow / 2, 0, oz - od / 2), V(ox + ow / 2, oh, oz + od / 2 - 0.02), 0, false), lam("offWall", () => ({ color: "#e8e6e0" })));
  b.add(boxGeo(V(ox - ow / 2 - 0.5, oh, oz - od / 2 - 0.5), V(ox + ow / 2 + 0.5, oh + 0.7, oz + od / 2 + 0.5)), lam("offCap", () => ({ color: "#cfd3d8" })));
  b.add(boxGeo(V(ox - 8, 0, oz + od / 2), V(ox + 8, 0.35, oz + od / 2 + 4)), conc);
  const hedge = lam("hedge", () => ({ color: "#4f9a45" }));
  for (const sx of [-1, 1]) b.add(boxGeo(V(ox + sx * 9, 0, oz + od / 2 + 5), V(ox + sx * 40, 1.0, oz + od / 2 + 6.4)), hedge);
  b.add(cyl(V(ox - 2, 0, oz + 18), V(ox - 2, 13, oz + 18), 0.12, 0.08, 10), lam("offPole", () => ({ color: "#e9ebee" })));
  for (const [x, z] of [[ox - 50, oz + 30], [ox + 48, oz + 34], [ox - 36, oz + 60], [ox + 30, oz + 70]]) prop(b, {}, "tree_oak", x, 0, z, 9, x * 0.1);
  // ---- hills beyond the fences ----
  const hill = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  const hm = [lam("hillA", () => ({ color: "#78b257" })), lam("hillB", () => ({ color: "#6aa24e" })), lam("hillC", () => ({ color: "#8bbf63" }))];
  ([[-700, 650, 320, 90, 200], [-200, 820, 380, 120, 220], [380, 700, 300, 100, 200], [900, 600, 360, 80, 220],
    [-800, -620, 340, 85, 200], [-150, -760, 380, 110, 220], [450, -650, 320, 95, 200], [1000, -560, 300, 70, 200],
    [-1400, 0, 300, 120, 500], [1500, 100, 320, 110, 520]] as const).forEach(([x, z, sx2, sy, sz2], i) =>
    b.add(hill, hm[i % 3], new THREE.Matrix4().compose(V(x, -2, z), new THREE.Quaternion(), V(sx2, sy, sz2))));
  // ---- trees: around the villages, wild clumps in the strip, rows outside ----
  const trees = ["tree_oak", "tree_default", "tree_fat", "tree-high-round", "tree"];
  for (let i = 0; i < 90; i++) {
    const x = (r() - 0.5) * 700, z = (r() - 0.5) * 440;
    if (Math.abs(z) < 12 || (Math.abs(x) < 80 && z > 50 && z < 200) || (x > -70 && x < 60 && z < -80 && z > -170) || (x > 40 && x < 170 && z < -60)) continue;
    prop(b, {}, pick(trees), x, 0, z, 7 + r() * 5, r() * 6);
  }
  for (let i = 0; i < 260; i++) { // wild scrub all along the strip
    const x = (r() - 0.5) * 1400, z = (r() < 0.5 ? -1 : 1) * (40 + r() * 175);
    if ((Math.abs(x) < 90 && z > 50 && z < 200) || (x > -190 && x < 180 && z < -50 && z > -200)) continue;
    prop(b, {}, pick(["tree_fat", "tree_oak", "plant_bushLarge", "tree_default"]), x, 0, z, 5 + r() * 6, r() * 6);
  }
  for (const [x, z] of [[-62, -112], [-60, -160], [36, -165], [-70, 96], [66, 98], [-72, 160], [70, 165], [8, -98]])
    prop(b, {}, pick(trees), x + r() * 3, 0, z + r() * 3, 8 + r() * 3, r() * 6);
  for (let i = 0; i < 80; i++) {
    const a = r() * Math.PI * 2, d = 320 + r() * 380;
    prop(b, {}, pick(["tree_cone", "tree_default", "tree_oak"]), Math.cos(a) * d * 1.5, 0, Math.sin(a) * d, 12 + r() * 6, r() * 6);
  }
  b.build(root);
  setSight([]);
  void inTheWay; void WIN_W; void WIN_H;
};
