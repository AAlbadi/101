// The whole place as one three.js scene: sky, the DMZ strip, both villages, the South's speaker wall (pumping cones),
// the lever, the North's launch yard (wind sock), the trash heap, the presidential lawn (flag), the balloons and the
// cast. update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { getInputProps } from "remotion";
import { V, lam, Ray, Kit, Batch, boxGeo } from "./build";
import { ctex, cloudHD } from "./paint";
import { BAGCOLS } from "./toon";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { FPS, SHOTS, camAt, segOf, ShotDef, SPK, LEVER, SOCK, OFF, HEAP, balloonsAt, speakersOn, leverAt, sockAt, hash } from "./story";
import { buildDMZ, cyl } from "./kbuild";
import { taegukgi } from "./kpaint";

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
  private envW: THREE.InstancedMesh; private envB: THREE.InstancedMesh; private strs: THREE.InstancedMesh; private bags: THREE.InstancedMesh; private bundles: THREE.InstancedMesh;
  private cones: THREE.Group[] = []; private lever = new THREE.Group(); private sock = new THREE.Group(); private heap = new THREE.Group();
  private oFlag: Flag;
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
    // ---- balloons: instanced envelopes (milky white / pale blue), strings, plastic bags, the activists' bundles ----
    const MAXB = 420;
    const env = new THREE.SphereGeometry(1, 22, 16); env.scale(1, 1.12, 1);
    { const pos = env.attributes.position as THREE.BufferAttribute; for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); if (y < -0.6) pos.setX(i, pos.getX(i) * (1 - (-0.6 - y) * 0.9)), pos.setZ(i, pos.getZ(i) * (1 - (-0.6 - y) * 0.9)); } env.computeVertexNormals(); }
    const mk = (g: THREE.BufferGeometry, m: THREE.Material, n = MAXB) => { const im = new THREE.InstancedMesh(g, m, n); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.count = 0; R.add(im); return im; };
    this.envW = mk(env, lam("envW", () => ({ color: "#eef1f2" })));
    this.envB = mk(env, lam("envB", () => ({ color: "#9cc8ec" })), 8);
    this.strs = mk(new THREE.CylinderGeometry(0.02, 0.02, 1, 5).translate(0, -0.5, 0), lam("bstring", () => ({ color: "#6b6660" })));
    const bagG = new THREE.SphereGeometry(1, 16, 12);
    { const pos = bagG.attributes.position as THREE.BufferAttribute; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), k = 1 + 0.12 * Math.sin(x * 7 + y * 5) * Math.cos(z * 6); pos.setXYZ(i, x * k * (1 - 0.25 * Math.max(0, y)), y * k, z * k * (1 - 0.25 * Math.max(0, y))); } bagG.computeVertexNormals(); }
    this.bags = mk(bagG, lam("bag", () => ({ color: "#ffffff" })));
    this.bundles = mk(new THREE.BoxGeometry(1, 1, 1), lam("bundle", () => ({ color: "#d9c49a" })), 8);
    // ---- the speaker wall's six cones (pump while on) ----
    const coneM = lam("cone", () => ({ color: "#1e2025", side: THREE.DoubleSide })), capM = lam("cap", () => ({ color: "#4a4f57" }));
    for (const cx of [-3.85, 0, 3.85]) for (const cy of [2.2, 5.4]) {
      const g = new THREE.Group();
      const c = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 0.3, 0.55, 36, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -0.275), coneM);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).translate(0, 0, -0.5), capM);
      g.add(c, cap); g.position.set(SPK[0] + cx, cy, SPK[2] + 0.84);
      g.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
      this.cones.push(g); R.add(g);
    }
    // ---- the lever: a steel arm with a red knob, pivoting on the cabinet's north face ----
    const lb = new Batch();
    lb.add(cyl(V(0, 0, 0), V(0, 0.62, 0), 0.035), lam("leverArm", () => ({ color: "#b7bcc2" })));
    lb.add(new THREE.SphereGeometry(0.085, 16, 12).translate(0, 0.66, 0), lam("leverKnob", () => ({ color: "#e0383e" })));
    lb.add(new THREE.BoxGeometry(0.16, 0.12, 0.1), lam("leverHub", () => ({ color: "#3a3d42" })));
    lb.build(this.lever); this.lever.position.set(...LEVER); R.add(this.lever);
    // ---- the wind sock (striped cone) at the launch yard ----
    const sockTex = ctex("sockTex", 256, 64, (g) => { for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? "#f6f4ef" : "#e0532f"; g.fillRect(i * 52, 0, 52, 64); } });
    const sockM = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.55, 2.8, 20, 1, true).rotateZ(Math.PI / 2).translate(1.4, 0, 0), lam("sock", () => ({ map: sockTex, side: THREE.DoubleSide })));
    sockM.castShadow = true; this.sock.add(sockM); this.sock.position.set(SOCK[0], 5.9, SOCK[2]); R.add(this.sock);
    // ---- the North's trash heap (golden shot): a mound of bags ----
    const hb = new Batch(), heapG = new THREE.SphereGeometry(1, 16, 12);
    { const pos = heapG.attributes.position as THREE.BufferAttribute; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), k = 1 + 0.1 * Math.sin(x * 5 + y * 4) * Math.cos(z * 4); pos.setXYZ(i, x * k, y * k * 0.85, z * k); } heapG.computeVertexNormals(); }
    for (let i = 0; i < 70; i++) {
      const a = hash(i, 1) * Math.PI * 2, r = 3.6 * Math.sqrt(hash(i, 2)), h = Math.max(0, 2.6 * (1 - r / 3.9)) * (0.6 + 0.4 * hash(i, 3)), s2 = 0.45 + 0.25 * hash(i, 4);
      hb.add(heapG, lam("heapBag" + (i % 3), () => ({ color: ["#2c2f36", "#6f7b4a", "#3a3530"][i % 3] })), new THREE.Matrix4().compose(V(HEAP[0] + r * Math.cos(a), h + s2 * 0.7, HEAP[2] + 0.8 * r * Math.sin(a)), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), a), V(s2, s2, s2)));
    }
    hb.build(this.heap); this.heap.traverse((o) => { o.castShadow = true; o.receiveShadow = true; }); R.add(this.heap);
    // ---- the flag on the presidential lawn ----
    this.oFlag = new Flag(R, taegukgi());
  }

  /** camera-relative sun, frozen per shot: the shot's mean view direction turned by az toward screen right, lifted by el */
  private shotSun(id: number, s: ShotDef, L: LightPreset, f0: number) {
    const [sa, sb] = segOf(id, f0), key = id * 10000 + sa;
    let v = this.sunCache.get(key);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = sa; f < sb; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const ss = s as ShotDef & { sunAz?: number; sunEl?: number };
    const az = THREE.MathUtils.degToRad(ss.sunAz ?? SUN_SHOT[id]?.az ?? L.az), el = THREE.MathUtils.degToRad(ss.sunEl ?? SUN_SHOT[id]?.el ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az); // screen right = (-fz, fx)
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(key, v);
    return v;
  }


  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 4000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = Math.min(cam.position.distanceTo(focus), 120);
    cam.layers.enable(NOINK);
    // ---- light rig (lighting.md 9.4): camera-relative sun frozen per shot, two-tone uniforms, shadow fit ----
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L, f);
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

    // ---- balloons ----
    const bl = balloonsAt(id, f);
    let nw = 0, nb = 0, ns = 0, ng = 0, nd = 0;
    const bq = new THREE.Quaternion(), be = new THREE.Euler(), bsc = V(1, 1, 1), col = new THREE.Color();
    for (const b of bl) {
      const s2 = b.s, Rr = 1.0 * s2, Ls = (b.kind ? 1.2 : 1.3) * s2, bs = (b.kind ? 0.45 : 0.3) * s2, hh2 = b.kind ? 0.4 * bs : 0.95 * bs;
      const tilt = b.tilt, dx = Math.sin(tilt), dy = -Math.cos(tilt);
      const c = V(...b.p), bottom = c.clone().add(V(dx * Rr * 1.1, dy * Rr * 1.1, 0));
      be.set(0, 0, tilt); bq.setFromEuler(be);
      if (!b.burst) {
        bsc.set(Rr, Rr, Rr);
        (b.kind ? this.envB : this.envW).setMatrixAt(b.kind ? nb++ : nw++, this.m4.compose(c, bq, bsc));
        bsc.set(1, Ls, 1); this.strs.setMatrixAt(ns++, this.m4.compose(bottom, bq, bsc));
        const bc = bottom.clone().add(V(dx * (Ls + hh2), dy * (Ls + hh2), 0));
        if (b.kind) { bsc.set(bs, bs * 0.8, bs * 0.7); this.bundles.setMatrixAt(nd++, this.m4.compose(bc, bq, bsc)); }
        else { bsc.set(bs, bs, bs); this.bags.setMatrixAt(ng, this.m4.compose(bc, bq, bsc)); this.bags.setColorAt(ng++, col.set(BAGCOLS[b.bag % 2 ? 3 : 0])); }
      }
    }
    this.envW.count = nw; this.envB.count = nb; this.strs.count = ns; this.bags.count = ng; this.bundles.count = nd;
    for (const im of [this.envW, this.envB, this.strs, this.bags, this.bundles]) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
    // ---- speaker cones pump while the wall is on ----
    const on = speakersOn(id, f);
    this.cones.forEach((g, k) => { const pump = on ? 0.5 + 0.5 * Math.sin(f * 1.9 + k * 1.3) : 0; g.scale.set(1, 1, 1 + 0.35 * pump); g.position.z = SPK[2] + 0.84 + 0.05 * pump; });
    this.lever.rotation.set(leverAt(id, f), 0, 0);
    const sk = sockAt(id, f);
    this.sock.rotation.set(0, sk.yaw, -(1 - sk.full) * 1.0);
    this.heap.visible = id === 9;
    this.oFlag.mesh.visible = id === 6;
    if (id === 6) this.oFlag.pose(V(OFF[0] - 2, 12.8, OFF[2] + 18), V(1, 0, 0.3).normalize(), 3.0, 2.0, 1, t, 0.07, 0.04, 0.5);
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
