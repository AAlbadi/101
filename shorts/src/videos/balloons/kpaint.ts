// Painted canvases for the Flagpole War: the two flags (and four stylised far ones), Kijong-dong facades (hollow
// window holes cut right through / painted-on windows), the half-painted window, paddies, the shop front.
import * as THREE from "three";
import { ctex } from "./paint";

const TAU = Math.PI * 2;

/** South Korea's Taegeukgi, 3:2 */
export const taegukgi = () => ctex("taegukgi", 600, 400, (g) => {
  g.fillStyle = "#f6f4ef"; g.fillRect(0, 0, 600, 400);
  const cx = 300, cy = 200, R = 100, a = Math.atan2(400, 600);
  g.save(); g.translate(cx, cy); g.rotate(a);
  g.fillStyle = "#1f4fa3"; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill();
  g.fillStyle = "#cd2e3a"; g.beginPath(); g.arc(0, 0, R, Math.PI, TAU); g.fill();
  g.beginPath(); g.arc(-R / 2, 0, R / 2, 0, TAU); g.fill();
  g.fillStyle = "#1f4fa3"; g.beginPath(); g.arc(R / 2, 0, R / 2, 0, TAU); g.fill();
  g.restore();
  // trigrams: [angle of the diagonal, pattern of 3 bars (true = solid)]
  const tri = (ang: number, bars: boolean[]) => {
    g.save(); g.translate(cx + Math.cos(ang) * 205, cy + Math.sin(ang) * 205 * (400 / 600) * 1.5); g.rotate(ang + Math.PI / 2);
    g.fillStyle = "#1a1a1a";
    bars.forEach((solid, i) => {
      const y = (i - 1) * 22;
      if (solid) g.fillRect(-50, y - 8, 100, 16);
      else { g.fillRect(-50, y - 8, 45, 16); g.fillRect(5, y - 8, 45, 16); }
    });
    g.restore();
  };
  tri(Math.PI + a, [true, true, true]);      // top left
  tri(-a, [false, true, false]);             // top right
  tri(Math.PI - a, [true, false, true]);     // bottom left
  tri(a, [false, false, false]);             // bottom right
});

/** North Korea's flag, 2:1 */
export const dprkFlag = () => ctex("dprk", 600, 300, (g) => {
  const H = 300, st = (y0: number, y1: number, c: string) => { g.fillStyle = c; g.fillRect(0, (y0 / 36) * H, 600, ((y1 - y0) / 36) * H + 1); };
  st(0, 6, "#1f4fa3"); st(6, 7, "#f6f4ef"); st(7, 29, "#d62b33"); st(29, 30, "#f6f4ef"); st(30, 36, "#1f4fa3");
  const cx = 600 * 0.36, cy = 150, R = 300 * (22 / 36) * 0.34;
  g.fillStyle = "#f6f4ef"; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
  g.fillStyle = "#d62b33"; g.beginPath();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? R * 0.38 : R * 0.95, t = -Math.PI / 2 + (i * Math.PI) / 5; g.lineTo(cx + r * Math.cos(t), cy + r * Math.sin(t)); }
  g.closePath(); g.fill();
});

/** four stylised far flags (simple tricolours and fields; no text) */
export const farFlag = (i: number) => ctex("farflag" + i, 300, 200, (g) => {
  const bands = (cols: string[], ks = cols.map(() => 1)) => {
    const tot = ks.reduce((a, b) => a + b, 0); let y = 0;
    cols.forEach((c, j) => { const h = (ks[j] / tot) * 200; g.fillStyle = c; g.fillRect(0, y, 300, h + 1); y += h; });
  };
  if (i === 0) { bands(["#2f9fd8", "#e0383e", "#3fa14a"]); g.fillStyle = "#fff"; g.beginPath(); g.arc(142, 100, 26, 0, TAU); g.fill(); g.fillStyle = "#e0383e"; g.beginPath(); g.arc(150, 100, 21, 0, TAU); g.fill(); }
  else if (i === 1) { bands(["#d6303a", "#f6f4ef", "#2f8a4a"], [2, 3, 2]); g.fillStyle = "#e3b23c"; g.fillRect(132, 86, 36, 18); g.beginPath(); g.arc(150, 84, 10, Math.PI, TAU); g.fill(); }
  else if (i === 2) { g.fillStyle = "#1f7a3e"; g.fillRect(0, 0, 300, 200); g.fillStyle = "#f6f4ef"; g.fillRect(70, 130, 160, 8); g.fillRect(70, 120, 10, 26); }
  else { bands(["#d6303a", "#f6f4ef", "#1a1a1a"]); g.fillStyle = "#c9a23c"; g.beginPath(); g.ellipse(150, 100, 16, 22, 0, 0, TAU); g.fill(); }
});

// ---------------- Kijong-dong facades ----------------
export const FLOOR_H = 3.2, WIN_W = 1.5, WIN_H = 1.7, WIN_PITCH = 3.2;
/** window centres (local metres from the facade's bottom-left) for a facade wm wide and hm high (ground floor included) */
export const winGrid = (wm: number, hm: number) => {
  const n = Math.max(1, Math.floor((wm - 1) / WIN_PITCH)), floors = Math.max(1, Math.floor((hm - 0.8) / FLOOR_H)), x0 = (wm - (n - 1) * WIN_PITCH) / 2;
  const out: [number, number][] = [];
  for (let fl = 0; fl < floors; fl++) for (let i = 0; i < n; i++) out.push([x0 + i * WIN_PITCH, fl * FLOOR_H + 1.75]);
  return out;
};
const PXM = 40;
/** concrete facade: hollow (window holes are transparent, the frames painted round them) or painted (fake glass with
 *  curtains, which reads as real windows from far away). wm x hm metres, 40 px/m. */
export const blockFacade = (key: string, wm: number, hm: number, kind: "hollow" | "painted" | "blank", wall = "#efe6d2") => {
  const W = Math.round(wm * PXM), H = Math.round(hm * PXM), m = (v: number) => v * PXM;
  return ctex(`blk_${kind}_${key}`, W, H, (g, r) => {
    g.fillStyle = wall; g.fillRect(0, 0, W, H);
    // weathering streaks + floor bands
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(120,100,80,${0.03 + r() * 0.04})`; g.fillRect(r() * W, r() * H, 2 + r() * 6, 20 + r() * 80); }
    for (let fl = 1; fl * FLOOR_H < hm; fl++) { g.fillStyle = "rgba(150,130,105,0.35)"; g.fillRect(0, H - m(fl * FLOOR_H) - 3, W, 6); }
    g.fillStyle = "rgba(120,105,90,0.45)"; g.fillRect(0, H - m(0.6), W, m(0.6)); // plinth
    if (kind === "blank") return;
    for (const [x, y] of winGrid(wm, hm)) {
      const x0 = m(x - WIN_W / 2), y0 = H - m(y + WIN_H / 2), w = m(WIN_W), h = m(WIN_H);
      g.fillStyle = "#c9c2b2"; g.fillRect(x0 - 5, y0 - 5, w + 10, h + 10);   // frame
      g.fillStyle = "#a89f8c"; g.fillRect(x0 - 7, y0 + h + 4, w + 14, 6);   // sill
      if (kind === "hollow") { g.clearRect(x0, y0, w, h); continue; }
      const gr = g.createLinearGradient(x0, y0, x0 + w, y0 + h);
      gr.addColorStop(0, "#5f7fae"); gr.addColorStop(1, "#3e5a86");
      g.fillStyle = gr; g.fillRect(x0, y0, w, h);
      g.fillStyle = "rgba(255,255,255,0.25)"; g.beginPath(); g.moveTo(x0 + w * 0.15, y0 + h); g.lineTo(x0 + w * 0.55, y0); g.lineTo(x0 + w * 0.7, y0); g.lineTo(x0 + w * 0.3, y0 + h); g.fill();
      if (r() < 0.6) { // curtains
        const c = ["#e9d7b0", "#d98a7a", "#f2efe6"][Math.floor(r() * 3)];
        g.fillStyle = c; g.fillRect(x0, y0, w * 0.28, h); g.fillRect(x0 + w * 0.72, y0, w * 0.28, h);
      }
      g.fillStyle = "#e9e4d8"; g.fillRect(x0 + w / 2 - 2, y0, 4, h); g.fillRect(x0, y0 + h * 0.45 - 2, w, 4); // mullions
    }
  });
};
/** the window the painter is painting on: stage 0..4 (pencil outline -> finished), 2.0 x 2.4 m incl. margin */
export const paintedWindow = (stage: number) => ctex("pwin" + stage, 200, 240, (g) => {
  const x0 = 25, y0 = 25, w = 150, h = 170, k = stage / 4;
  g.clearRect(0, 0, 200, 240);
  // pencil sketch of the frame
  g.strokeStyle = "rgba(60,50,40,0.6)"; g.lineWidth = 2; g.strokeRect(x0, y0, w, h);
  g.beginPath(); g.moveTo(x0 + w / 2, y0); g.lineTo(x0 + w / 2, y0 + h); g.moveTo(x0, y0 + h * 0.45); g.lineTo(x0 + w, y0 + h * 0.45); g.stroke();
  if (k <= 0) return;
  g.save(); g.beginPath(); g.rect(0, 0, 200, y0 + h * k + 4); g.clip();
  g.fillStyle = "#c9c2b2"; g.fillRect(x0 - 8, y0 - 8, w + 16, h + 16);
  const gr = g.createLinearGradient(x0, y0, x0 + w, y0 + h); gr.addColorStop(0, "#5f7fae"); gr.addColorStop(1, "#3e5a86");
  g.fillStyle = gr; g.fillRect(x0, y0, w, h);
  g.fillStyle = "rgba(255,255,255,0.28)"; g.beginPath(); g.moveTo(x0 + w * 0.15, y0 + h); g.lineTo(x0 + w * 0.55, y0); g.lineTo(x0 + w * 0.7, y0); g.lineTo(x0 + w * 0.3, y0 + h); g.fill();
  g.fillStyle = "#d98a7a"; g.fillRect(x0, y0, w * 0.27, h); g.fillRect(x0 + w * 0.73, y0, w * 0.27, h);
  g.fillStyle = "#e9e4d8"; g.fillRect(x0 + w / 2 - 3, y0, 6, h); g.fillRect(x0, y0 + h * 0.45 - 3, w, 6);
  g.fillStyle = "#a89f8c"; g.fillRect(x0 - 12, y0 + h + 6, w + 24, 9);
  // a pot plant on the sill (pure paint)
  g.fillStyle = "#b8684a"; g.fillRect(x0 + w * 0.42, y0 + h - 26, 26, 22);
  g.fillStyle = "#4c9a37"; g.beginPath(); g.arc(x0 + w * 0.42 + 13, y0 + h - 34, 16, 0, TAU); g.fill();
  g.restore();
  if (k < 1) { g.fillStyle = "rgba(79,134,198,0.9)"; g.fillRect(x0 - 8, y0 + h * k, w + 16, 5); } // wet edge
});

/** paddy: shallow water with rows of rice seedlings (tiled 8 m) */
export const paddyTex = () => ctex("paddy2", 512, 512, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 512, 512); gr.addColorStop(0, "#8fc2c4"); gr.addColorStop(1, "#7fb3b8");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "215,238,240" : "95,150,140"},0.22)`; g.beginPath(); g.ellipse(r() * 512, r() * 512, 50 + r() * 90, 10 + r() * 16, 0, 0, TAU); g.fill(); }
  g.lineCap = "round";
  for (let row = 0; row < 24; row++) for (let c = 0; c < 24; c++) { // 24 x 24 hills per 8 m tile (33 cm spacing)
    const x = row * 21.3 + 10 + (r() - 0.5) * 3, y = c * 21.3 + 10 + (r() - 0.5) * 3;
    g.fillStyle = "rgba(60,110,70,0.35)"; g.beginPath(); g.ellipse(x, y + 3, 5, 2, 0, 0, TAU); g.fill();
    g.strokeStyle = "#5fa83e"; g.lineWidth = 2;
    for (const dx of [-3.5, -1, 1.5, 3.5]) { g.beginPath(); g.moveTo(x, y + 3); g.lineTo(x + dx, y - 6); g.stroke(); }
  }
});
export const dirtTex = () => ctex("dirt", 256, 256, (g, r) => {
  g.fillStyle = "#c9ad7e"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "150,120,80" : "230,210,170"},0.35)`; g.fillRect(r() * 256, r() * 256, 2 + r() * 4, 2 + r() * 3); }
});
/** the shop: front wall with a striped awning band painted, a window with a cup pictogram (no lettering) */
export const shopFront = () => ctex("shopfront", 480, 360, (g) => {
  g.fillStyle = "#f1e2c0"; g.fillRect(0, 0, 480, 360);
  g.fillStyle = "#3d7a5a"; g.fillRect(0, 300, 480, 60);
  // shop window right of the door
  g.fillStyle = "#c9c2b2"; g.fillRect(286, 130, 170, 150);
  const gr = g.createLinearGradient(296, 140, 446, 270); gr.addColorStop(0, "#7da0c8"); gr.addColorStop(1, "#4f6f9c");
  g.fillStyle = gr; g.fillRect(296, 140, 150, 130);
  g.fillStyle = "#f6f4ef"; g.beginPath(); g.ellipse(371, 205, 26, 30, 0, 0, TAU); g.fill();
  g.fillStyle = "#e0a35a"; g.fillRect(352, 175, 38, 50); g.fillStyle = "#f6f4ef"; g.fillRect(385, 185, 14, 22);
  // door frame (the doorway itself is a 3D recess)
  g.fillStyle = "#6e4b33"; g.fillRect(120, 110, 150, 190);
});
export const awningTex = () => ctex("awning", 256, 64, (g) => {
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#f6f4ef" : "#d6453c"; g.fillRect(i * 32, 0, 32, 64); }
});

/** farmland patchwork outside the fences (one tile = 160 m): fields in greens and straw yellows with dark seams */
export const fieldsTex = () => ctex("fields", 1024, 1024, (g, r) => {
  const cols = ["#8fc35a", "#a7cf63", "#c9d77a", "#7fb553", "#b9cf6c", "#d8cc7e", "#94c766"];
  let y = 0;
  while (y < 1024) {
    const h = 90 + r() * 140; let x = 0;
    while (x < 1024) { const w = 110 + r() * 220; g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(x, y, w, h); x += w; }
    y += h;
  }
  g.strokeStyle = "rgba(90,110,50,0.5)"; g.lineWidth = 4;
  for (let i = 0; i < 1024; i += 128) { g.beginPath(); g.moveTo(0, i + r() * 40); g.lineTo(1024, i + r() * 40); g.stroke(); }
  for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "60,110,40" : "240,240,190"},0.12)`; g.fillRect(r() * 1024, r() * 1024, 3, 3); }
});

/** the presidential office front: white stone, tall blue-grey glass bands, a darker ground storey (wm x hm metres) */
export const officeFacade = (wm: number, hm: number) => {
  const W = Math.round(wm * 32), H = Math.round(hm * 32), m = (v: number) => v * 32;
  return ctex(`office_${wm}_${hm}`, W, H, (g, r) => {
    g.fillStyle = "#eeece6"; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(150,140,120,${0.03 + r() * 0.03})`; g.fillRect(r() * W, r() * H, 3 + r() * 8, 30 + r() * 80); }
    const bay = 3.2, n = Math.floor(wm / bay);
    for (let i = 0; i < n; i++) {
      const x0 = m(i * bay + 0.55), w = m(bay - 1.1);
      const gr = g.createLinearGradient(x0, 0, x0 + w, H); gr.addColorStop(0, "#7d98b8"); gr.addColorStop(1, "#4d6688");
      g.fillStyle = gr; g.fillRect(x0, m(1.2), w, H - m(4.6));
      g.fillStyle = "rgba(255,255,255,0.22)"; g.fillRect(x0 + w * 0.15, m(1.2), w * 0.12, H - m(4.6));
      for (let fl = 1; fl < 4; fl++) { g.fillStyle = "#dcdad3"; g.fillRect(x0, H - m(fl * 3.6 + 1.0), w, 6); }
    }
    g.fillStyle = "#c9c6bd"; g.fillRect(0, H - m(3.4), W, 5);
    g.fillStyle = "rgba(110,100,90,0.35)"; g.fillRect(0, H - m(0.5), W, m(0.5));
  });
};
