'use strict';
/* 描画。地面 → 汚れ → 人と車 → 建物 → 夜の光 → ネオン → 雨 の順に重ねる */
const cv = $('game'), cx2 = cv.getContext('2d');
const lightCv = document.createElement('canvas'), lx = lightCv.getContext('2d');
let VW = 0, VH = 0, DPR = 1;
const LS = 0.5;
function resize() {
  DPR = Math.min(devicePixelRatio || 1, 1.5); VW = innerWidth; VH = innerHeight;
  cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR); lightCv.width = Math.ceil(VW * LS); lightCv.height = Math.ceil(VH * LS);
}
addEventListener('resize', resize); resize();
const baseZoom = () => Math.max(VW / 960, VH / 620);
const view = () => { const w = VW / G.cam.z / 2, h = VH / G.cam.z / 2; return { x0: G.cam.x - w, y0: G.cam.y - h, x1: G.cam.x + w, y1: G.cam.y + h }; };
const inV = (v, x, y, m) => x > v.x0 - m && x < v.x1 + m && y > v.y0 - m && y < v.y1 + m;
const PZ = 640;
const proj = (x, y, z) => { const s = 1 + z / PZ; return [G.cam.x + (x - G.cam.x) * s, G.cam.y + (y - G.cam.y) * s]; };
const toScreen = (x, y) => ({ x: (x - G.cam.x) * G.cam.z + VW / 2, y: (y - G.cam.y) * G.cam.z + VH / 2 });
const FONT = '"Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans JP",sans-serif';

/* ---------- 地面 (512px ごとに一度だけ描いて使い回す) ---------- */
const GS = 1.5, Ground = new Map();
function drawGround(g, X0, Y0, X1, Y1, detail) {
  const on = (x, y, w, h) => x < X1 && x + w > X0 && y < Y1 && y + h > Y0;
  const R = makeRng(X0 * 7 + Y0 * 13 + 5);
  g.fillStyle = '#5b616a'; g.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
  g.fillStyle = '#525862'; if (detail) for (let i = 0; i < 260; i++) g.fillRect(X0 + R() * DC, Y0 + R() * DC, 1 + R() * 5, 1 + R() * 3);
  // 街区
  for (const b of World.blocks) if (on(b.x, b.y, b.w, b.h)) {
    const ru = isRural(b.kind); g.fillStyle = ru ? '#75805a' : '#8b9098'; g.fillRect(b.x, b.y, b.w, b.h);
    if (detail && ru) { g.fillStyle = '#8b946a'; for (let i = 0; i < 260; i++) { const x = X0 + R() * DC, y = Y0 + R() * DC; if (x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) g.fillRect(x, y, 1.5, 4); } }
    else if (detail) { g.strokeStyle = 'rgba(40,46,54,0.28)'; g.lineWidth = 1; g.beginPath(); for (let x = b.x + 14; x < b.x + b.w; x += 14) { g.moveTo(x, b.y); g.lineTo(x, b.y + SW); g.moveTo(x, b.y + b.h - SW); g.lineTo(x, b.y + b.h); } for (let y = b.y + 14; y < b.y + b.h; y += 14) { g.moveTo(b.x, y); g.lineTo(b.x + SW, y); g.moveTo(b.x + b.w - SW, y); g.lineTo(b.x + b.w, y); } g.stroke(); g.strokeStyle = '#b3b7bb'; g.lineWidth = 2.5; g.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2); }
    g.fillStyle = b.kind === 'home' ? '#6f7168' : '#666b72'; g.fillRect(b.x + SW, b.y + SW, b.w - SW * 2, b.h - SW * 2);
  }
  for (const d of World.deco) if (on(d.x, d.y, d.w, d.h)) {
    if (d.t === 'green') { g.fillStyle = '#4f7350'; g.fillRect(d.x, d.y, d.w, d.h); if (detail) { g.fillStyle = '#5f8559'; for (let i = 0; i < d.w * d.h / 260; i++) g.fillRect(d.x + R() * d.w, d.y + R() * d.h, 1.5, 3); } }
    if (d.t === 'path') { g.fillStyle = '#9a8f78'; const mx = d.x + d.w / 2, my = d.y + d.h / 2; g.fillRect(mx - 20, d.y, 40, d.h); g.fillRect(d.x, my - 20, d.w, 40); g.beginPath(); g.arc(mx, my, 92, 0, TAU); g.fill(); g.fillStyle = '#7e8790'; g.beginPath(); g.arc(mx, my, 44, 0, TAU); g.fill(); g.fillStyle = '#3f7486'; g.beginPath(); g.arc(mx, my, 37, 0, TAU); g.fill(); }
    if (d.t === 'dirt') { g.fillStyle = '#8a7a5e'; g.fillRect(d.x, d.y, d.w, d.h); }
    if (d.t === 'paddy') { g.fillStyle = '#7a6d50'; g.fillRect(d.x - 4, d.y - 4, d.w + 8, d.h + 8); g.fillStyle = '#5f8b93'; g.fillRect(d.x, d.y, d.w, d.h); if (detail) { g.strokeStyle = '#8fb35a'; g.lineWidth = 3; g.setLineDash([3, 6]); g.beginPath(); for (let y = d.y + 9; y < d.y + d.h - 4; y += 12) { g.moveTo(d.x + 6, y); g.lineTo(d.x + d.w - 6, y); } g.stroke(); g.setLineDash([]); } }
    if (d.t === 'crop') { g.fillStyle = '#76603f'; g.fillRect(d.x, d.y, d.w, d.h); if (detail) { g.lineWidth = 8; for (const [c, w, dash] of [['#5e4b31', 8, []], [['#7fa04a', '#c9a93e', '#9c5a72'][d.c], 6, [7, 5]]]) { g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash); g.beginPath(); for (let x = d.x + 11; x < d.x + d.w - 6; x += 19) { g.moveTo(x + (dash.length ? 0 : 6), d.y + 8); g.lineTo(x + (dash.length ? 0 : 6), d.y + d.h - 8); } g.stroke(); } g.setLineDash([]); } }
    if (d.t === 'helipad') { g.fillStyle = '#565c60'; g.fillRect(d.x, d.y, d.w, d.h); g.strokeStyle = '#ece6d6'; g.lineWidth = 7; g.beginPath(); g.arc(d.x + d.w / 2, d.y + d.h / 2, d.w * 0.4, 0, TAU); g.stroke(); g.lineWidth = 12; g.beginPath(); for (const k of [-32, 32]) { g.moveTo(d.x + d.w / 2 + k, d.y + d.h / 2 - 44); g.lineTo(d.x + d.w / 2 + k, d.y + d.h / 2 + 44); } g.moveTo(d.x + d.w / 2 - 32, d.y + d.h / 2); g.lineTo(d.x + d.w / 2 + 32, d.y + d.h / 2); g.stroke(); }
    if (d.t === 'yard') { g.fillStyle = '#6b665d'; g.fillRect(d.x, d.y, d.w, d.h); if (detail) { g.fillStyle = 'rgba(40,34,28,0.25)'; for (let i = 0; i < 160; i++) g.fillRect(d.x + R() * d.w, d.y + R() * d.h, 4 + R() * 20, 2 + R() * 4); } }
    if (d.t === 'parking') { g.fillStyle = '#4b5159'; g.fillRect(d.x, d.y, d.w, d.h); g.strokeStyle = '#d6d2c0'; g.lineWidth = 1.5; g.beginPath(); for (let x = d.x + 6; x < d.x + d.w; x += 36) { g.moveTo(x, d.y + 6); g.lineTo(x, d.y + 66); } g.stroke(); }
  }
  // 道路の線
  const line = (x0, y0, x1, y1, dash, w = 2) => { g.setLineDash(dash); g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.setLineDash([]); };
  const zebra = (x, y, vert) => { g.fillStyle = 'rgba(226,224,212,0.82)'; for (let k = -46; k < 46; k += 14) vert ? g.fillRect(x - 10, y + k, 20, 8) : g.fillRect(x + k, y - 10, 8, 20); };
  for (const n of World.nodes) {
    const E = RW + 6;
    if (World.hEdge(n.i, n.j)) { const x1 = XS[n.i + 1]; if (on(n.x, n.y - 60, x1 - n.x, 120)) { g.strokeStyle = '#d9a93c'; line(n.x + 92, n.y, x1 - 92, n.y, [26, 20]); g.strokeStyle = 'rgba(226,224,212,0.6)'; line(n.x + 90, n.y - 49, x1 - 90, n.y - 49, [], 1.3); line(n.x + 90, n.y + 49, x1 - 90, n.y + 49, [], 1.3); zebra(n.x + E + 10, n.y, true); zebra(x1 - E - 10, n.y, true); g.fillStyle = 'rgba(226,224,212,0.82)'; g.fillRect(x1 - 90, n.y - 48, 5, 46); g.fillRect(n.x + 86, n.y + 2, 5, 46); } }
    if (World.vEdge(n.i, n.j)) { const y1 = YS[n.j + 1]; if (on(n.x - 60, n.y, 120, y1 - n.y)) { g.strokeStyle = '#d9a93c'; line(n.x, n.y + 92, n.x, y1 - 92, [26, 20]); g.strokeStyle = 'rgba(226,224,212,0.6)'; line(n.x - 49, n.y + 90, n.x - 49, y1 - 90, [], 1.3); line(n.x + 49, n.y + 90, n.x + 49, y1 - 90, [], 1.3); zebra(n.x, n.y + E + 10, false); zebra(n.x, y1 - E - 10, false); g.fillStyle = 'rgba(226,224,212,0.82)'; g.fillRect(n.x + 2, y1 - 90, 46, 5); g.fillRect(n.x - 48, n.y + 86, 46, 5); } }
  }
  // 海と運河
  g.fillStyle = '#1d5263';
  const wr = [[0, 0, W, COAST], [0, H - COAST, W, COAST], [0, 0, COAST, H], [W - COAST, 0, COAST, H], [-3000, -3000, W + 6000, 3000], [-3000, H, W + 6000, 3000], [-3000, 0, 3000, H], [W, 0, 3000, H]];
  let y = 0; for (const j of CANAL.bridges) { wr.push([CANAL.x0, y, 240, YS[j] - RW - 8 - y]); y = YS[j] + RW + 8; } wr.push([CANAL.x0, y, 240, H - y]);
  wr.forEach(([a, b, w, h]) => { if (on(a, b, w, h)) g.fillRect(a, b, w, h); });
  if (detail) { g.strokeStyle = 'rgba(150,205,214,0.32)'; g.lineWidth = 1.4; for (let i = 0; i < 150; i++) { const x = X0 + R() * DC, q = Y0 + R() * DC; if (isWater(x, q) && isWater(x + 16, q)) { g.beginPath(); g.moveTo(x, q); g.quadraticCurveTo(x + 5, q - 3, x + 9, q); g.quadraticCurveTo(x + 13, q + 3, x + 17, q); g.stroke(); } } }
  g.strokeStyle = '#a7a79c'; g.lineWidth = 6; g.strokeRect(COAST, COAST, W - COAST * 2, H - COAST * 2); g.beginPath(); for (const [a, b, w, h] of wr.slice(8)) { g.moveTo(a, b); g.lineTo(a, b + h); g.moveTo(a + w, b); g.lineTo(a + w, b + h); } g.stroke();
  // 島と桟橋
  if (on(ISLE.x - 460, ISLE.y - 360, 920, 720)) for (const [k, c] of [[1.05, '#4f97a3'], [1, '#c9b98a'], [0.84, '#5f8054']]) { g.fillStyle = c; g.beginPath(); g.ellipse(ISLE.x, ISLE.y, ISLE.rx * k, ISLE.ry * k, 0, 0, TAU); g.fill(); }
  for (const p of PIERS) if (on(p.x - 4, p.y - 4, p.w + 8, p.h + 8)) { g.fillStyle = '#8f7450'; g.fillRect(p.x, p.y, p.w, p.h); g.strokeStyle = 'rgba(50,36,20,0.55)'; g.lineWidth = 1.5; g.beginPath(); if (p.h > p.w) for (let y = p.y + 9; y < p.y + p.h; y += 9) { g.moveTo(p.x, y); g.lineTo(p.x + p.w, y); } else for (let x = p.x + 9; x < p.x + p.w; x += 9) { g.moveTo(x, p.y); g.lineTo(x, p.y + p.h); } g.stroke(); g.strokeStyle = '#5a4429'; g.lineWidth = 3; g.strokeRect(p.x, p.y, p.w, p.h); }
  // 線路と駅
  if (Y0 < 360 && Y1 > 190 && X1 > RAIL.x0 - 200 && X0 < RAIL.x1 + 200) {
    const a = Math.max(X0 - 20, RAIL.x0 - 180), b = Math.min(X1 + 20, RAIL.x1 + 180); g.fillStyle = '#6a625a'; g.fillRect(a, RAIL.y0, b - a, RAIL.y1 - RAIL.y0);
    if (detail) for (const y of RAIL.tracks) { g.fillStyle = '#4a3b2c'; for (let x = Math.floor(a / 13) * 13; x < b; x += 13) g.fillRect(x, y - 13, 5, 26); g.fillStyle = '#b9bec2'; g.fillRect(a, y - 9, b - a, 2.2); g.fillRect(a, y + 7, b - a, 2.2); }
    for (const s of STATIONS) if (on(s.x - 240, 286, 480, 56)) { g.fillStyle = '#9ea3a6'; g.fillRect(s.x - 235, 286, 470, 50); g.fillStyle = '#e8c23a'; g.fillRect(s.x - 235, 290, 470, 5); g.fillStyle = '#24303a'; g.fillRect(s.x - 62, 303, 124, 25); g.fillStyle = '#fff'; g.font = `900 16px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s.name + '駅', s.x, 316); }
  }
}
/* 水たまり。雨がやむと小さくなって消える */
function drawPuddles(g, v) {
  const w = Sky.wetness * (1 - Sky.depth); if (w < 0.04) return;
  for (const p of World.puddles) if (inV(v, p.x, p.y, 34) && !isWater(p.x, p.y)) {
    const rx = p.rx * Math.sqrt(w), ry = p.ry * Math.sqrt(w); g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = '#6f8a9c'; g.globalAlpha = 0.34; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.fill();
    if (p.col) { g.fillStyle = p.col; g.globalAlpha = 0.2 * Math.max(0.25, Sky.n); g.beginPath(); g.ellipse(rx * 0.1, 0, rx * 0.7, ry * 0.6, 0, 0, TAU); g.fill(); }
    g.globalAlpha = 0.5; g.fillStyle = '#e3eef2'; g.fillRect(-rx * 0.4, -ry * 0.4, rx * 0.6, 1.2); g.restore();
  }
}
function groundChunk(gx, gy) {
  const k = gx + gy * 100; let c = Ground.get(k);
  if (!c) {
    const el = document.createElement('canvas'); el.width = el.height = DC * GS; const g = el.getContext('2d'); g.scale(GS, GS); g.translate(-gx * DC, -gy * DC);
    drawGround(g, gx * DC, gy * DC, gx * DC + DC, gy * DC + DC, true); c = { el, used: 0 }; Ground.set(k, c);
    if (Ground.size > 36) { let o = null; for (const [q, v] of Ground) if (v !== c && (!o || v.used < o[1].used)) o = [q, v]; Ground.delete(o[0]); }
  }
  c.used = G.t; return c.el;
}
const MV = { x: -300, y: -300, w: W + 600, h: H + 2000 }, MAPS = 1 / 14, mapCv = document.createElement('canvas');
(function () {
  mapCv.width = MV.w * MAPS; mapCv.height = MV.h * MAPS; const g = mapCv.getContext('2d'); g.scale(MAPS, MAPS); g.translate(-MV.x, -MV.y); g.fillStyle = '#17404e'; g.fillRect(MV.x, MV.y, MV.w, MV.h); g.fillStyle = '#5c7a52'; g.beginPath(); g.ellipse(ISLE.x, ISLE.y, ISLE.rx, ISLE.ry, 0, 0, TAU); g.fill();
  g.fillStyle = '#c9c4b4'; g.fillRect(0, 0, W, H); World.blocks.forEach((b) => { g.fillStyle = b.kind === 'park' ? '#3f5c45' : b.kind === 'field' || b.kind === 'forest' ? '#4d6847' : b.kind === 'base' ? '#4a4f38' : '#2a3037'; g.fillRect(b.x, b.y, b.w, b.h); });
  World.solids.forEach((s) => { if (s.z > 20) { g.fillStyle = '#454d57'; g.fillRect(s.x, s.y, s.w, s.h); } });
  g.fillStyle = '#17404e'; g.fillRect(0, 0, W, COAST); g.fillRect(0, H - COAST, W, COAST); g.fillRect(0, 0, COAST, H); g.fillRect(W - COAST, 0, COAST, H);
  let y = 0; for (const j of CANAL.bridges) { g.fillRect(CANAL.x0, y, 240, YS[j] - RW - y); y = YS[j] + RW; } g.fillRect(CANAL.x0, y, 240, H - y); g.fillStyle = '#8f7450'; PIERS.forEach((p) => g.fillRect(p.x, p.y, p.w, p.h)); g.strokeStyle = '#6b4a3a'; g.lineWidth = 34; g.setLineDash([70, 36]); g.beginPath(); g.moveTo(RAIL.x0 - 150, 242); g.lineTo(RAIL.x1 + 150, 242); g.stroke();
})();

/* ---------- 人 ---------- */
function bloodSpots(g, p, n, rx, ry) {
  if (!G.gore || n <= 0) return; const R = makeRng(p.seed);
  for (let i = 0; i < n; i++) { g.fillStyle = BLOOD[i % 4]; g.globalAlpha = 0.9; const a = R() * TAU, d = Math.sqrt(R()); g.beginPath(); g.ellipse(Math.cos(a) * rx * d, Math.sin(a) * ry * d, 0.7 + R() * 1.8, 0.6 + R() * 1.3, a, 0, TAU); g.fill(); } g.globalAlpha = 1;
}
function drawGun(g, w, id) {
  const im = Forge.img(id); if (im) { g.drawImage(im, 0, -7.2, 29, 14.5); return; }
  g.fillStyle = '#14171b';
  if (w === 'pistol') g.fillRect(9, -1, 6, 2.2); else if (w === 'shotgun') { g.fillRect(5, -1.2, 15, 2.4); g.fillStyle = '#6e4527'; g.fillRect(3, -1.4, 6, 2.8); } else if (w === 'smg') { g.fillRect(6, -1.4, 11, 2.8); g.fillRect(9, 1, 2.2, 4); }
  else if (w === 'rifle') { g.fillRect(4, -1.3, 19, 2.6); g.fillRect(10, 1, 2.6, 5); g.fillStyle = '#4b5636'; g.fillRect(2, -1.6, 7, 3.2); }
  else if (w === 'ray') { g.fillStyle = '#c9d6de'; g.beginPath(); g.ellipse(11, 0, 6, 3, 0, 0, TAU); g.fill(); g.fillStyle = '#4fe08a'; g.beginPath(); g.arc(11, 0, 1.8, 0, TAU); g.fill(); g.fillRect(17, -1, 6, 2); g.fillStyle = '#eafff2'; g.beginPath(); g.arc(23.5, 0, 1.7, 0, TAU); g.fill(); }
  else if (WEAPONS[w].magic) { const c = WEAPONS[w].c, r = 3.4 + Math.sin(G.t * 9) * 0.6; g.globalAlpha = 0.5; g.fillStyle = c; g.beginPath(); g.arc(12, 0, r * 1.7, 0, TAU); g.fill(); g.globalAlpha = 1; g.beginPath(); g.arc(12, 0, r * 0.8, 0, TAU); g.fill(); }
  else if (w === 'cleaver') { g.fillStyle = '#5a3a22'; g.fillRect(8, -1, 5, 2); g.fillStyle = '#cdd5da'; g.fillRect(13, -2.6, 10, 4.6); g.fillStyle = '#f4f8f9'; g.fillRect(13, 1.2, 10, 0.8); if (G.player && G.player.blood > 0.1 && G.gore) { g.fillStyle = '#a50e17'; g.fillRect(17, -2.6, 6, 3.6); } }
  else if (w === 'molotov') { g.fillStyle = '#4c8f58'; g.fillRect(9, -1.6, 6, 3.2); g.fillStyle = '#ffb347'; g.fillRect(15, -1, 2.4, 2); }
}
function drawPerson(g, p) {
  g.save(); g.translate(p.x, p.y); g.fillStyle = 'rgba(8,12,18,0.4)'; g.beginPath(); g.ellipse(2, 3, 9 * p.scale, 7 * p.scale, 0, 0, TAU); g.fill();
  g.rotate(p.a); g.scale(p.scale, p.scale);
  const L = p.look, mv = p.sp > 6, sw = mv ? Math.sin(p.ph) : 0, isP = p.kind === 'player', armed = p.weapon !== 'fist' && (isP || p.angry || p.ally || p.aimT > 0 || (p.crook && p.wanted) || ((p.kind === 'cop' || p.kind === 'swat') && G.heat > 1 || p.kind === 'army'));
  if (p.st === 'crawl') { g.fillStyle = L.pants; g.fillRect(-17, -4, 13, 3.4); g.fillRect(-17, 1, 13, 3.4); g.fillStyle = L.top; g.fillRect(-6, -5.5, 11, 11); g.fillStyle = L.skin; g.fillRect(3 + Math.sin(p.ph * 6) * 2, -7, 8, 2.6); g.fillRect(3 - Math.sin(p.ph * 6) * 2, 4.4, 8, 2.6); g.beginPath(); g.arc(8, 0, 4, 0, TAU); g.fill(); g.fillStyle = L.hair; g.beginPath(); g.arc(7.2, 0, 4, 1, TAU - 1); g.fill(); bloodSpots(g, p, 12, 9, 6); g.restore(); return; }
  g.fillStyle = L.pants; g.beginPath(); g.ellipse(sw * 5.5, -3, 4.6, 2.5, 0, 0, TAU); g.ellipse(-sw * 5.5, 3, 4.6, 2.5, 0, 0, TAU); g.fill();
  g.fillStyle = '#101216'; g.beginPath(); g.arc(sw * 5.5 + 3.4, -3, 1.9, 0, TAU); g.arc(-sw * 5.5 + 3.4, 3, 1.9, 0, TAU); g.fill();
  // 腕
  const limb = (x0, y0, x1, y1) => { g.lineCap = 'round'; g.strokeStyle = L.top; g.lineWidth = 3.7; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.fillStyle = L.skin; g.beginPath(); g.arc(x1, y1, 1.9, 0, TAU); g.fill(); };
  g.save(); if (p.swing > 0) g.rotate((p.swing / 0.2 - 0.5) * 2);
  if (armed) { limb(0, 6.4, 9, 1.4); limb(0, -6.4, p.weapon === 'shotgun' || p.weapon === 'smg' || p.weapon === 'rifle' ? 11 : 7, p.weapon === 'cleaver' ? -6 : -0.6); drawGun(g, p.weapon, isP ? G.skins[p.weapon] : p.skin); } else if (p.swing > 0) { limb(0, 6.4, 13, 2); limb(0, -6.4, 5, -5); } else if (p.up || p.fear > 0) { limb(0, 7, 8, 8); limb(0, -7, 8, -8); } else if (p.cuffed) { limb(0, 6, -6, 1); limb(0, -6, -6, -1); g.fillStyle = '#dfe6ea'; g.fillRect(-7.5, -2, 2.4, 4); } else if (p.hail) { limb(0, 7, 13, 6); limb(0, -7, 0, -7.6); } else if (p.st === 'flee') { limb(0, 7, 6, 9); limb(0, -7, 6, -9); } else { limb(0, 7, -sw * 5, 7.6); limb(0, -7, sw * 5, -7.6); }
  g.restore();
  // 胴と頭
  g.fillStyle = L.top; g.beginPath(); g.ellipse(-0.5, 0, isP ? 5.4 + 0.8 * (L.bw || 1) : 4.7, isP ? 8.6 * (L.bw || 1) : 8, 0, 0, TAU); g.fill();
  if (L.band) { g.strokeStyle = L.band; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-3.4, -6.6); g.lineTo(3, 6.6); g.stroke(); }
  if (isP) { g.fillStyle = L.c2 || L.top; g.beginPath(); if (L.hood) g.ellipse(-3.6, 0, 3, 7, 0, 0, TAU); else g.ellipse(4, 0, 1.6, 2.6, 0, 0, TAU); g.fill(); if (L.scarf) { g.strokeStyle = L.scarf; g.lineWidth = 2.3; g.beginPath(); g.arc(0.2, 0, 5, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(-4, 2.6); g.lineTo(-7.4 - Math.sin(p.ph || 0) * 0.8, 4.4); g.stroke(); } }
  if (isP && L.hood) { g.strokeStyle = '#3a3320'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-5, -5); g.lineTo(4, 5.5); g.stroke(); }
  if (p.kind === 'swat') { g.fillStyle = '#3b4148'; g.fillRect(-3.6, -5, 6.6, 10); }
  if (p.kind === 'gang') { g.fillStyle = '#d9f3ee'; g.beginPath(); g.moveTo(-4.6, 0); g.lineTo(-1, -3.4); g.lineTo(-1, 3.4); g.fill(); }
  if (p.kind === 'boss') { g.fillStyle = '#a01e2c'; g.fillRect(2, -1, 3, 2); }
  bloodSpots(g, p, Math.round((isP ? p.blood * 34 : (1 - p.hp / p.maxHp) * 14)), 6, 8.4);
  if (L.hat) { g.fillStyle = L.hat; g.beginPath(); g.arc(0.6, 0, 4.7, 0, TAU); g.fill(); g.fillStyle = p.kind === 'swat' ? '#56707e' : '#0c1226'; g.beginPath(); g.ellipse(4.2, 0, 1.7, 3.5, 0, 0, TAU); g.fill(); if (p.kind === 'cop') { g.fillStyle = '#e4c14a'; g.fillRect(1.6, -0.9, 1.8, 1.8); } }
  else if (isP && !L.hood) Look.head(g, L);
  else if (isP) { g.fillStyle = L.skin; g.beginPath(); g.arc(1.8, 0, 3.8, 0, TAU); g.fill(); g.fillStyle = L.hair; g.beginPath(); g.arc(1.2, 0, 3.5, 0.9, TAU - 0.9); g.fill(); g.fillStyle = L.hood || '#ffd43a'; g.beginPath(); g.arc(-0.4, 0, 4.9, 0.85, TAU - 0.85); g.quadraticCurveTo(-1, 0, 2.8, 3.7); g.fill(); }
  else { g.fillStyle = L.skin; g.beginPath(); g.arc(0.6, 0, 4.3, 0, TAU); g.fill(); g.fillStyle = L.hair; g.beginPath(); g.arc(-0.2, 0, 4.3, 0.95, TAU - 0.95); g.fill(); }
  if (isP && L.badge) { g.fillStyle = '#e4c14a'; g.fillRect(-1.4, -1, 2, 2); }
  if (isP && !p.bare) { const im = Forge.img(G.skins.wear); if (im) g.drawImage(im, -13.5, -13.5, 27, 27); }
  if (L.umb && Sky.wet() && p.st === 'walk' && !p.report) { g.globalAlpha = 0.93; g.fillStyle = L.umb; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.lineTo(2 + Math.cos(a) * 12, Math.sin(a) * 12); } g.fill(); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 0.8; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.moveTo(2, 0); g.lineTo(2 + Math.cos(a) * 12, Math.sin(a) * 12); } g.stroke(); g.globalAlpha = 1; }
  g.restore();
}
function drawCorpse(g, p) {
  const L = p.char ? { skin: '#2a201b', top: '#1b1715', pants: '#151210', hair: '#0f0d0c' } : p.look, q = p.pose, S = p.scale;
  g.save(); g.translate(p.x, p.y); g.rotate(p.lie); g.scale(S, S); g.lineCap = 'round';
  const limb = (x0, y0, a, len, w, c, tip) => { const x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.fillStyle = tip; g.beginPath(); g.arc(x1, y1, w * 0.48, 0, TAU); g.fill(); };
  const stump = (x, y) => { g.fillStyle = '#9c0e17'; g.beginPath(); g.arc(x, y, 2.5, 0, TAU); g.fill(); g.fillStyle = '#efe6d2'; g.beginPath(); g.arc(x, y, 0.95, 0, TAU); g.fill(); };
  limb(-6, -3, Math.PI + q[2], 14, 4.2, L.pants, '#121417'); limb(-6, 3, Math.PI + q[3], 14, 4.2, L.pants, '#121417');
  if (p.miss.armL) stump(4, -6.4); else limb(4, -5, -1.5 + q[0], 11, 3.5, L.top, L.skin);
  if (p.miss.armR) stump(4, 6.4); else limb(4, 5, 1.5 + q[1], 11, 3.5, L.top, L.skin);
  g.fillStyle = L.top; g.beginPath(); g.ellipse(-0.5, 0, 8.6, 5.9, 0, 0, TAU); g.fill();
  if (!p.char) bloodSpots(g, p, 16, 8, 5.5);
  if (p.miss.head) stump(8.6, 0); else { g.fillStyle = L.skin; g.beginPath(); g.arc(11, 0, 4.2, 0, TAU); g.fill(); g.fillStyle = L.hat || L.hair; g.beginPath(); g.arc(11.8, 0, 4.1, -1.8 + q[0], 1.8 + q[0]); g.fill(); }
  g.restore();
}

/* ---------- 車 ---------- */
const rrect = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
function drawSpecial(g, c) {
  const { l, w } = c.T, hl = l / 2, hw = w / 2, col = c.dead ? '#1d1b1a' : c.col; g.save(); g.translate(c.x, c.y);
  if (c.T.boat) {
    g.save(); g.rotate(c.a); g.fillStyle = 'rgba(190,225,232,0.35)'; g.beginPath(); g.ellipse(-3, 0, hl + 6, hw + 5, 0, 0, TAU); g.fill();
    const hull = (k) => { g.beginPath(); g.moveTo(hl * k, 0); g.quadraticCurveTo(hl * 0.55, -hw * k, -hl * 0.2, -hw * k); g.lineTo(-hl * k, -hw * 0.82 * k); g.lineTo(-hl * k, hw * 0.82 * k); g.lineTo(-hl * 0.2, hw * k); g.quadraticCurveTo(hl * 0.55, hw * k, hl * k, 0); g.fill(); };
    g.fillStyle = col; hull(1); g.fillStyle = c.dead ? '#0c0c0c' : c.type === 'speedboat' ? '#ece6d6' : '#9a7b52'; hull(0.8); g.fillStyle = c.dead ? '#222' : c.type === 'boat' ? '#d9e4e6' : '#26343f';
    if (c.type === 'speedboat') { g.fillRect(2, -hw * 0.6, 5, hw * 1.2); g.fillStyle = '#17181b'; g.fillRect(-hl - 3, -4, 9, 8); } else { g.fillRect(-12, -hw * 0.55, 20, hw * 1.1); g.fillStyle = '#20303d'; g.fillRect(4, -hw * 0.45, 4, hw * 0.9); }
    if (c.type === 'pboat' && !c.dead) { g.fillStyle = Math.floor(G.t * 7) % 2 ? '#ff4a4a' : '#7c1a1e'; g.fillRect(-6, -4, 5, 8); } g.restore();
  } else {
    g.save(); g.rotate(c.a); g.fillStyle = 'rgba(6,9,14,0.45)'; g.fillRect(-hl + 3, -hw + 4, l, w);
    if (c.type === 'tank') { g.fillStyle = '#22251d'; g.fillRect(-hl, -hw, l, 9); g.fillRect(-hl, hw - 9, l, 9); g.fillStyle = '#3a3f30'; const s = ((c.x * Math.cos(c.a) + c.y * Math.sin(c.a)) % 7 + 7) % 7; for (let x = -hl - s + 7; x < hl; x += 7) { g.fillRect(x, -hw, 2.5, 9); g.fillRect(x, hw - 9, 2.5, 9); } g.fillStyle = col; g.fillRect(-hl + 3, -hw + 7, l - 6, w - 14); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(-hl + 6, -9, 12, 18); }
    else { g.fillStyle = '#121315'; g.fillRect(-hl, -hw, 17, 7); g.fillRect(-hl, hw - 7, 17, 7); g.fillRect(hl - 10, -hw + 3, 9, 5); g.fillRect(hl - 10, hw - 8, 9, 5); g.fillStyle = col; g.fillRect(-4, -6, hl + 3, 12); g.fillRect(-hl + 4, -8, 18, 16); g.fillStyle = c.dead ? '#111' : '#d9d2bf'; g.fillRect(-hl + 6, -7, 14, 14); }
  if (c.blood > 0 && G.gore) { const R = makeRng(c.seed + 1); for (let i = 0; i < c.blood * 34; i++) { g.fillStyle = BLOOD[i % 4]; g.beginPath(); g.arc(hl - R() * l * 0.4, (R() - 0.5) * w, 0.8 + R() * 2, 0, TAU); g.fill(); } } g.restore();
    if (c.type === 'tank') { const [x, y] = proj(c.x, c.y, 12); g.translate(x - c.x, y - c.y); g.rotate(c.turret === undefined ? c.a : c.turret); g.fillStyle = c.dead ? '#141312' : '#3f4b2a'; g.fillRect(8, -2.6, 46, 5.2); g.fillRect(50, -3.8, 7, 7.6); g.fillStyle = c.dead ? '#1d1b1a' : '#66764a'; g.beginPath(); g.roundRect(-15, -12, 31, 24, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.arc(-3, 3, 4.6, 0, TAU); g.fill(); }
  }
  g.restore();
}
function drawCar(g, c) {
  if (c.T.boat || c.type === 'tank' || c.type === 'tractor') { drawSpecial(g, c); return; }
  const { l, w } = c.T, hl = l / 2, hw = w / 2;
  g.save(); if (c.sunk) g.globalAlpha = clamp(1.4 - c.sunk, 0, 1);
  g.translate(c.x, c.y); g.fillStyle = 'rgba(6,9,14,0.45)'; g.save(); g.translate(3, 4); g.rotate(c.a); rrect(g, -hl, -hw, l, w, 6); g.fill(); g.restore();
  g.rotate(c.a); g.fillStyle = '#0f1114'; for (const [x, y] of [[-0.32, -1], [-0.32, 1], [0.3, -1], [0.3, 1]]) g.fillRect(x * l - 4.5, y * (hw - 1.4) - 1.8, 9, 3.6);
  const body = c.dead ? '#1d1b1a' : c.col; g.fillStyle = body; rrect(g, -hl, -hw + 0.8, l, w - 1.6, c.type === 'truck' || c.type === 'swat' ? 3 : 6); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1; g.stroke();
  const roof = proj(c.x, c.y, 9), s = Math.sin(c.a), k = Math.cos(c.a), dx = (roof[0] - c.x) * k + (roof[1] - c.y) * s, dy = -(roof[0] - c.x) * s + (roof[1] - c.y) * k;
  const glass = c.dead ? '#0b0b0c' : c.glassBlood ? '#5d1119' : '#20303d';
  if (c.type === 'truck' || c.type === 'atruck') {
    g.fillStyle = glass; g.fillRect(hl - 9, -hw + 4, 5, w - 8); g.fillStyle = c.dead ? '#25211f' : c.type === 'atruck' ? '#66724a' : '#c9c4b6'; g.fillRect(-hl + 2 + dx, -hw + dy, l - 27, w); g.strokeStyle = 'rgba(0,0,0,0.3)'; for (let x = -hl + 12; x < hl - 28; x += 11) { g.beginPath(); g.moveTo(x + dx, -hw + dy); g.lineTo(x + dx, hw + dy); g.stroke(); }
  } else {
    const van = c.type === 'van' || c.type === 'swat' || c.type === 'kei' || c.type === 'jeep', a = van ? -hl + 3 : -hl * 0.62, b = van ? hl * 0.52 : hl * 0.36;
    g.fillStyle = glass; rrect(g, a, -hw + 2.6, b - a + 5, w - 5.2, 4); g.fill();
    g.fillStyle = body; rrect(g, a + 4 + dx * 0.5, -hw + 3.8 + dy * 0.5, b - a - 6, w - 7.6, 3); g.fill(); g.fillStyle = 'rgba(255,255,255,0.13)'; g.fillRect(a + 5 + dx * 0.5, -hw + 4.6 + dy * 0.5, b - a - 9, 2.6);
    if (c.type === 'sports') { g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(-hl + 2, -3.4, 7, 2); g.fillRect(-hl + 2, 1.4, 7, 2); g.fillRect(hl - 13, -3.4, 11, 2); g.fillRect(hl - 13, 1.4, 11, 2); g.fillStyle = '#17181b'; g.fillRect(-hl - 1, -hw + 1, 3, w - 2); }
    if (!c.dead && c.type === 'taxi') { g.fillStyle = '#ffe9a0'; g.fillRect(-3 + dx, -4 + dy, 5, 8); }
    if (!c.dead && c.type === 'police') { g.fillStyle = '#15171a'; g.fillRect(hl - 12, -hw + 1.6, 9, w - 3.2); g.fillRect(-hl + 2, -hw + 1.6, 6, w - 3.2); }
    if (!c.dead && (c.type === 'police' || c.type === 'swat')) { const f = (c.siren || c.lampOnly) && Math.floor(G.t * 7) % 2; g.fillStyle = f ? '#ff4a4a' : '#7c1a1e'; g.fillRect(-3 + dx, -7 + dy, 4, 6); g.fillStyle = (c.siren || c.lampOnly) && !f ? '#ff4a4a' : '#7c1a1e'; g.fillRect(-3 + dx, 1 + dy, 4, 6); }
  }
  if (!c.dead) {
    const lit = c.driver; g.fillStyle = lit ? '#fff4cf' : '#8d8b80'; g.fillRect(hl - 3, -hw + 2.4, 2.6, 4.4); g.fillRect(hl - 3, hw - 6.8, 2.6, 4.4);
    g.fillStyle = lit && c.thr < 0 ? '#ff3b30' : '#8c1b1b'; g.fillRect(-hl + 0.4, -hw + 2.2, 2.2, 4.6); g.fillRect(-hl + 0.4, hw - 6.8, 2.2, 4.6);
    const dm = 1 - c.hp / c.T.hp; if (dm > 0.15) { const R = makeRng(c.seed); g.strokeStyle = 'rgba(15,15,17,0.6)'; g.lineWidth = 1.3; for (let i = 0; i < dm * 13; i++) { const x = (R() - 0.5) * l * 0.94, y = (R() < 0.5 ? -1 : 1) * hw * (0.55 + R() * 0.4); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 11, y + (R() - 0.5) * 5); g.stroke(); } }
  }
  if (c.sig && c.ai === 'traffic' && !c.dead && G.t % 0.8 < 0.4) { g.fillStyle = '#ffa52a'; for (const k of [-1, 1]) g.fillRect(k * (c.T.l / 2 - 3) - 2, c.sig * (c.T.w / 2 - 2.5) - 2, 4, 4); }
  if (c.broken) { g.fillStyle = '#0b0e13'; g.fillRect(-5, -c.T.w / 2 + 0.5, 13, 3.6); g.fillStyle = '#d6eef2'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-5 + i * 2.6, -c.T.w / 2 + 0.5); g.lineTo(-3.7 + i * 2.6, -c.T.w / 2 + 2.8); g.lineTo(-2.4 + i * 2.6, -c.T.w / 2 + 0.5); g.fill(); } }
  if (c.blood > 0 && G.gore) { const R = makeRng(c.seed + 1); g.globalAlpha = 0.88; for (let i = 0; i < c.blood * 40; i++) { g.fillStyle = BLOOD[i % 4]; const x = hl - R() * R() * l * 0.55, y = (R() - 0.5) * (w - 2), q = 0.8 + R() * 2.3; g.beginPath(); g.ellipse(x, y, q * 1.6, q * 0.8, 0, 0, TAU); g.fill(); } }
  g.restore();
}

/* ---------- 建物 ---------- */
const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16); return `rgb(${clamp((n >> 16) * f, 0, 255) | 0},${clamp(((n >> 8) & 255) * f, 0, 255) | 0},${clamp((n & 255) * f, 0, 255) | 0})`; };
function drawSolid(g, s) {
  const { x, y, w, h, z } = s, A = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], B = A.map((p) => proj(p[0], p[1], z)), C = G.cam;
  const col = s.col || '#7b7f84'; s.pc = s.pc || [0.42, 0.55, 0.68, 0.5, 0.9].map((f) => shade(col, f));
  const faces = []; if (C.y < y) faces.push([0, 1, 0]); if (C.x > x + w) faces.push([1, 2, 1]); if (C.y > y + h) faces.push([2, 3, 2]); if (C.x < x) faces.push([3, 0, 3]);
  for (const [a, b, i] of faces) {
    g.fillStyle = s.pc[i]; g.beginPath(); g.moveTo(...A[a]); g.lineTo(...A[b]); g.lineTo(...B[b]); g.lineTo(...B[a]); g.fill();
    if (s.kind === 'box') { g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1; g.beginPath(); for (let t = 0.1; t < 1; t += 0.1) { g.moveTo(lerp(A[a][0], A[b][0], t), lerp(A[a][1], A[b][1], t)); g.lineTo(lerp(B[a][0], B[b][0], t), lerp(B[a][1], B[b][1], t)); } g.stroke(); }
    if (s.kind === 'train') { const P = (u, v) => proj(lerp(A[a][0], A[b][0], u), lerp(A[a][1], A[b][1], u), z * v), q = (u0, u1, v0, v1, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(...P(u0, v0)); g.lineTo(...P(u1, v0)); g.lineTo(...P(u1, v1)); g.lineTo(...P(u0, v1)); g.fill(); }; q(0, 1, 0.12, 0.4, s.band); if (A[a][1] === A[b][1]) for (let k = 0; k < 7; k++) q(0.05 + k * 0.133, 0.15 + k * 0.133, 0.48, 0.88, '#ffe3a0'); else q(0.12, 0.88, 0.48, 0.88, '#20303d'); }
    if (s.kind !== 'bldg') continue;
    const len = hyp(A[b][0] - A[a][0], A[b][1] - A[a][1]), nc = Math.max(1, Math.floor(len / 24)), nf = Math.max(1, Math.floor(z / 19));
    const P = (u, v) => { const X = lerp(A[a][0], A[b][0], u), Y = lerp(A[a][1], A[b][1], u); return proj(X, Y, z * v); };
    for (const lit of [0, 1]) {
      g.fillStyle = lit ? (s.dist === 'office' ? '#bfe3e8' : '#ffd58a') : 'rgba(12,18,28,0.75)'; g.beginPath();
      for (let f = 0; f < nf; f++) for (let c = 0; c < nc; c++) { const r = ((s.seed + i * 131 + f * 37 + c * 71) * 2654435761 >>> 0) % 100; if ((r < 34 ? 1 : 0) !== lit) continue; const u0 = (c + 0.24) / nc, u1 = (c + 0.76) / nc, v0 = (f + 0.28) / nf, v1 = (f + 0.78) / nf, p = [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)]; g.moveTo(...p[0]); g.lineTo(...p[1]); g.lineTo(...p[2]); g.lineTo(...p[3]); g.closePath(); }
      g.fill();
    }
  }
  const X = B[0][0], Y = B[0][1], rw = B[1][0] - X, rh = B[2][1] - Y; g.fillStyle = s.pc[4]; g.fillRect(X, Y, rw, rh);
  if (s.kind === 'bldg') {
    const R = makeRng(s.seed), k = rw / w;
    if (s.dist === 'home') { const hz = w > h; g.fillStyle = 'rgba(0,0,0,0.22)'; hz ? g.fillRect(X, Y + rh / 2, rw, rh / 2) : g.fillRect(X + rw / 2, Y, rw / 2, rh); g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 1; g.beginPath(); if (hz) for (let q = X + 7; q < X + rw; q += 8) { g.moveTo(q, Y); g.lineTo(q, Y + rh); } else for (let q = Y + 7; q < Y + rh; q += 8) { g.moveTo(X, q); g.lineTo(X + rw, q); } g.stroke(); g.fillStyle = 'rgba(255,255,255,0.25)'; hz ? g.fillRect(X, Y + rh / 2 - 1.5, rw, 3) : g.fillRect(X + rw / 2 - 1.5, Y, 3, rh); }
    else {
      g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(X + 5, Y + 5, rw - 10, rh - 10); g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 2; g.strokeRect(X + 1.5, Y + 1.5, rw - 3, rh - 3);
      const n = 2 + Math.floor(w * h / 9000); for (let i = 0; i < n; i++) { const a = X + 14 + R() * (rw - 48), b = Y + 14 + R() * (rh - 44), q = R(); if (q < 0.55) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(a + 2, b + 3, 21 * k, 15 * k); g.fillStyle = '#9aa2a8'; g.fillRect(a, b, 21 * k, 15 * k); g.fillStyle = '#4c545b'; g.beginPath(); g.arc(a + 7 * k, b + 7.5 * k, 5 * k, 0, TAU); g.fill(); } else if (q < 0.8) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.arc(a + 13, b + 14, 11, 0, TAU); g.fill(); g.fillStyle = '#7e6a55'; g.beginPath(); g.arc(a + 11, b + 11, 11, 0, TAU); g.fill(); g.fillStyle = '#94806a'; g.beginPath(); g.arc(a + 10, b + 10, 7, 0, TAU); g.fill(); } else { g.fillStyle = '#5c646b'; g.fillRect(a, b, 30 * k, 22 * k); g.fillStyle = '#ffd58a'; g.fillRect(a + 4, b + 4, 5, 9); } }
    }
  } else if (s.kind === 'train') { g.fillStyle = s.band; g.fillRect(X, Y, rw, 4); g.fillRect(X, Y + rh - 4, rw, 4); g.fillStyle = '#8f979b'; for (const k of [0.16, 0.6]) g.fillRect(X + rw * k, Y + rh * 0.28, rw * 0.22, rh * 0.44); }
  else if (s.kind === 'box') { g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 1; g.beginPath(); for (let q = X + 8; q < X + rw; q += 9) { g.moveTo(q, Y); g.lineTo(q, Y + rh); } g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.22)'; g.strokeRect(X + 1, Y + 1, rw - 2, rh - 2); }
  else if (s.kind === 'stall') { g.fillStyle = 'rgba(255,255,255,0.45)'; for (let q = X; q < X + rw; q += 16) g.fillRect(q, Y, 8, rh); }
  if (Sky.depth > 0.03 && !G.room && s.kind !== 'rail') { g.fillStyle = `rgba(244,248,253,${0.78 * Sky.depth})`; g.fillRect(X + 3, Y + 3, rw - 6, rh - 6); }
  s.roof = [X, Y, rw, rh];
}

/* ---------- 光 ---------- */
const glowC = new Map();
function glow(col) { let c = glowC.get(col); if (!c) { c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, col); q.addColorStop(0.35, col + '88'); q.addColorStop(1, col + '00'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); glowC.set(col, c); } return c; }
const beam = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 160; const g = c.getContext('2d'), q = g.createRadialGradient(0, 80, 6, 0, 80, 250); q.addColorStop(0, 'rgba(255,240,205,0.95)'); q.addColorStop(1, 'rgba(255,240,205,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(0, 74); g.lineTo(256, 4); g.lineTo(256, 156); g.lineTo(0, 86); g.fill(); return c; })();
const signC = new Map();
function signSprite(n) {
  const k = n.text + n.col; let c = signC.get(k); if (c) return c;
  c = document.createElement('canvas'); const ch = [...n.text], S = 34; c.width = 84; c.height = ch.length * S + 50; const g = c.getContext('2d');
  g.shadowColor = n.col; g.shadowBlur = 16; g.strokeStyle = n.col; g.lineWidth = 4; g.fillStyle = 'rgba(14,10,22,0.88)'; g.beginPath(); g.roundRect(20, 18, 44, ch.length * S + 14, 7); g.fill(); g.stroke();
  g.font = `900 28px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; ch.forEach((t, i) => { g.save(); g.translate(42, 25 + S * (i + 0.5)); if (t === 'ー') g.rotate(Math.PI / 2); g.fillText(t, 0, 0); g.shadowBlur = 5; g.fillText(t, 0, 0); g.restore(); }); signC.set(k, c); return c;
}

/* ---------- 1 コマ ---------- */
const drops = Array.from({ length: 170 }, () => ({ x: Math.random(), y: Math.random(), d: Math.random() }));
const splashes = [];
function render(dt) {
  const g = cx2, C = G.cam, Z = C.z, sk = G.shake, ox = rand(-sk, sk) * 0.6, oy = rand(-sk, sk) * 0.6, v = view(), p = G.player;
  const world = (c, s) => c.setTransform(Z * s, 0, 0, Z * s, (VW / 2 - C.x * Z + ox) * s, (VH / 2 - C.y * Z + oy) * s);
  world(g, DPR); const RM = G.room && G.room.R;
  if (RM) { g.fillStyle = '#07080b'; g.fillRect(v.x0 - 40, v.y0 - 40, v.x1 - v.x0 + 80, v.y1 - v.y0 + 80); g.fillStyle = RM.floor; g.fillRect(RM.x, RM.y, RM.w, RM.h); g.strokeStyle = 'rgba(0,0,0,0.13)'; g.lineWidth = 1; g.beginPath(); if (RM.type === 'mart') for (let q = 40; q < RM.w; q += 40) { g.moveTo(RM.x + q, RM.y); g.lineTo(RM.x + q, RM.y + RM.h); } for (let q = 20; q < RM.h; q += RM.type === 'mart' ? 40 : 20) { g.moveTo(RM.x, RM.y + q); g.lineTo(RM.x + RM.w, RM.y + q); } g.stroke(); g.fillStyle = '#8a2f2f'; g.fillRect(RM.door.x - 26, RM.door.y - 4, 52, 20); g.fillStyle = '#f4e9d0'; g.font = `900 11px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('出口', RM.door.x, RM.door.y + 6); if (RM.counter) { g.strokeStyle = '#f2c21a'; g.lineWidth = 2; g.setLineDash([5, 4]); g.strokeRect(RM.counter.x - 15, RM.counter.y - 26, 30, 52); g.setLineDash([]); } }
  else for (let a = Math.floor(v.x0 / DC); a <= Math.floor(v.x1 / DC); a++) for (let b = Math.floor(v.y0 / DC); b <= Math.floor(v.y1 / DC); b++) { g.drawImage(groundChunk(a, b), a * DC, b * DC, DC + 0.4, DC + 0.4); const d = Decals.chunk(a, b); if (d) g.drawImage(d.cv, a * DC, b * DC); }
  if (!RM) { drawPuddles(g, v); Sky.ground(g); }
  G.pools.forEach((q) => drawPool(g, q));
  // 店の目印
  for (const q of World.pois) if (inV(v, q.x, q.y, 40)) { const r = 13 + Math.sin(G.t * 3) * 1.5; g.strokeStyle = q.col; g.lineWidth = 2.5; g.beginPath(); g.arc(q.x, q.y, r, 0, TAU); g.stroke(); g.fillStyle = 'rgba(12,14,20,0.8)'; g.beginPath(); g.arc(q.x, q.y, 10.5, 0, TAU); g.fill(); g.fillStyle = q.col; g.font = `900 13px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(q.icon, q.x, q.y + 0.5); }
  Occult.ground(g); Missions.drawGround(g);
  for (const q of G.peds) if (q.dead && !q.gone && inV(v, q.x, q.y, 30)) drawCorpse(g, q);
  for (const q of G.pickups) { const b = Math.sin(G.t * 4 + q.x) * 1.5; g.save(); g.translate(q.x, q.y + b); if (q.t === 'cash') { g.fillStyle = '#7dbb7f'; g.fillRect(-6, -3.5, 12, 7); g.fillStyle = '#e8f3dc'; g.beginPath(); g.arc(0, 0, 2.2, 0, TAU); g.fill(); } else if (q.t === 'ammo') { g.fillStyle = '#d9a441'; g.fillRect(-5, -4, 10, 8); g.fillStyle = '#5d2f16'; g.fillRect(-5, -1, 10, 2); } else { g.fillStyle = '#7a1f2b'; g.fillRect(-6, -8, 12, 16); g.fillStyle = '#efe6d2'; g.fillRect(-3.5, -5, 7, 4); } g.restore(); }
  G.gibs.forEach((b) => drawGib(g, b));
  // 敵・警官・店員が見ている範囲
  if (p && G.mode === 'play') for (const q of G.peds) if (!q.dead && !q.asleep && !q.cuffed && ((q.foe && !q.angry) || (q.kind === 'army' && !q.angry) || q.clerk || q.resident || (isLaw(q) && G.heat > 0)) && distTo(q, p) < 420) { const r = isLaw(q) && G.heat > 0 ? 260 : 230, z = g.createRadialGradient(q.x, q.y, 8, q.x, q.y, r), c = q.spotT > 0 || q.alert > 0.05 ? '255,90,60' : '255,236,170'; z.addColorStop(0, `rgba(${c},0.34)`); z.addColorStop(1, `rgba(${c},0)`); g.fillStyle = z; g.beginPath(); g.moveTo(q.x, q.y); for (let k = -8; k <= 8; k++) { const a = q.a + k / 8 * FOV; let d = 14; while (d < r && !solidAt(q.x + Math.cos(a) * d, q.y + Math.sin(a) * d, 20)) d += 12; g.lineTo(q.x + Math.cos(a) * d, q.y + Math.sin(a) * d); } g.fill(); }
  if (G.fish && p && G.fish.ok) { const f = G.fish, x = p.x + Math.cos(f.a) * f.d, y = p.y + Math.sin(f.a) * f.d + (f.st ? Math.sin(G.t * 40) * 3 : Math.sin(G.t * 2)); g.strokeStyle = 'rgba(240,240,240,0.7)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(p.x + Math.cos(f.a) * 22, p.y + Math.sin(f.a) * 22); g.lineTo(x, y); g.stroke(); g.strokeStyle = '#6e4527'; g.lineWidth = 2; g.beginPath(); g.moveTo(p.x + Math.cos(f.a) * 7, p.y + Math.sin(f.a) * 7); g.lineTo(p.x + Math.cos(f.a) * 24, p.y + Math.sin(f.a) * 24); g.stroke(); g.fillStyle = f.st ? '#ff4a45' : '#fff'; g.beginPath(); g.arc(x, y, 3.4, 0, TAU); g.fill(); }
  for (const q of G.peds) if (!q.dead && !(q === p && (p.car || p.train)) && inV(v, q.x, q.y, 30)) drawPerson(g, q);
  for (const c of G.cars) if (inV(v, c.x, c.y, 60)) drawCar(g, c);
  for (const q of G.parts) {
    if (q.t === 'blood') { g.fillStyle = q.c; g.beginPath(); g.arc(q.x, q.y - q.z * 0.5, q.r, 0, TAU); g.fill(); }
    else if (q.t === 'shell') { g.fillStyle = q.c; g.fillRect(q.x - 1, q.y - 0.6, 2.4, 1.2); }
    else if (q.t === 'puff') { g.globalAlpha = clamp(q.life / q.max, 0, 1) * 0.6; g.fillStyle = q.c; g.beginPath(); g.arc(q.x, q.y, q.r * (1.9 - q.life / q.max), 0, TAU); g.fill(); g.globalAlpha = 1; }
  }
  for (const n of World.nodes) if (n.lights && inV(v, n.x, n.y, 90)) for (const [a, b, k] of [[-62, -62, 'h'], [62, 62, 'h'], [62, -62, 'v'], [-62, 62, 'v']]) { g.fillStyle = '#23272c'; g.fillRect(n.x + a - 4, n.y + b - 4, 8, 8); }
  // 木と建物。画面の外側から順に描く
  const S = [], seen = new Set(), M = 60;
  for (let a = Math.floor((v.x0 - M) / GC); a <= Math.floor((v.x1 + M) / GC); a++) for (let b = Math.floor((v.y0 - M) / GC); b <= Math.floor((v.y1 + M) / GC); b++) for (const s of World.grid.get(a + b * 1000) || EMPTY) if (!seen.has(s)) { seen.add(s); if (RM && (s.x < RM.x || s.x > RM.x + RM.w || s.y < RM.y || s.y > RM.y + RM.h)) continue; const qx = clamp(C.x, s.x, s.x + s.w), qy = clamp(C.y, s.y, s.y + s.h); S.push([hyp(qx - C.x, qy - C.y), s]); }
  for (const s of Trains.solids()) if (inV(v, s.x + 52, s.y, 110)) S.push([hyp(clamp(C.x, s.x, s.x + s.w) - C.x, s.y + 15 - C.y), s]);
  for (const t of World.trees) if (inV(v, t.x, t.y, 60)) S.push([hyp(t.x - C.x, t.y - C.y) + (p && !p.car && hyp(t.x - p.x, t.y - p.y) < t.r + 8 ? 1e5 : 0), null, t]);
  S.sort((a, b) => b[0] - a[0]);
  for (const [, s, t] of S) { if (s) { if (s.kind !== 'trunk') drawSolid(g, s); } else { const [x, y] = proj(t.x, t.y, 26), sw = Math.sin(G.t * 1.3 + t.x) * 1.4, under = p && hyp(t.x - p.x, t.y - p.y) < t.r + 8; g.globalAlpha = under ? 0.45 : 0.96; const c = Sky.depth > 0.35 ? [LEAF[3][t.c][0], '#c9d4de', '#f4f8fc'] : LEAF[Sky.season][t.c]; for (let i = 0; i < 3; i++) { g.fillStyle = c[i]; g.beginPath(); for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + t.x, r = t.r * (1 - i * 0.28) * (0.9 + 0.16 * Math.sin(k * 4 + t.y)); g.lineTo(x + sw * (i + 1) - i * 2 + Math.cos(a) * r, y - i * 2 + Math.sin(a) * r); } g.fill(); } g.globalAlpha = 1; } }

  // 棚の品物。手に持っている品物
  if (G.room) for (const s of G.room.slots) if (s.id) { const it = s.id === 'cash' ? { c: '#7dbb7f' } : itemOf(s.id), [x, y] = proj(s.x, s.y, G.room.type === 'house' ? 14 : 25); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x - 6, y - 4, 14, 11); g.fillStyle = it.c; g.fillRect(x - 7, y - 6, 14, 11); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x - 7, y - 6, 14, 3); if (it.gun) { g.fillStyle = '#ece6d6'; g.fillRect(x - 4.5, y - 1, 9, 2); } }
  if (G.hold.length && p) G.hold.forEach((id, i) => { g.fillStyle = itemOf(id).c; g.fillRect(p.x + Math.cos(p.a) * 11 - 4 + (i % 2) * 5, p.y + Math.sin(p.a) * 11 - 4 - Math.floor(i / 2) * 4, 7, 6); });
  // 夜の光
  const L = lx; L.setTransform(1, 0, 0, 1, 0, 0); L.globalCompositeOperation = 'source-over'; const wild = clamp(Math.max((C.x - 5700) / 500, (C.y - H + 100) / 300, -C.y / 300), 0, 1), N = RM ? 1 : Sky.n;   // 街灯の少ない田舎と海は、全体を少し明るくする
  L.fillStyle = RM ? (RM.type === 'ruin' ? '#7f86a6' : RM.type === 'house' || RM.type === 'apart' ? '#8a90ae' : '#efe6d6') : Sky.amb(wild); L.fillRect(0, 0, lightCv.width, lightCv.height); world(L, LS); L.globalCompositeOperation = 'lighter';
  const gl = (x, y, r, col, a = 1) => { if (!inV(v, x, y, r)) return; L.globalAlpha = a; L.drawImage(glow(col), x - r, y - r, r * 2, r * 2); };
  if (N > 0.05) for (const q of World.lamps) gl(q.x, q.y, 125, '#ffcf8a', 0.75 * N);
  for (const n of World.neons) if (!(n.fl && Math.sin(G.t * 23 + n.x) > 0.4)) gl(n.x, n.y, 120, n.col, 0.8 * N);
  for (const q of World.pois) gl(q.x, q.y, 80, q.col, 0.7 * N);
  for (const f of G.fires) gl(f.x, f.y, f.r * 4, '#ff8a2a', 0.6 + Math.random() * 0.2);
  for (const q of G.parts) { if (q.t === 'flash') gl(q.x, q.y, 110, '#ffdf9a', 1); else if (q.t === 'boom') gl(q.x, q.y, 330, '#ffb255', q.life / q.max); else if (q.t === 'fire') gl(q.x, q.y, q.r * 3, '#ff8a2a', 0.35); }
  for (const c of G.cars) if (inV(v, c.x, c.y, 260)) {
    if (c.driver && !c.dead && !c.sunk) { L.save(); L.translate(c.x, c.y); L.rotate(c.a); L.globalAlpha = 0.85 * N; L.drawImage(beam, c.T.l / 2 - 2, -80, 215, 160); L.restore(); const b = toWorld(c, -c.T.l / 2, 0); gl(b.x, b.y, c.thr < 0 ? 52 : 28, '#ff3a30', 0.8); }
    if ((c.siren || c.lampOnly) && !c.dead) gl(c.x, c.y, 185, '#ff2f3a', 0.45 + 0.45 * Math.sin(G.t * 14)); if (c.dead && (c.deadT || 0) < 9) gl(c.x, c.y, 110, '#ff8a2a', 0.7);
  }
  Occult.lights(gl);
  if (p && !p.car) gl(p.x, p.y, 105, '#b9c4e0', 0.55 * N);
  L.globalCompositeOperation = 'source-over'; L.globalAlpha = 1; for (const [, s] of S) if (s && s.roof && s.kind !== 'rail') { const D = Math.round(lerp(238 - 40 * Sky.cloud, 0, N)); L.fillStyle = RM ? 'rgba(230,220,205,0.6)' : s.kind === 'bldg' ? `rgb(${Math.max(135, D)},${Math.max(147, D)},${Math.max(184, D)})` : N > 0.5 ? 'rgba(86,98,138,0.6)' : `rgba(${D},${D},${D},0.6)`; L.fillRect(...s.roof); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.imageSmoothingEnabled = true; g.drawImage(lightCv, 0, 0, cv.width, cv.height);

  // 自分で光るもの
  world(g, DPR); g.globalCompositeOperation = 'lighter'; const roofs = S.filter((q) => q[1] && q[1].kind === 'bldg').map((q) => q[1]);
  const hid = (x, y, own) => roofs.some((s) => s !== own && s.roof && x > s.roof[0] && x < s.roof[0] + s.roof[2] && y > s.roof[1] && y < s.roof[1] + s.roof[3]);
  const gg = (x, y, r, c, a) => { g.globalAlpha = a; g.drawImage(glow(c), x - r, y - r, r * 2, r * 2); };
  if (N > 0.15) for (const q of World.lamps) if (inV(v, q.x, q.y, 20)) { const [x, y] = proj(q.x, q.y, 26); if (!hid(x, y)) { gg(x, y, 13, '#ffdf9f', 0.95); gg(x, y, 34, '#ffcf8a', 0.28); } }
  for (const n of World.nodes) if (n.lights && inV(v, n.x, n.y, 90)) { const s = lightOf(n), q = lightOf({ phase: n.phase + 1.5 }); for (const [a, b, k] of [[-62, -62, 'h'], [62, 62, 'h'], [62, -62, 'v'], [-62, 62, 'v']]) if (!hid(n.x + a, n.y + b)) gg(n.x + a, n.y + b, 11, s === k ? '#3dffb0' : s === null && q !== k ? '#ffd23a' : '#ff4038', 1); }
  for (const f of G.fires) { gg(f.x, f.y, f.r * (1.1 + Math.sin(G.t * 17 + f.x) * 0.16), '#ff9a30', 0.75); gg(f.x, f.y, f.r * 0.6, '#ffe58a', 0.7); }
  for (const q of G.parts) {
    if (q.t === 'fire') gg(q.x, q.y, q.r * 1.5, q.life / q.max > 0.5 ? '#ffc04a' : '#ff5a22', clamp(q.life / q.max, 0, 1) * 0.8);
    else if (q.t === 'spark') { g.globalAlpha = 0.9; g.strokeStyle = q.c; g.lineWidth = 1.2; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x - q.vx * 0.025, q.y - q.vy * 0.025); g.stroke(); }
    else if (q.t === 'flash') { g.globalAlpha = 1; g.fillStyle = q.c; g.save(); g.translate(q.x, q.y); g.rotate(q.a); g.beginPath(); g.moveTo(-3, -2.5); g.lineTo(q.r, -q.r * 0.3); g.lineTo(q.r * 0.6, 0); g.lineTo(q.r * 1.4, 0); g.lineTo(q.r * 0.6, q.r * 0.2); g.lineTo(q.r, q.r * 0.35); g.lineTo(-3, 2.5); g.fill(); g.restore(); }
    else if (q.t === 'boom') { const k = 1 - q.life / q.max; gg(q.x, q.y, q.r * (0.5 + k), '#ffd27a', 1 - k); }
  }
  g.globalAlpha = 0.85; g.strokeStyle = '#ffe9b0'; g.lineWidth = 1.5; g.beginPath(); for (const b of G.bullets) if (b.t === 'b' && !b.ray) { g.moveTo(b.x, b.y); g.lineTo(b.x - b.vx * 0.016, b.y - b.vy * 0.016); } g.stroke();
  for (const b of G.bullets) if (b.t === 'shell') gg(b.x, b.y, 14, '#ffc96a', 1);
  for (const b of G.bullets) if (b.t === 'molotov') { const q = Math.sin(b.life / b.max * Math.PI); gg(b.x, b.y - q * 26, 11 + q * 5, '#ffb347', 1); }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  for (const n of World.neons) { if (!inV(v, n.x, n.y, 70)) continue; const [x, y] = proj(n.x, n.y, n.z); if (hid(x, y, n.owner)) continue; const s = signSprite(n), k = 0.36; g.globalAlpha = n.fl && Math.sin(G.t * 23 + n.x) > 0.4 ? 0.3 : 1; g.drawImage(s, x - s.width * k / 2, y - s.height * k / 2, s.width * k, s.height * k); }
  g.globalAlpha = 1;
  // 通報中の目撃者・標的・体力
  for (const q of G.peds) {
    if (q.dead || !inV(v, q.x, q.y, 20)) continue;
    if (q.report) { const r = 1 - q.report.t / 6.5; g.fillStyle = 'rgba(14,16,22,0.88)'; g.beginPath(); g.arc(q.x, q.y - 22, 9, 0, TAU); g.fill(); g.strokeStyle = '#ff5a4a'; g.lineWidth = 2.4; g.beginPath(); g.arc(q.x, q.y - 22, 9, -Math.PI / 2, -Math.PI / 2 + r * TAU); g.stroke(); g.fillStyle = '#fff'; g.fillRect(q.x - 2.6, q.y - 27, 5.2, 10); g.fillStyle = '#2f6f82'; g.fillRect(q.x - 1.7, q.y - 25.6, 3.4, 5.4); }
    if (q.alert > 0.05 && !q.angry && !q.ally) { g.font = `900 15px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 3; g.strokeStyle = '#0d1016'; g.fillStyle = q.alert > 0.6 ? '#ff5a4a' : '#ffd23a'; g.strokeText('？', q.x, q.y - 22); g.fillText('？', q.x, q.y - 22); }
    if (q.asleep) { g.font = `900 11px ${FONT}`; g.fillStyle = '#cfd8ff'; g.fillText('zzz', q.x + 12, q.y - 14 - Math.sin(G.t * 2) * 2); }
    if (q.hail) { g.fillStyle = '#7dff6a'; g.beginPath(); g.arc(q.x, q.y - 20, 4, 0, TAU); g.fill(); }
    if (q.wanted && !q.cuffed) { g.fillStyle = '#ff9a3a'; g.strokeStyle = '#0d1016'; g.lineWidth = 1.5; const y = q.y - 20 - Math.sin(G.t * 6) * 2; g.beginPath(); g.moveTo(q.x, y + 6); g.lineTo(q.x - 6, y - 4); g.lineTo(q.x + 6, y - 4); g.closePath(); g.stroke(); g.fill(); }
    if (q.ally) { g.fillStyle = 'rgba(10,12,16,0.8)'; g.fillRect(q.x - 10, q.y - 18, 20, 3.4); g.fillStyle = '#7dff6a'; g.fillRect(q.x - 9.4, q.y - 17.4, 18.8 * clamp(q.hp / q.maxHp, 0, 1), 2.2); }
    if (q.foe && q.hp < q.maxHp) { const w = q.kind === 'boss' ? 44 : 20; g.fillStyle = 'rgba(10,12,16,0.8)'; g.fillRect(q.x - w / 2, q.y - 18 * q.scale, w, 3.4); g.fillStyle = '#ff5a4a'; g.fillRect(q.x - w / 2 + 0.6, q.y - 18 * q.scale + 0.6, (w - 1.2) * q.hp / q.maxHp, 2.2); }
  }
  if (G.aiming && p) { const o = p.car || p, a = G.aimA; let d = 20; while (d < 520 && !solidAt(o.x + Math.cos(a) * d, o.y + Math.sin(a) * d, 16)) d += 12; const q = g.createLinearGradient(o.x, o.y, o.x + Math.cos(a) * d, o.y + Math.sin(a) * d); q.addColorStop(0, 'rgba(255,70,60,0.75)'); q.addColorStop(1, 'rgba(255,70,60,0.08)'); g.strokeStyle = q; g.lineWidth = 1.3; g.beginPath(); g.moveTo(o.x + Math.cos(a) * 22, o.y + Math.sin(a) * 22); g.lineTo(o.x + Math.cos(a) * d, o.y + Math.sin(a) * d); g.stroke(); }
  if (p && p.train) { g.fillStyle = '#f2c21a'; g.strokeStyle = '#0d1016'; g.lineWidth = 1.5; const y = p.y - 34 - Math.sin(G.t * 4) * 3; g.beginPath(); g.moveTo(p.x, y + 10); g.lineTo(p.x - 8, y - 3); g.lineTo(p.x + 8, y - 3); g.closePath(); g.stroke(); g.fill(); }
  if (G.act && p) { const k = G.act.t / G.act.max; g.lineWidth = 4; g.strokeStyle = 'rgba(13,16,22,0.85)'; g.beginPath(); g.arc(p.x, p.y - 26, 9, 0, TAU); g.stroke(); g.strokeStyle = '#f2c21a'; g.beginPath(); g.arc(p.x, p.y - 26, 9, -Math.PI / 2, -Math.PI / 2 + k * TAU); g.stroke(); }
  if (G.mode !== 'movie') Missions.drawTop(g); Occult.draw(g);

  // 雨と血の縁
  g.setTransform(DPR, 0, 0, DPR, 0, 0); g.strokeStyle = 'rgba(200,220,240,0.32)'; g.lineWidth = 1.1; g.beginPath();
  if (!RM && Sky.rain > 0.03) for (let i = 0, n = drops.length * Math.min(1, Sky.rain); i < n; i++) { const d = drops[i]; d.d += dt * 2.4 * G.ts; if (d.d > 1) { splashes.push({ x: d.x, y: d.y, t: 0 }); d.d = 0; d.x = Math.random(); d.y = Math.random(); } const x = d.x * VW, y = d.y * VH, dx = x - VW / 2 + 60, dy = y - VH / 2 - 130, k = (1 - d.d) * 0.5, k2 = k + 0.05; g.moveTo(x + dx * k, y + dy * k); g.lineTo(x + dx * k2, y + dy * k2); } g.stroke();
  if (RM) splashes.length = 0; g.lineWidth = 1; for (const s of splashes) { s.t += dt * 4; g.strokeStyle = `rgba(205,225,240,${0.35 * (1 - s.t)})`; g.beginPath(); g.ellipse(s.x * VW, s.y * VH, 1 + s.t * 6, 1 + s.t * 5, 0, 0, TAU); g.stroke(); } while (splashes.length && splashes[0].t >= 1) splashes.shift();
  const vg = g.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.42, VW / 2, VH / 2, hyp(VW, VH) * 0.56), hu = G.hurt; vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(${Math.round(8 + hu * 130)},${Math.round(10 - hu * 8)},${Math.round(24 - hu * 14)},${lerp(0.2, 0.55, N) + hu * 0.3})`); g.fillStyle = vg; g.fillRect(0, 0, VW, VH); if (!RM) Sky.fall(g, dt);
  Occult.bars(g);
  if (G.mode === 'play' && !Input.touch) { const x = Input.mx, y = Input.my; g.strokeStyle = '#f2c21a'; g.lineWidth = 2; g.beginPath(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(x + a * 5, y + b * 5); g.lineTo(x + a * 12, y + b * 12); } g.stroke(); g.fillStyle = '#fff'; g.fillRect(x - 1, y - 1, 2, 2); }
}
