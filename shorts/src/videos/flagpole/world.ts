// The whole place as one three.js scene: sky, the DMZ strip, both villages, the two flagpoles and their flags (rising,
// unfurling, waving), the window lights, the telescope view targets, the shop cut-out, the painted window, the four
// far poles and the cast. update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { getInputProps } from "remotion";
import { V, lam, Ray, Kit, Batch, boxGeo } from "./build";
import { ctex, cloudHD } from "./paint";
import { Pen, bodyFront, SALESMAN } from "./toon";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, SU } from "./cast";
import { FPS, SHOTS, camAt, V3, ShotDef, SP, NP, SH, NH, SHOP, poleH, flagK, LIGHTS_ON, timerOn, FAR_POLES, farK } from "./story";
import { buildDMZ, PANES, cyl } from "./kbuild";
import { taegukgi, dprkFlag, farFlag, paintedWindow, WIN_W, WIN_H } from "./kpaint";

export const loadKit = () => Promise.resolve({} as Kit);

const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});
/** per-shot sun override (lighting.md 9.1 notes: front-light the town wide); story.ts ShotDef sunAz/sunEl win if present */
// shot 12: the park is ringed by trees and houses, so a low sun ahead-right puts the whole lawn in their shadow
const SUN_SHOT: Record<number, { az?: number; el?: number }> = {};

/** every lens position of the film looking at its subject: centre, sides and top of frame (houses there are left out) */
const sightLines = (): Ray[] => {
  const out: Ray[] = [];
  for (const s of SHOTS) for (let f = s.a - 8; f < s.b + 8; f += 2) {
    const c = camAt(s.id, Math.max(0, f)), o = V(...c.pos), look = V(...c.look);
    const fw = look.clone().sub(o), len = fw.length();
    fw.normalize();
    const rt = fw.clone().cross(V(0, 1, 0)).normalize(), up = rt.clone().cross(fw);
    const ty = Math.tan((c.fov * Math.PI) / 360), tx = ty * (9 / 16);
    for (const [sx, sy] of [[0, 0], [-0.6, 0], [0.6, 0], [0, 0.6], [0, -0.4]])
      out.push({ o, d: fw.clone().addScaledVector(rt, sx * tx).addScaledVector(up, sy * ty), len, core: sx === 0 && sy === 0 });
  }
  return out;
};


/** square lattice mast: 4 tapering legs, X braces and rings every `seg` metres, base at y = 0 */
const latticeGeo = (H: number, w0: number, w1: number, seg: number) => {
  const b = new Batch(), m = lam("lattice", () => ({ color: "#a3a8ae" }));
  const g = new THREE.Group();
  const hw = (y: number) => (w0 + (w1 - w0) * (y / H)) / 2;
  const P = (sx: number, sz: number, y: number) => V(sx * hw(y), y, sz * hw(y));
  const corners: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const [sx, sz] of corners) b.add(cyl(P(sx, sz, 0), P(sx, sz, H), 0.16 * (w0 / 6), 0.1 * (w0 / 6), 6), m);
  for (let y = 0; y < H - 0.1; y += seg) {
    const y1 = Math.min(H, y + seg);
    for (let k = 0; k < 4; k++) {
      const [ax, az] = corners[k], [bx, bz] = corners[(k + 1) % 4];
      b.add(cyl(P(ax, az, y), P(bx, bz, y1), 0.06 * (w0 / 6), 0.06 * (w0 / 6), 4), m);
      b.add(cyl(P(bx, bz, y), P(ax, az, y1), 0.06 * (w0 / 6), 0.06 * (w0 / 6), 4), m);
      b.add(cyl(P(ax, az, y1), P(bx, bz, y1), 0.07 * (w0 / 6), 0.07 * (w0 / 6), 4), m);
    }
  }
  b.add(boxGeo(V(-hw(H) - 0.4, H, -hw(H) - 0.4), V(hw(H) + 0.4, H + 0.6, hw(H) + 0.4)), m);
  b.add(cyl(V(0, H + 0.6, 0), V(0, H + 9, 0), 0.18, 0.12, 8), m);
  b.add(new THREE.SphereGeometry(0.7, 14, 10).translate(0, H + 9.4, 0), lam("finial", () => ({ color: "#e3b84a" })));
  b.build(g);
  return g;
};
/** a cloth flag: positions rebuilt every frame (waving, unfurl, droop) */
class Flag {
  mesh: THREE.Mesh; private pos: THREE.BufferAttribute; private nx = 24; private ny = 8;
  constructor(root: THREE.Object3D, tex: THREE.Texture) {
    const g = new THREE.PlaneGeometry(1, 1, this.nx, this.ny);
    this.pos = g.attributes.position as THREE.BufferAttribute;
    this.mesh = new THREE.Mesh(g, lam("flag" + tex.uuid, () => ({ map: tex, side: THREE.DoubleSide })));
    this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
    root.add(this.mesh);
  }
  /** top = hoist top corner, d = horizontal unit direction the flag flies, L x Hh size, k unfurl, amp wave, sag droop */
  pose(top: THREE.Vector3, d: THREE.Vector3, L: number, Hh: number, k: number, t: number, amp: number, sag: number, seed: number) {
    const n = V(-d.z, 0, d.x), nx = this.nx, ny = this.ny;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const u = i / nx, v = j / ny, idx = j * (nx + 1) + i;
      const w = amp * u * Math.sin(t * 3.2 - u * 7 + seed) * L + 0.25 * amp * u * Math.sin(t * 5.1 - u * 11 + v * 2 + seed) * L;
      const len = u * L * Math.max(0.02, k) * (1 - 0.06 * u * Math.abs(Math.sin(t * 3.2 - u * 7 + seed)));
      const drop = sag * u * u * Hh + (1 - k) * u * Hh * 0.6;
      this.pos.setXYZ(idx, top.x + d.x * len + n.x * w, top.y - v * Hh * (0.6 + 0.4 * k) - drop, top.z + d.z * len + n.z * w);
    }
    this.pos.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
    this.mesh.visible = k > 0.001;
  }
}

type Mats = Record<string, THREE.Material>;

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 160, 2600);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private sPole = new THREE.Group(); private sBall: THREE.Mesh; private nPole: THREE.Group;
  private sFlag: Flag; private nFlag: Flag; private farPoles: THREE.Group[] = []; private farFlags: Flag[] = [];
  private panes: THREE.InstancedMesh;
  private cutout = new THREE.Group();
  private pwin: THREE.Mesh; private pwinMaps: THREE.Texture[];
  private rope: THREE.Group;
  private flagDir = new Map<string, THREE.Vector3>();
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(_kit: Kit) {
    const R = this.root, M: Mats = {};
    void M;
    // ---- sky + light ----
    // sky: 5 colour stops by elevation (textures.md 5.2 #5 + depth.md 2/6.5), written as tone-map-inverted linear values
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true,
      transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
    const sm = (getInputProps() as { post?: { shadow?: number } }).post?.shadow ?? 4096;
    this.sun.shadow.mapSize.set(sm, sm);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.35);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 1500 + (i % 3) * 150;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 340 + (i % 4) * 80;
      m.position.set(Math.cos(a) * d, 300 + (i % 4) * 90, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }


    buildDMZ(R, sightLines());
    // ---- the South pole: a tall white tapered mast with a gold ball ----
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.4, SH, 20).translate(0, SH / 2, 0), lam("spole", () => ({ color: "#e9ebee" })));
    sp.castShadow = true; sp.receiveShadow = true;
    this.sPole.add(sp); this.sPole.position.set(SP[0], 0.5, SP[2]); R.add(this.sPole);
    this.sBall = new THREE.Mesh(new THREE.SphereGeometry(1.3, 16, 12), lam("finial", () => ({ color: "#e3b84a" })));
    this.sBall.castShadow = true; R.add(this.sBall);
    // ---- the North pole: a lattice mast; four far ones are scaled copies ----
    this.nPole = latticeGeo(NH, 8, 1.8, 9);
    this.nPole.position.set(NP[0], 0.6, NP[2]); R.add(this.nPole);
    for (const fp of FAR_POLES) {
      const g = latticeGeo(NH, 6, 1.4, 8); g.position.set(fp.x, 0, fp.z); g.visible = false;
      this.farPoles.push(g); R.add(g);
    }
    this.sFlag = new Flag(R, taegukgi()); this.nFlag = new Flag(R, dprkFlag());
    FAR_POLES.forEach((fp) => this.farFlags.push(new Flag(R, farFlag(fp.flag))));
    // ---- lit window panes (HDR: they bloom) ----
    this.panes = new THREE.InstancedMesh(new THREE.PlaneGeometry(WIN_W * 0.97, WIN_H * 0.97).rotateY(Math.PI),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 1.55, 0.32), side: THREE.DoubleSide, fog: true }), PANES.length);
    this.panes.layers.set(NOINK); this.panes.frustumCulled = false;
    R.add(this.panes);
    // ---- the shop's cardboard cut-out: a printed board, cardboard back and a fold-out stand ----
    const art = ctex("cutoutArt", 900, 1500, (g) => { g.scale(1.5, 1.5); bodyFront(new Pen(g), SALESMAN, { mode: "stand", expr: "grin", wave: 0.55, seed: 4 }); });
    const back = ctex("cutoutBack", 900, 1500, (g) => {
      g.scale(1.5, 1.5); bodyFront(new Pen(g), SALESMAN, { mode: "stand", expr: "grin", wave: 0.55, seed: 4 });
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = "#b08a5a"; g.fillRect(0, 0, 900, 1500);
    });
    const cg = new THREE.PlaneGeometry(600 * SU, 1000 * SU).translate(0, (975 - 500) * SU, 0);
    const front = new THREE.Mesh(cg, lam("cutoutF", () => ({ map: art, alphaTest: 0.5 })));
    const backM = new THREE.Mesh(cg.clone().rotateY(Math.PI).translate(0, 0, -0.025), lam("cutoutB", () => ({ map: back, alphaTest: 0.5 })));
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1.0, 0.5).translate(0, 0.5, -0.27), lam("cutoutS", () => ({ color: "#b08a5a" })));
    stand.rotation.x = 0;
    this.cutout.add(front, backM, stand);
    this.cutout.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
    this.cutout.scale.setScalar(0.9);
    this.cutout.position.set(SHOP[0] + 0.32, 0.02, SHOP[2]); this.cutout.rotation.y = Math.PI / 2;
    R.add(this.cutout);
    // ---- the window being painted on (side wall of block 4) ----
    this.pwinMaps = [0, 1, 2, 3, 4].map((k) => paintedWindow(k));
    this.pwin = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.92).rotateY(Math.PI / 2), twoTone(new THREE.MeshLambertMaterial({ map: this.pwinMaps[4], transparent: true, depthWrite: false })));
    this.pwin.position.set(26.03, 4.45, 128.35); this.pwin.receiveShadow = true;
    R.add(this.pwin);
    // ---- the haul rope (shot 7) ----
    const rb = new Batch(), rm = lam("rope", () => ({ color: "#d8c49a" }));
    rb.add(cyl(V(NP[0] + 8.6, 1.22, NP[2] - 10.2), V(NP[0] + 2.6, 1.22, NP[2] - 4.2), 0.045), rm);
    rb.add(cyl(V(NP[0] + 2.6, 1.22, NP[2] - 4.2), V(NP[0] + 0.6, 60, NP[2] - 0.6), 0.045), rm);
    this.rope = new THREE.Group(); rb.build(this.rope);
    R.add(this.rope);
  }

  /** camera-relative sun, frozen per shot: the shot's mean view direction turned by az toward screen right, lifted by el */
  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const ss = s as ShotDef & { sunAz?: number; sunEl?: number };
    const az = THREE.MathUtils.degToRad(ss.sunAz ?? SUN_SHOT[id]?.az ?? L.az), el = THREE.MathUtils.degToRad(ss.sunEl ?? SUN_SHOT[id]?.el ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az); // screen right = (-fz, fx)
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }


  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  /** horizontal direction a flag flies in this shot: across the frame, toward its centre (decided once per shot) */
  private flyDir(id: number, key: string, base: V3, topY: number) {
    const k = id + key;
    let d = this.flagDir.get(k);
    if (d) return d;
    const s = SHOTS[id - 1], c = camAt(id, Math.round((s.a + s.b) / 2));
    const fw = V(c.look[0] - c.pos[0], 0, c.look[2] - c.pos[2]).normalize(), r = V(-fw.z, 0, fw.x);
    const off = V(base[0] - c.pos[0], topY - c.pos[1], base[2] - c.pos[2]).dot(r);
    d = r.clone().multiplyScalar(off > 0 ? -1 : 1);
    // a little toward the lens so the cloth is not perfectly edge-on in perspective
    d.addScaledVector(fw, -0.25).normalize();
    this.flagDir.set(k, d);
    return d;
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = s.scope ? 2 : 0.2; cam.far = 4000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = Math.min(cam.position.distanceTo(focus), 120);
    cam.layers.enable(NOINK);
    // ---- light rig (lighting.md 9.4): camera-relative sun frozen per shot, two-tone uniforms, shadow fit ----
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    if (s.light === "golden") Rr = Math.max(Rr, 30); // el 7: 2 m cards throw ~16 m shadows, houses much longer
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0; // not used by the two-tone shading
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...LOOK[s.light].bounce); TONE.uSat.value = LOOK[s.light].sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky, fog (colour = horizon colour, linear fogNear -> fogFar), sun disc + halo, clouds ----
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[s.light][i % 4];
    }

    // ---- poles + flags ----
    const ph = poleH(id, f), fk = flagK(id, f);
    this.sPole.visible = ph.s > 0.05; this.sPole.scale.y = Math.max(0.001, ph.s / SH);
    this.sBall.visible = ph.s > 0.05; this.sBall.position.set(SP[0], 0.5 + ph.s + 0.6, SP[2]);
    this.nPole.visible = ph.n > 0.05; this.nPole.scale.y = Math.max(0.001, ph.n / NH);
    const sTop = V(SP[0], 0.5 + ph.s - 2, SP[2]), nTop = V(NP[0], 0.6 + ph.n - 1, NP[2]);
    const sd = this.flyDir(id, "s", SP, SH), nd = this.flyDir(id, "n", NP, NH);
    sTop.addScaledVector(sd, 0.5); nTop.addScaledVector(nd, 0.8);
    this.sFlag.pose(sTop, sd, 30, 20, fk.s * (ph.s > 60 ? 1 : 0), t, 0.06, 0.05, 0.3);
    // the North's 270 kg flag: heavy, slow, sagging
    const heavy = id === 7 ? 0.32 : 0.16;
    this.nFlag.pose(nTop, nd, 46, 23, fk.n * (ph.n > 100 ? 1 : 0), t * 0.7, 0.035, heavy, 1.7);
    FAR_POLES.forEach((fp, i) => {
      const k = farK(id, f, i), g = this.farPoles[i];
      g.visible = k > 0.01; g.scale.set(fp.h / NH, Math.max(0.001, (fp.h / NH) * k), fp.h / NH);
      const top = V(fp.x, fp.h * k - fp.h * 0.03, fp.z), d = this.flyDir(id, "far" + i, [fp.x, 0, fp.z], fp.h);
      this.farFlags[i].pose(top, d, fp.h * 0.2, fp.h * 0.13, k > 0.98 ? 1 : 0, t, 0.06, 0.05, i * 1.3);
    });
    // ---- window lights ----
    const one = V(1, 1, 1), zero = V(0.0001, 0.0001, 0.0001), q = new THREE.Quaternion();
    PANES.forEach((p, i) => {
      const on = id === 5 ? f >= LIGHTS_ON + ((p.i * 7 + p.block * 3) % 5) && (p.i * 7 + p.block) % 3 !== 1
        : id === 9 ? p.block === 2 && timerOn(f, p.i) : false;
      this.panes.setMatrixAt(i, this.m4.compose(this.v.set(p.x, p.y, p.z), q, on ? one : zero));
    });
    this.panes.instanceMatrix.needsUpdate = true;
    // ---- one-shot props ----
    this.cutout.visible = id === 13;
    this.rope.visible = id === 7;
    this.pwin.visible = id >= 15;
    (this.pwin.material as THREE.MeshLambertMaterial).map = this.pwinMaps[id === 15 ? Math.max(0, Math.min(4, Math.floor((f - 1664) / 11))) : 4];
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const tint = s.light === "golden" ? "#ffcf9e" : "#ffffff";
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      if (a.mat.emissiveMap) a.mat.emissive.set(tint); // legacy emissive card until the CHAR agent's cardShade lands
      a.mesh.castShadow = L.actorShadow; // day: soft contact blobs instead (CHAR agent)
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e = this.fx(fi++);
      e.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e.use(!!p.soft);
      e.mesh.visible = true;
      e.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e.mesh.quaternion.copy(cam.quaternion); e.mesh.rotateZ(p.rot ?? 0); }
      e.mesh.scale.set(p.w, p.h, 1);
      fused.push(e);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e of fused) e.bind();

    return focus;
  }
}
