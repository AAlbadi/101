// "Trash Balloons vs. K-Pop Speakers": timeline of the short, timed to the voice words (balloons/voice/words.json,
// frames at 30 fps). World (metres, y up, ground y = 0): the Military Demarcation Line runs along x at z = 0, the DMZ
// fences at z = +-230. The South's speaker wall stands at z = -16 facing north with its control box + lever beside it;
// the North village (Kijong-dong) around z = +125 with its loudspeaker tower LS; the North's balloon launch yard at LY;
// the South village around z = -125; the activists' field outside the south fence (AF); the presidential office lawn is
// a separate little set far away (OFF). Camera grammar as in the bridge short: smootherstep glides of 18-40 f, cuts on
// big jumps, every hold creeps in, impact kicks flip sign every frame and decay over 7 f.
export const FPS = 30;
export const TOTAL = 2125;
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;
export const easeIn = (u: number) => clamp01(u) ** 2;
export const hash = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------- places ----------------
export const SPK: V3 = [0, 0, -16];      // speaker wall centre (faces +z, north)
export const CB: V3 = [8.6, 0, -14.2];   // control cabinet; the lever pivots on its north face
export const LEVER: V3 = [8.6, 1.32, -13.86];
export const LS: V3 = [-20, 0, 84];      // the North's loudspeaker tower
export const OP: V3 = [-12, 0, -80];     // (old observation post, kept as scenery)
export const SHOP: V3 = [-34, 0, -149.45]; // (the village shop, scenery)
export const LY: V3 = [-8, 0, 72];       // the North's launch yard
export const SOCK: V3 = [-6.6, 0, 77];   // wind sock pole at the launch yard (upper centre of the yard shots)
export const AF: V3 = [41, 0, -262];     // activists' field (outside the south fence)
export const FARM: V3 = [14.5, 0, -104]; // the farmer under the trash rain (South village)
export const HOME: V3 = [0, 0, -119];    // the farmer's house (front faces +z at z = -115.5)
export const OFF: V3 = [900, 0, -930];   // presidential office (front faces +z at z = -920)
export const HEAP: V3 = [-8, 0, 74];     // the North's trash heap (golden)
export const STREET: V3 = [18.5, 0, 112]; // the North soldier in the village street

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; sunAz?: number; sunEl?: number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 89, light: "day" },              // hook: a bag splats between the two soldiers -> the speaker wall booms
  { id: 2, a: 89, b: 314, light: "day" },            // activists' balloon north -> leaflets, dollars, USB sticks over the North village
  { id: 3, a: 314, b: 370, light: "day", sunAz: 110 }, // the North launches its own
  { id: 4, a: 370, b: 480, light: "day", sunAz: 120 }, // the flock crosses -> trash rains on a farmer
  { id: 5, a: 480, b: 559, light: "day" },           // the bag with a gift bow
  { id: 6, a: 559, b: 691, light: "day", sunAz: 130 }, // more balloons -> the president's lawn
  { id: 7, a: 691, b: 781, light: "day" },           // the soldier's hand on the lever
  { id: 8, a: 781, b: 993, light: "day", sunAz: 110 }, // switched on: dust, boom, waves north, the North soldier
  { id: 9, a: 993, b: 1140, light: "golden" },       // luckily (the trash heap) / unluckily (the speaker wall)
  { id: 10, a: 1140, b: 1244, light: "day", sunAz: 120 }, // one balloon, pushed about by the wind
  { id: 11, a: 1244, b: 1366, light: "day" },        // the kid and the dandelion
  { id: 12, a: 1366, b: 1457, light: "day", sunAz: 110 }, // the wind sock swings south; let go
  { id: 13, a: 1457, b: 1625, light: "day", sunAz: 120 }, // the North's speakers: wolves, metal, ghosts
  { id: 14, a: 1625, b: 1776, light: "day", sunAz: 145 },        // the farmer who can't sleep -> the soundproof window
  { id: 15, a: 1776, b: 1935, light: "day", sunAz: 110 }, // the lever down; the North's tower goes quiet
  { id: 16, a: 1935, b: TOTAL, light: "golden" },    // silence at the line
];
export const XFADE: Record<number, number> = { 9: 8, 10: 8, 16: 10 };
export const FLASH_AT = 89;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- story state ----------------
/** speaker wall on/off by shot + frame (on: cones pump, waves + notes stream north) */
export const SWITCH_ON = 787, SWITCH_OFF = 1852;
export const speakersOn = (id: number, f: number) =>
  id === 1 ? f >= 56 : id === 8 ? f >= SWITCH_ON + 2 : id === 9 ? true : id === 15 ? f < SWITCH_OFF + 2 : false;
/** lever angle (radians about x; + = thrown up = on) */
export const leverAt = (id: number, f: number) => {
  if (id === 7) return -0.7;
  if (id === 8) return -0.7 + 1.4 * smooth((f - (SWITCH_ON - 3)) / 5);
  if (id === 15) return 0.7 - 1.4 * smooth((f - (SWITCH_OFF - 3)) / 5);
  return id >= 9 && id <= 14 ? 0.7 : -0.7;
};
/** the North's tower: noise on in 13 and in 15 until "quiet" */
export const NORTH_QUIET = 1913;
export const northOn = (id: number, f: number) => id === 13 || (id === 15 && f < NORTH_QUIET);
/** wind sock: angle of the sock about y (0 = streaming toward +x; -PI/2 = toward -z = south) and how full it is */
export const sockAt = (id: number, f: number) => {
  if (id === 12) { const k = smooth((f - 1398) / 20); return { yaw: -0.79 + k * 3.0 + 0.06 * Math.sin(f * 0.3), full: 0.5 + 0.5 * k }; }
  if (id === 3) return { yaw: 2.21 + 0.06 * Math.sin(f * 0.3), full: 1 };
  return { yaw: -0.79, full: 0.5 };
};

// ---------------- balloons ----------------
/** a balloon: envelope centre p, scale s, kind 0 = trash (milky white + plastic bag), 1 = activists' (big, pale blue +
 *  bundle); bag colour index; tilt (sway, radians about the travel axis); burst = envelope gone */
export type Balloon = { p: V3; s: number; kind: 0 | 1; bag: number; tilt: number; burst?: boolean };
const B = (p: V3, s: number, kind: 0 | 1, i: number, f: number, sway = 0.12): Balloon =>
  ({ p, s, kind, bag: Math.floor(hash(i, 3) * 4), tilt: sway * Math.sin(f * 0.07 + i * 1.7) });
/** the North's launch yard: three soldiers hold one balloon each; released at `rel`, they rise and drift south */
const yard = (out: Balloon[], f: number, rel: number, wind = 0) => {
  const spots: V3[] = [[LY[0] - 2.6, 0, LY[2] - 0.4], [LY[0], 0, LY[2] + 0.4], [LY[0] + 2.6, 0, LY[2] - 0.2]];
  spots.forEach((s, k) => {
    const t = Math.max(0, f - rel - k * 3) / FPS, up = 1.6 * t * t + 1.2 * t, dz = -(wind * t * t * 1.2 + wind * t * 1.5);
    out.push(B([s[0] - 0.34 + 0.2 * Math.sin(t * 2 + k) * Math.min(1, t), 3.83 + up, s[2] - 0.13 + dz], 1, 0, 40 + k, f, t > 0 ? 0.12 : 0.03));
  });
};
/** a flock drifting south across the strip: n balloons spread over a box, moving at v m/s along -z */
const flock = (out: Balloon[], f: number, n: number, f0: number, x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, v: number, seed = 0) => {
  for (let i = 0; i < n; i++) {
    const h1 = hash(i, 11 + seed), h2 = hash(i, 23 + seed), h3 = hash(i, 37 + seed);
    const t = (f - f0) / FPS;
    out.push(B([x0 + (x1 - x0) * h1 + 2 * Math.sin(t * 0.4 + i), y0 + (y1 - y0) * h3 + 0.6 * Math.sin(t * 0.7 + i * 2.1), z0 + (z1 - z0) * h2 - v * t * (0.8 + 0.4 * h3)], 1, 0, i + 100 * seed, f));
  }
};
export const balloonsAt = (id: number, f: number): Balloon[] => {
  const out: Balloon[] = [];
  switch (id) {
    case 1: { // one balloon drifts over the line and its bag drops on "garbage"
      const t = (f - 0) / FPS;
      out.push({ ...B([-14 + 3.2 * t, 24 - 0.4 * t, 9 - 1.6 * t], 1, 0, 1, f), burst: f >= 30 });
      break;
    }
    case 2: { // the activists' balloon: held, released on "floated", rising north; later over the North village it bursts
      if (f < 200) {
        const t = Math.max(0, f - 151) / FPS, up = 1.1 * t * t + 1.0 * t;
        out.push(B([AF[0] - 1.15, 5.86 + up, AF[2] + 0.44 + 2.2 * t * t], 2.2, 1, 7, f, t > 0 ? 0.05 : 0.015));
      } else out.push({ ...B([16.5, 15 - 0.5 * (f - 200) / FPS, 119], 2.2, 1, 7, f, 0.05), burst: f >= 212 });
      break;
    }
    case 3: yard(out, f, 338, 1); break;
    case 4: {
      if (f < 400) flock(out, f, 170, 370, -170, 170, -60, 120, 25, 70, 6);
      else flock(out, f, 40, 400, FARM[0] - 40, FARM[0] + 40, FARM[2] - 20, FARM[2] + 50, 18, 45, 3, 1);
      break;
    }
    case 6: {
      if (f < 640) flock(out, f, 90 + Math.min(150, Math.floor((f - 559) * 2.2)), 559, -150, 170, -190, 40, 20, 75, 3, 2);
      else { // one drifts over the lawn; its bag drops on "landed"
        const t = (f - 640) / FPS;
        out.push({ ...B([OFF[0] - 9 + 3 * t, 26, OFF[2] + 24 - 2 * t], 1, 0, 3, f), burst: f >= 646 });
        flock(out, f, 6, 640, OFF[0] - 60, OFF[0] + 60, OFF[2] - 40, OFF[2] + 60, 40, 60, 2, 4);
      }
      break;
    }
    case 9: if (f < 1066) { // golden: the heap, a few balloons tethered over it
      for (let k = 0; k < 3; k++) out.push(B([HEAP[0] - 3.5 + 3.5 * k, 8.5 + 1.2 * hash(k, 5) + 0.15 * Math.sin(f * 0.05 + k), HEAP[2] + 3 + 1.5 * hash(k, 6)], 1, 0, 60 + k, f, 0.08));
    } break;
    case 10: { // one balloon in open sky, shoved about by gusts ("wherever the wind goes")
      const t = (f - 1140) / FPS;
      const gx = 6 * smooth((f - 1170) / 25) - 12 * smooth((f - 1210) / 22) + 9 * smooth((f - 1228) / 16);
      out.push(B([30 + gx + 0.8 * t, 60 + 0.4 * Math.sin(t * 1.3), 0], 1, 0, 9, f, 0.12 + 0.25 * Math.abs(Math.sin(f * 0.11))));
      break;
    }
    case 12: yard(out, f, 1438, 1); break;
    case 13: case 15: break;
    case 16: { // one last balloon drifting away high over the line
      const t = (f - 1935) / FPS;
      out.push(B([-18 + 0.8 * t, 12 + 0.2 * t, -9 - 0.2 * t], 1, 0, 11, f, 0.08));
      break;
    }
  }
  return out;
};
/** trash bag lying on the ground (splatted bags) by shot: positions + yaw */
export const bagsAt = (id: number, f: number): { p: V3; s: number; yaw: number; c: number }[] => {
  if (id === 1 && f >= 46) return [{ p: [0.15, 0.16, 0.05], s: 1, yaw: 0.4, c: 1 }];
  if (id === 6 && f >= 659) return [{ p: [OFF[0] - 0.6, 0, OFF[2] + 27], s: 1, yaw: 0.8, c: 2 }];
  if (id === 16 || id === 9 || id === 14) return [];
  return [];
};
/** the activists' bundle bursts over the North village at BURST2 */
export const BURST2 = 212;

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const balloon0 = (id: number, f: number) => balloonsAt(id, f)[0].p;

// 1: side-on MS of the two soldiers at the line (bag splats between them) -> over the North soldier's shoulder: the speakers
const S1a = (f: number) => dolly([5.4, 1.4, 0.0], [0, 1.25, 0], pushK(f, 0, 0.0025, 0.006, 30), { fov: 42 });
const S1b = (f: number) => dolly([1.0, 1.5, 4.4], [-1.2, 3.6, -14], pushK(f, 56, 0.002, 0.007, 30), { fov: 50, roll: 0.035 });
// 2: the activists' field: MS, then tilt up after the balloon -> the North village street, papers raining
const S2a = (f: number) => dolly([AF[0] + 4.9, 1.45, AF[2] - 6.2], [AF[0] - 0.1, 2.1, AF[2] + 0.9], pushK(f, 89, 0.0022), { fov: 44 });
const S2b = (f: number) => ({ pos: [AF[0] + 4.4, 1.3, AF[2] - 5.8] as V3, look: add(balloon0(2, Math.min(f, 199)), [0, -2, 0]), fov: 46, roll: -0.03 });
const S2c = (f: number) => dolly([STREET[0] + 3.4, 1.3, STREET[2] - 8.5], [STREET[0] - 1.0, 9.5, STREET[2] + 4], pushK(f, 200, 0.0016), { fov: 58 });
const S2d = (f: number) => dolly([STREET[0] + 1.6, 1.55, STREET[2] - 3.4], [STREET[0] - 0.1, 1.45, STREET[2] + 0.1], pushK(f, 270, 0.0026), { fov: 40, roll: 0.03 });
// 3 / 12: the launch yard (soldiers with balloons) -> tilt up after them
const YARD = (f: number, f0: number) => dolly([LY[0] + 3.6, 1.6, LY[2] - 12.5], [LY[0] - 0.6, 2.6, LY[2] + 1], pushK(f, f0, 0.0022), { fov: 50 });
const YARDUP = (id: number) => (f: number) => ({ pos: [LY[0] + 3.0, 1.3, LY[2] - 10.6] as V3, look: add(balloonsAt(id, f)[1].p, [0, 0.5, 0]), fov: 52, roll: 0.03 });
// 4: high over the south fence looking north at the flock -> the farmer looking up into the trash rain
const S4a = (f: number) => dolly([12, 34, -70], [0, 40, 60], pushK(f, 370, 0.0016), { fov: 56 });
const S4b = (f: number) => dolly([FARM[0] + 1.5, 1.35, FARM[2] + 3.3], [FARM[0] + 0.1, 1.55, FARM[2] - 0.2], pushK(f, 400, 0.002, 0.006, 30), { fov: 50, roll: -0.03 });
// 5: the gift-wrapped bag on the ground
const S5a = (f: number) => dolly([FARM[0] + 2.4, 0.85, FARM[2] + 3.0], [FARM[0] + 0.9, 0.75, FARM[2] - 0.2], pushK(f, 480, 0.0025, 0.007, 30), { fov: 42 });
// 6: wide over the South village, the sky thick with balloons -> the presidential lawn
const S6a = (f: number) => dolly([40, 8, -215], [0, 32, -90], pushK(f, 559, 0.0016), { fov: 56, roll: 0.02 });
const S6b = (f: number) => dolly([OFF[0] + 5.5, 1.5, OFF[2] + 41], [OFF[0] - 0.5, 4.0, OFF[2] + 14], pushK(f, 640, 0.0022), { fov: 48 });
// 7: the soldier at the cabinet, hand on the lever (speakers behind)
const S7a = (f: number) => dolly([CB[0] + 3.4, 1.6, CB[2] + 6.0], [CB[0] - 0.6, 1.7, CB[2] + 0.2], pushK(f, 691, 0.0025, 0.006, 30), { fov: 44 });
// 8: lever CU -> low hero on the wall -> high behind the wall over the strip -> the North soldier in his street
const S8a = (f: number) => dolly([LEVER[0] + 1.25, 1.55, LEVER[2] + 1.6], [LEVER[0] - 0.05, 1.45, LEVER[2] + 0.05], pushK(f, 781, 0.003), { fov: 40 });
const S8b = (f: number) => dolly([3.2, 0.7, -3.0], [-0.2, 4.6, -16], pushK(f, 812, 0.002, 0.007, 30), { fov: 58, roll: -0.04 });
const S8c = (f: number) => dolly([-5, 15, -38], [0, 5, 60], pushK(f, 858, 0.0018), { fov: 50 });
const S8d = (f: number) => dolly([STREET[0] + 2.3, 1.55, STREET[2] - 4.6], [STREET[0] - 0.1, 1.5, STREET[2] + 0.1], pushK(f, 928, 0.0025, 0.007, 30), { fov: 42, roll: 0.035 });
// 9 (golden): the North's heap with its proud soldier -> the South's wall with its smug soldier
const S9a = (f: number) => dolly([HEAP[0] + 6.5, 1.35, HEAP[2] - 11], [HEAP[0] - 0.5, 3.2, HEAP[2]], pushK(f, 989, 0.0018), { fov: 50 });
const S9b = (f: number) => dolly([9.5, 1.3, -4.0], [0.5, 3.8, -15.5], pushK(f, 1062, 0.0018), { fov: 52, roll: -0.03 });
// 10: following the lone balloon
const S10a = (f: number) => { const b = balloon0(10, f); return { pos: [b[0] - 4, b[1] - 6, b[2] - 22] as V3, look: add(b, [0, -0.8, 0]), fov: 44 * pushK(f, 1136, 0.0012) }; };
// 11: the kid with the dandelion (strip meadow), CU -> follow the seeds
export const KIDP: V3 = [70, 0, -52];
const S11a = (f: number) => dolly([KIDP[0] + 1.3, 1.0, KIDP[2] + 2.2], [KIDP[0] - 0.05, 0.9, KIDP[2] + 0.05], pushK(f, 1244, 0.0025, 0.006, 30), { fov: 40 });
const S11b = (f: number) => dolly([KIDP[0] + 2.4, 1.15, KIDP[2] + 3.0], [KIDP[0] - 1.2, 1.6, KIDP[2] - 0.6], pushK(f, 1315, 0.0015), { fov: 48, roll: 0.03 });
// 13: the North's tower, horns blaring
const S13a = (f: number) => dolly([LS[0] + 8.5, 8.8, LS[2] - 10], [LS[0] - 0.2, 11.8, LS[2] - 1], pushK(f, 1457, 0.0018, 0.005, 30), { fov: 44 });
const S13b = (f: number) => dolly([LS[0] + 6.4, 10.3, LS[2] - 8], [LS[0] - 0.4, 12.3, LS[2] - 1.2], pushK(f, 1560, 0.0022), { fov: 40, roll: -0.035 });
// 14: the farmer at his house, ears covered -> wider: the window fitter
const S14a = (f: number) => dolly([HOME[0] + 2.2, 1.55, HOME[2] + 9.2], [HOME[0] + 0.7, 1.7, HOME[2] + 4.6], pushK(f, 1625, 0.0026, 0.006, 30), { fov: 44 });
const S14b = (f: number) => dolly([HOME[0] + 2.6, 1.7, HOME[2] + 11.6], [HOME[0] - 0.3, 1.9, HOME[2] + 4.6], pushK(f, 1709, 0.002), { fov: 48, roll: 0.03 });
// 15: the lever thrown down (wide with the wall) -> the North's tower falls quiet
const S15a = (f: number) => dolly([CB[0] + 5.6, 2.1, CB[2] + 9.6], [CB[0] - 3.6, 2.6, CB[2] - 0.6], pushK(f, 1776, 0.002, 0.006, 30), { fov: 50 });
const S15b = (f: number) => dolly([LS[0] + 7.5, 1.6, LS[2] - 13.5], [LS[0] + 1.6, 4.6, LS[2] - 3.5], pushK(f, 1865, 0.0022), { fov: 58, roll: -0.03 });
const S15c = (f: number) => dolly([LEVER[0] + 1.35, 1.6, LEVER[2] + 1.75], [LEVER[0] - 0.05, 1.4, LEVER[2] + 0.05], pushK(f, 1834, 0.003), { fov: 42, roll: 0.03 });
// 16 (golden): wide across the line -> the two soldiers
const S16a = (f: number) => dolly([11, 2.1, 3.2], [-1, 2.6, -1.8], pushK(f, 1930, 0.0016), { fov: 48 });
const S16b = (f: number) => dolly([5.0, 1.35, 0.0], [0, 1.3, 0], pushK(f, 2040, 0.0028), { fov: 42, roll: 0.03 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }, { f: 56, cut: true, s: S1b }],
  2: [{ f: 85, s: S2a }, { f: 156, dur: 30, s: S2b }, { f: 200, cut: true, s: S2c }, { f: 270, cut: true, s: S2d }],
  3: [{ f: 310, s: (f) => YARD(f, 310) }, { f: 344, dur: 26, s: YARDUP(3) }],
  4: [{ f: 366, s: S4a }, { f: 400, cut: true, s: S4b }],
  5: [{ f: 476, s: S5a }],
  6: [{ f: 555, s: S6a }, { f: 640, cut: true, s: S6b }],
  7: [{ f: 687, s: S7a }],
  8: [{ f: 777, s: S8a }, { f: 812, cut: true, s: S8b }, { f: 858, cut: true, s: S8c }, { f: 928, cut: true, s: S8d }],
  9: [{ f: 985, s: S9a }, { f: 1062, cut: true, s: S9b }],
  10: [{ f: 1132, s: S10a }],
  11: [{ f: 1244, s: S11a }, { f: 1312, dur: 34, s: S11b }],
  12: [{ f: 1366, s: (f) => YARD(f, 1366) }, { f: 1440, dur: 22, s: YARDUP(12) }],
  13: [{ f: 1457, s: S13a }, { f: 1560, cut: true, s: S13b }],
  14: [{ f: 1625, s: S14a }, { f: 1709, cut: true, s: S14b }],
  15: [{ f: 1776, s: S15a }, { f: 1834, cut: true, s: S15c }, { f: 1865, cut: true, s: S15b }],
  16: [{ f: 1925, s: S16a }, { f: 2040, cut: true, s: S16b }],
};

// impact kicks: [time s, gain]
const KICKS: [number, number][] = [
  [47 / FPS, 1.0], [57 / FPS, 0.8], [466 / FPS, 1.0], [524 / FPS, 0.5], [659 / FPS, 0.9], [SWITCH_ON / FPS, 0.9], [841 / FPS, 1.3],
  [969 / FPS, 1.0], [1066 / FPS, 0.6], [SWITCH_OFF / FPS, 0.8],
];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
/** the camera segment (between hard cuts) that frame f of shot id belongs to: [first frame, end frame) */
export const segOf = (id: number, f: number): [number, number] => {
  const sh = SHOTS[id - 1], cuts = CAMS[id].filter((k) => k.cut).map((k) => k.f);
  let a = sh.a, b = sh.b;
  for (const c of cuts) { if (c <= f) a = c; else { b = Math.min(b, c); break; } }
  return [a, b];
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(f / FPS);
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 13, focus: () => [0, 1.6, 0] },                          // soldiers at the line
  { f: 56, cInf: 0 },                                                      // the speaker wall
  { f: 89, cInf: 10, focus: () => [AF[0] + 0.5, 1.6, AF[2] + 0.4] },      // activists
  { f: 156, cInf: 0 },                                                     // the balloon up, the village
  { f: 270, cInf: 12, focus: () => [STREET[0], 1.55, STREET[2]] },        // the North soldier + USB stick
  { f: 314, cInf: 6, focus: () => [LY[0], 1.6, LY[2]] },                  // launch yard
  { f: 344, cInf: 0 },
  { f: 400, cInf: 9, focus: () => [FARM[0], 1.7, FARM[2]] },              // farmer + trash
  { f: 480, cInf: 12, focus: () => [FARM[0] + 0.9, 0.6, FARM[2] - 0.2] }, // the gift bag
  { f: 559, cInf: 0 },                                                     // the flock, the lawn
  { f: 691, cInf: 11, focus: () => [CB[0] - 0.4, 1.6, CB[2] + 0.6] },     // soldier at the lever
  { f: 781, cInf: 14, focus: () => [LEVER[0], 1.45, LEVER[2]] },          // lever CU
  { f: 812, cInf: 0 },                                                     // the wall, the strip
  { f: 928, cInf: 12, focus: () => [STREET[0], 1.55, STREET[2]] },        // North soldier
  { f: 993, cInf: 5, focus: () => [HEAP[0] + 2.5, 1.6, HEAP[2] - 3.5] },  // golden heap
  { f: 1066, cInf: 5, focus: () => [3.0, 1.6, -9.5] },                    // golden wall + soldier
  { f: 1140, cInf: 0 },                                                    // sky
  { f: 1244, cInf: 14, focus: () => [KIDP[0], 1.0, KIDP[2]] },            // kid CU
  { f: 1312, dur: 30, cInf: 8 },
  { f: 1366, cInf: 6, focus: () => [LY[0], 1.6, LY[2]] },                 // yard
  { f: 1440, cInf: 0 },
  { f: 1457, cInf: 0 },                                                    // tower
  { f: 1625, cInf: 11, focus: () => [HOME[0] + 0.8, 1.6, HOME[2] + 5.4] }, // farmer
  { f: 1709, cInf: 8, focus: () => [HOME[0] - 0.2, 1.6, HOME[2] + 5.2] },
  { f: 1776, cInf: 7, focus: () => [CB[0] - 0.4, 1.6, CB[2] + 0.6] },
  { f: 1834, cInf: 14, focus: () => [LEVER[0], 1.45, LEVER[2]] },
  { f: 1865, cInf: 6, focus: () => [LS[0] + 2, 1.6, LS[2] - 4] },
  { f: 1935, cInf: 0 },                                                    // golden wide
  { f: 2040, cInf: 13, focus: () => [0, 1.6, 0] },                        // the two soldiers
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus ?? p.focus };
};
