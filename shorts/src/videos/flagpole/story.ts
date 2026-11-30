// "The Flagpole War": timeline of the short, timed to the voice words (flagpole/voice/words.json, frames at 30 fps).
// World (metres, y up, ground y = 0): the Military Demarcation Line runs along x at z = 0; the DMZ fences at z = +-230.
// South village (Daeseong-dong) around z = -120 with its 98 m pole SP; North village (Kijong-dong) around z = +125 with
// its 160 m lattice pole NP. Camera grammar as in the bridge short: smootherstep glides of 18-40 f, cuts on big jumps,
// every hold creeps in, impact kicks flip sign every frame and decay over 7 f.
export const FPS = 30;
export const TOTAL = 2058;
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;

// ---------------- places ----------------
export const SP: V3 = [30, 0, -76];    // South pole base (north edge of the South village)
export const NP: V3 = [-8, 0, 78];     // North pole base (in front of the North village)
export const SH = 98, NH = 160;        // pole heights (m)
export const OP: V3 = [-12, 0, -80];   // observation post (telescope)
export const LS: V3 = [-20, 0, 84];    // loudspeaker tower
export const SHOP: V3 = [-34, 0, -149.45]; // shop front (faces +x), doorway centre
export const PAINT: V3 = [26, 0, 128]; // painted window: blank side wall of a block, faces +x
export const SCOPE_EYE: V3 = [OP[0], 1.46, OP[2]];

// ---------------- story state ----------------
/** pole heights by frame: the South's goes up on "flagpole" -> "tall", the North's on "answered" -> "tall" */
export const SOUTH_UP = [706, 756], NORTH_UP = [784, 844];
const grow = (f: number, [a, b]: number[]) => easeOut((f - a) / (b - a));
export const poleH = (id: number, f: number) => {
  if (id === 1) return { s: SH, n: NH };
  if (id >= 2 && id <= 5) return { s: 0, n: 0 };
  if (id === 6) return { s: SH * grow(f, SOUTH_UP), n: 0 };
  if (id === 7) return { s: SH, n: NH * grow(f, NORTH_UP) };
  return { s: SH, n: NH };
};
/** flag unfurl 0..1 */
export const flagK = (id: number, f: number) => ({
  s: id === 6 ? smooth((f - 752) / 14) : id >= 2 && id <= 5 ? 0 : 1,
  n: id === 7 ? smooth((f - 840) / 14) : id >= 2 && id <= 5 ? 0 : 1,
});
/** village lights: on from "electric lights" in shot 5 */
export const LIGHTS_ON = 552;
/** the timer: windows of the target block blink on and off in a fixed pattern from "lights switched" */
export const TIMER0 = 1124;
export const timerOn = (f: number, i: number) => {
  if (f < TIMER0) return i % 3 !== 1;
  const step = Math.floor((f - TIMER0) / 9);
  return ((step + i * 3) % 4) < 2;
};
/** distant taller poles (shot 18) rise one by one on "four countries have taller ones" */
export const FAR_UP = [1945, 1958, 1968, 1979];
export const FAR_POLES: { x: number; z: number; h: number; flag: number }[] = [
  { x: -230, z: 560, h: 560, flag: 0 }, { x: -70, z: 620, h: 640, flag: 1 }, { x: 110, z: 590, h: 600, flag: 2 }, { x: 270, z: 540, h: 700, flag: 3 },
];
export const farK = (id: number, f: number, i: number) => (id === 18 ? easeOut((f - FAR_UP[i]) / 16) : 0);

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; scope?: boolean; sunAz?: number; sunEl?: number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 112, light: "day" },          // hook: the two soldiers at the line, then the two poles
  { id: 2, a: 112, b: 291, light: "day", sunAz: 110 }, // aerial: the DMZ strip
  { id: 3, a: 291, b: 392, light: "day", sunAz: 120 }, // the two villages, two km apart
  { id: 4, a: 392, b: 480, light: "day" },        // South farmers in the paddy
  { id: 5, a: 480, b: 663, light: "day", sunAz: 120 }, // North village: blue roofs, lights, loudspeakers, farmer's ears
  { id: 6, a: 663, b: 771, light: "day" },        // the South's pole goes up
  { id: 7, a: 771, b: 951, light: "day", sunAz: 110 }, // the North's goes higher; the 270 kg flag
  { id: 8, a: 951, b: 1017, light: "day" },       // the telescope
  { id: 9, a: 1017, b: 1192, light: "day", scope: true, sunAz: 140 }, // telescope view: no glass, no rooms, timer lights
  { id: 10, a: 1192, b: 1230, light: "day" },     // nobody lived there
  { id: 11, a: 1230, b: 1403, light: "golden" },  // luckily / unluckily
  { id: 12, a: 1403, b: 1480, light: "day", sunAz: 130 }, // how do you fool a country? distance.
  { id: 13, a: 1480, b: 1615, light: "day", sunAz: 150 }, // the cardboard cut-out
  { id: 14, a: 1615, b: 1662, light: "day", scope: true, sunAz: 140 }, // from two km away
  { id: 15, a: 1662, b: 1725, light: "day", sunAz: 130 }, // the painted window
  { id: 16, a: 1725, b: 1815, light: "day" },     // the South didn't need to
  { id: 17, a: 1815, b: 1925, light: "day" },     // tallest... until 2010
  { id: 18, a: 1925, b: TOTAL, light: "day", sunAz: 120 }, // four taller ones; none in Korea
];
export const XFADE: Record<number, number> = { 11: 8, 12: 8, 16: 6 };
export const FLASH_AT = 112;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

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
const rolled = (s: (f: number) => Shot, roll: number) => (f: number): Shot => ({ ...s(f), roll });
/** slow scope drift (hand on the telescope): tiny smooth wander of the look point */
const drift = (f: number, a: number) => [a * Math.sin(f * 0.031), a * 0.6 * Math.sin(f * 0.023 + 1.3), 0] as V3;
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

// shot 1: the line. side-on MS of the two soldiers glaring, then the two poles across the strip
const S1a = (f: number) => dolly([5.6, 1.45, 0.05], [0, 1.5, 0], pushK(f, 0, 0.0025), { fov: 40 });
const S1b = (f: number) => dolly([4.2, 1.45, 0.0], [0, 1.55, 0], pushK(f, 40, 0.002, 0.006, 30), { fov: 40, roll: 0.035 });
const S1c = (f: number) => zoom([380, 3, 1], [0, 84, 1], 50, pushK(f, 74, 0.0018, 0.005, 30));
// shot 2: aerial along the strip (it runs away from the lens along -x); higher and wider on "a strip of no man's land"
const S2a = (f: number) => dolly([560, 260, 30], [-260, 0, 0], pushK(f, 108, 0.0012), { fov: 46 });
const S2b = (f: number) => dolly([640, 420, -10], [-200, 0, 0], pushK(f, 210, 0.0012), { fov: 48, roll: -0.03 });
// shot 3: from south of the South village, high, looking north: the South village near, the North village far
const S3a = (f: number) => dolly([40, 120, -330], [0, 0, 10], pushK(f, 291, 0.0015), { fov: 44 });
const S3b = (f: number) => dolly([20, 210, -390], [0, 0, 40], pushK(f, 352, 0.0012), { fov: 46, roll: 0.03 });
// shot 4: the farmers in the paddy (looking west: the South village behind them)
const S4a = (f: number) => dolly([67.8, 1.6, -111.0], [59.2, 1.25, -110.7], pushK(f, 392, 0.0025), { fov: 42 });
const S4b = (f: number) => dolly([64.6, 1.5, -110.9], [60.2, 1.4, -110.6], pushK(f, 434, 0.002), { fov: 38, roll: -0.035 });
// shot 5: the North village from the strip -> lights on (punch) -> the loudspeakers -> a farmer's ears
const S5a = (f: number) => dolly([14, 24, 4], [0, 11, 110], pushK(f, 480, 0.0018, 0.005, 32), { fov: 44 });
const S5b = (f: number) => dolly([LS[0] - 9, 9.6, LS[2] - 8], [LS[0] - 0.3, 12.1, LS[2] - 1], pushK(f, 578, 0.0025), { fov: 40, roll: 0.035 });
const S5c = (f: number) => dolly([4.6, 1.7, -95.6], [4, 1.62, -100], pushK(f, 636, 0.0028), { fov: 38, roll: -0.03 });
// shot 6: farmers in front of the pole base, the pole shoots up behind them -> low tilt up the pole as it tops out
const S6a = (f: number) => dolly([31.5, 1.25, -95.5], [30.5, 3.6, -82], pushK(f, 663, 0.0025), { fov: 50 });
const S6b = (f: number) => {
  const h = poleH(6, f).s;
  return { pos: [58, 1.4, -104] as V3, look: [SP[0], Math.max(10, 0.78 * h), SP[2]] as V3, fov: 58, roll: 0.03 };
};
// shot 7: side wide across the strip (South pole right, North pole left) -> the haulers -> tilt up to the heavy flag
const S7a = (f: number) => zoom([380, 3, 1], [0, 84, 1], 50, pushK(f, 771, 0.0012, 0.004, 30));
const S7b = (f: number) => dolly([NP[0] + 12.2, 1.4, NP[2] - 1.0], [NP[0] + 5.0, 3.4, NP[2] - 7.0], pushK(f, 858, 0.0025), { fov: 50, roll: -0.03 });
const S7c = (f: number) => zoom([NP[0] + 70, 2, NP[2] - 70], [NP[0] + 12, 135, NP[2]], 46, pushK(f, 915, 0.0015, 0.006, 30), { roll: 0.035 });
// shot 8: the telescope post, side-on, then in toward the eyepiece
const S8a = (f: number) => dolly([-7.6, 1.55, -80.4], [-12, 1.35, -80.2], pushK(f, 951, 0.0028), { fov: 38 });
const S8b = (f: number) => dolly([-9.9, 1.5, -80.2], [-12, 1.45, -80.1], pushK(f, 990, 0.003), { fov: 36, roll: 0.03 });
// shot 9: telescope POV (narrow lens + round mask): front block windows -> through the holes -> the timer lights
const S9a = (f: number) => ({ pos: SCOPE_EYE, look: add([0, 7.5, 93], drift(f, 0.5)), fov: 6.2 });
const S9b = (f: number) => ({ pos: SCOPE_EYE, look: add([1.6, 8.15, 93], drift(f, 0.15)), fov: 2.4 });
const S9c = (f: number) => ({ pos: SCOPE_EYE, look: add([38, 7, 97], drift(f, 0.4)), fov: 6.0 });
// shot 10: the empty street (looking along -x between the first and second rows)
const S10a = (f: number) => dolly([18.5, 1.6, 95], [18.5, 6, 150], pushK(f, 1188, 0.003), { fov: 56, roll: 0.02 });
// shot 11 (golden): low at the North pole, then high over the empty town
const S11a = (f: number) => zoom([NP[0] + 75, 2, NP[2] - 70], [NP[0] + 8, 92, NP[2]], 54, pushK(f, 1226, 0.0016));
const S11b = (f: number) => dolly([46, 92, 18], [-4, 14, 122], pushK(f, 1325, 0.0016), { fov: 50, roll: -0.03 });
// shot 12: a hollow block close -> cut to the far view on "Distance."
const S12a = (f: number) => dolly([-34, 3.6, 84.5], [-40, 6.5, 95], pushK(f, 1399, 0.0025), { fov: 44 });
const S12b = (f: number) => ({ pos: [OP[0] + 0.6, 2.4, OP[2] - 1] as V3, look: [-4, 10, 112] as V3, fov: 24 * pushK(f, 1456, 0.0015) });
// shot 13: the shop and its cut-out; the kid walks up, the lens swings round to the side (it is flat)
const S13a = (f: number) => dolly([-23.5, 1.35, -146.4], [-33.2, 1.15, -149.6], pushK(f, 1480, 0.0022), { fov: 42 });
const S13b = (f: number) => dolly([-31.6, 1.3, -143.2], [-34.0, 1.05, -149.4], pushK(f, 1577, 0.002), { fov: 46, roll: 0.03 });
// shot 14: telescope POV on a painted facade (looks real)
const S14a = (f: number) => ({ pos: SCOPE_EYE, look: add([19, 8, 123], drift(f, 0.35)), fov: 6.6 });
// shot 15: the painter on his ladder, painting the window on
const S15a = (f: number) => dolly([32.6, 4.4, 124.6], [26.4, 4.6, 128.6], pushK(f, 1662, 0.0025), { fov: 42 });
// shot 16: the South farmers sitting under their pole
const S16a = (f: number) => dolly([38.6, 1.25, -86.6], [36.6, 3.4, -78], pushK(f, 1722, 0.002), { fov: 52 });
const S16b = (f: number) => dolly([38.4, 1.2, -84.2], [37.8, 1.9, -79.6], pushK(f, 1790, 0.0025), { fov: 46, roll: 0.035 });
// shot 17: the proud North soldier under his pole -> "until 2010" (kick)
const S17a = (f: number) => dolly([NP[0] + 5.2, 0.8, NP[2] - 12.4], [NP[0] + 1.7, 3.2, NP[2] - 4.5], pushK(f, 1815, 0.002), { fov: 56 });
const S17b = (f: number) => dolly([NP[0] + 2.9, 1.45, NP[2] - 9.4], [NP[0] + 2, 1.75, NP[2] - 6], pushK(f, 1895, 0.0025), { fov: 40, roll: -0.04 });
// shot 18: wide over both villages toward the horizon (the four taller poles rise) -> the soldier's face
const S18a = (f: number) => dolly([40, 30, -150], [10, 190, 400], pushK(f, 1921, 0.0012), { fov: 56 });
const S18b = (f: number) => dolly([NP[0] + 2.7, 1.5, NP[2] - 9.1], [NP[0] + 2, 1.7, NP[2] - 6], pushK(f, 1995, 0.0022), { fov: 38 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }, { f: 40, dur: 28, s: S1b }, { f: 74, cut: true, s: S1c }],
  2: [{ f: 108, s: S2a }, { f: 200, dur: 34, s: S2b }],
  3: [{ f: 291, s: S3a }, { f: 340, dur: 36, s: S3b }],
  4: [{ f: 392, s: S4a }, { f: 428, dur: 26, s: S4b }],
  5: [{ f: 480, s: S5a }, { f: 578, cut: true, s: S5b }, { f: 636, cut: true, s: S5c }],
  6: [{ f: 663, s: S6a }, { f: 726, cut: true, s: S6b }],
  7: [{ f: 771, s: S7a }, { f: 858, cut: true, s: S7b }, { f: 915, cut: true, s: S7c }],
  8: [{ f: 951, s: S8a }, { f: 985, dur: 26, s: S8b }],
  9: [{ f: 1017, s: S9a }, { f: 1060, dur: 22, s: S9b }, { f: 1110, dur: 22, s: S9c }],
  10: [{ f: 1188, s: S10a }],
  11: [{ f: 1226, s: S11a }, { f: 1325, cut: true, s: S11b }],
  12: [{ f: 1399, s: S12a }, { f: 1456, cut: true, s: S12b }],
  13: [{ f: 1480, s: S13a }, { f: 1560, dur: 40, s: S13b }],
  14: [{ f: 1615, s: S14a }],
  15: [{ f: 1662, s: S15a }],
  16: [{ f: 1722, s: S16a }, { f: 1782, dur: 22, s: S16b }],
  17: [{ f: 1815, s: S17a }, { f: 1895, cut: true, s: S17b }],
  18: [{ f: 1921, s: S18a }, { f: 1997, cut: true, s: S18b }],
};

// impact kicks: [time s, gain]
const KICKS: [number, number][] = [
  [606 / FPS, 0.6], [623 / FPS, 0.5], [756 / FPS, 1.0], [844 / FPS, 1.3], [927 / FPS, 1.0], [1902 / FPS, 1.0],
  ...FAR_UP.map((f) => [(f + 14) / FPS, 0.35] as [number, number]),
];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = SHOTS[id - 1].scope ? 0 : kickAt(f / FPS);
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 13, focus: () => [0, 1.6, 0] },        // soldiers at the line
  { f: 74, cInf: 0 },                                    // the poles, aerials, villages
  { f: 392, cInf: 10, focus: () => [61, 1.5, -110.8] }, // farmers
  { f: 480, cInf: 0 },                                   // North village wide, loudspeakers
  { f: 636, cInf: 13, focus: () => [4, 1.65, -100] },   // farmer's ears
  { f: 663, cInf: 8, focus: () => [30.5, 1.7, -86.5] },  // farmers + pole base
  { f: 726, cInf: 0 },                                   // up the pole, side wide
  { f: 858, cInf: 9, focus: () => [NP[0] + 5.6, 1.6, NP[2] - 7.2] },  // haulers
  { f: 915, cInf: 0 },                                   // the heavy flag
  { f: 951, cInf: 12, focus: () => [-12, 1.45, -80.2] }, // telescope soldier
  { f: 1017, cInf: 0 },                                  // scope view
  { f: 1192, cInf: 6 },                                  // empty street, focus = look
  { f: 1230, cInf: 0 },                                  // golden
  { f: 1403, cInf: 7 },                                  // hollow block close
  { f: 1456, cInf: 0 },                                  // far view
  { f: 1480, cInf: 10, focus: () => [-33.4, 1.2, -149.5] }, // cut-out + kid
  { f: 1615, cInf: 0 },                                  // scope
  { f: 1662, cInf: 10, focus: () => [26.8, 4.5, 129.4] }, // painter
  { f: 1725, cInf: 9, focus: () => [38, 1.1, -79.8] },  // sitting farmers
  { f: 1815, cInf: 8, focus: () => [NP[0] + 2, 1.7, NP[2] - 6] },  // proud soldier
  { f: 1925, cInf: 0 },                                  // wide horizon
  { f: 1997, cInf: 13, focus: () => [NP[0] + 2, 1.75, NP[2] - 6] }, // the soldier's face
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
