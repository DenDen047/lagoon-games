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
    g.fillStyle = '#8b9098'; g.fillRect(b.x, b.y, b.w, b.h);
    if (detail) { g.strokeStyle = 'rgba(40,46,54,0.28)'; g.lineWidth = 1; g.beginPath(); for (let x = b.x + 14; x < b.x + b.w; x += 14) { g.moveTo(x, b.y); g.lineTo(x, b.y + SW); g.moveTo(x, b.y + b.h - SW); g.lineTo(x, b.y + b.h); } for (let y = b.y + 14; y < b.y + b.h; y += 14) { g.moveTo(b.x, y); g.lineTo(b.x + SW, y); g.moveTo(b.x + b.w - SW, y); g.lineTo(b.x + b.w, y); } g.stroke(); g.strokeStyle = '#b3b7bb'; g.lineWidth = 2.5; g.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2); }
    g.fillStyle = b.kind === 'home' ? '#6f7168' : '#666b72'; g.fillRect(b.x + SW, b.y + SW, b.w - SW * 2, b.h - SW * 2);
  }
  for (const d of World.deco) if (on(d.x, d.y, d.w, d.h)) {
    if (d.t === 'green') { g.fillStyle = '#4f7350'; g.fillRect(d.x, d.y, d.w, d.h); if (detail) { g.fillStyle = '#5f8559'; for (let i = 0; i < d.w * d.h / 260; i++) g.fillRect(d.x + R() * d.w, d.y + R() * d.h, 1.5, 3); } }
    if (d.t === 'path') { g.fillStyle = '#9a8f78'; const mx = d.x + d.w / 2, my = d.y + d.h / 2; g.fillRect(mx - 20, d.y, 40, d.h); g.fillRect(d.x, my - 20, d.w, 40); g.beginPath(); g.arc(mx, my, 92, 0, TAU); g.fill(); g.fillStyle = '#7e8790'; g.beginPath(); g.arc(mx, my, 44, 0, TAU); g.fill(); g.fillStyle = '#3f7486'; g.beginPath(); g.arc(mx, my, 37, 0, TAU); g.fill(); }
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
  // 水たまりとマンホール
  if (detail) for (const p of World.puddles) if (on(p.x - 34, p.y - 34, 68, 68) && !isWater(p.x, p.y)) {
    g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = '#6f8a9c'; g.globalAlpha = 0.34; g.beginPath(); g.ellipse(0, 0, p.rx, p.ry, 0, 0, TAU); g.fill();
    if (p.col) { g.fillStyle = p.col; g.globalAlpha = 0.2; g.beginPath(); g.ellipse(p.rx * 0.1, 0, p.rx * 0.7, p.ry * 0.6, 0, 0, TAU); g.fill(); }
    g.globalAlpha = 0.5; g.fillStyle = '#e3eef2'; g.fillRect(-p.rx * 0.4, -p.ry * 0.4, p.rx * 0.6, 1.2); g.restore();
  }
  // 海と運河
  g.fillStyle = '#1d5263';
  const wr = [[0, 0, W, COAST], [0, H - COAST, W, COAST], [0, 0, COAST, H], [W - COAST, 0, COAST, H], [-2000, -2000, W + 4000, 2000], [-2000, H, W + 4000, 2000], [-2000, 0, 2000, H], [W, 0, 2000, H]];
  let y = 0; for (const j of CANAL.bridges) { wr.push([CANAL.x0, y, 240, YS[j] - RW - 8 - y]); y = YS[j] + RW + 8; } wr.push([CANAL.x0, y, 240, H - y]);
  wr.forEach(([a, b, w, h]) => { if (on(a, b, w, h)) g.fillRect(a, b, w, h); });
  if (detail) { g.strokeStyle = 'rgba(150,205,214,0.32)'; g.lineWidth = 1.4; for (let i = 0; i < 150; i++) { const x = X0 + R() * DC, q = Y0 + R() * DC; if (isWater(x, q) && isWater(x + 16, q)) { g.beginPath(); g.moveTo(x, q); g.quadraticCurveTo(x + 5, q - 3, x + 9, q); g.quadraticCurveTo(x + 13, q + 3, x + 17, q); g.stroke(); } } }
  g.strokeStyle = '#a7a79c'; g.lineWidth = 6; g.strokeRect(COAST, COAST, W - COAST * 2, H - COAST * 2); g.beginPath(); for (const [a, b, w, h] of wr.slice(8)) { g.moveTo(a, b); g.lineTo(a, b + h); g.moveTo(a + w, b); g.lineTo(a + w, b + h); } g.stroke();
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
const MAPS = 1 / 14, mapCv = document.createElement('canvas');
(function () {
  mapCv.width = W * MAPS; mapCv.height = H * MAPS; const g = mapCv.getContext('2d'); g.scale(MAPS, MAPS);
  g.fillStyle = '#c9c4b4'; g.fillRect(0, 0, W, H); World.blocks.forEach((b) => { g.fillStyle = b.kind === 'park' ? '#3f5c45' : '#2a3037'; g.fillRect(b.x, b.y, b.w, b.h); });
  World.solids.forEach((s) => { if (s.z > 20) { g.fillStyle = '#454d57'; g.fillRect(s.x, s.y, s.w, s.h); } });
  g.fillStyle = '#17404e'; g.fillRect(0, 0, W, COAST); g.fillRect(0, H - COAST, W, COAST); g.fillRect(0, 0, COAST, H); g.fillRect(W - COAST, 0, COAST, H);
  let y = 0; for (const j of CANAL.bridges) { g.fillRect(CANAL.x0, y, 240, YS[j] - RW - y); y = YS[j] + RW; } g.fillRect(CANAL.x0, y, 240, H - y);
})();

/* ---------- 人 ---------- */
function bloodSpots(g, p, n, rx, ry) {
  if (!G.gore || n <= 0) return; const R = makeRng(p.seed);
  for (let i = 0; i < n; i++) { g.fillStyle = BLOOD[i % 4]; g.globalAlpha = 0.9; const a = R() * TAU, d = Math.sqrt(R()); g.beginPath(); g.ellipse(Math.cos(a) * rx * d, Math.sin(a) * ry * d, 0.7 + R() * 1.8, 0.6 + R() * 1.3, a, 0, TAU); g.fill(); } g.globalAlpha = 1;
}
function drawGun(g, w) {
  g.fillStyle = '#14171b';
  if (w === 'pistol') g.fillRect(9, -1, 6, 2.2); else if (w === 'shotgun') { g.fillRect(5, -1.2, 15, 2.4); g.fillStyle = '#6e4527'; g.fillRect(3, -1.4, 6, 2.8); } else if (w === 'smg') { g.fillRect(6, -1.4, 11, 2.8); g.fillRect(9, 1, 2.2, 4); }
  else if (w === 'cleaver') { g.fillStyle = '#5a3a22'; g.fillRect(8, -1, 5, 2); g.fillStyle = '#cdd5da'; g.fillRect(13, -2.6, 10, 4.6); g.fillStyle = '#f4f8f9'; g.fillRect(13, 1.2, 10, 0.8); if (G.player && G.player.blood > 0.1 && G.gore) { g.fillStyle = '#a50e17'; g.fillRect(17, -2.6, 6, 3.6); } }
  else if (w === 'molotov') { g.fillStyle = '#4c8f58'; g.fillRect(9, -1.6, 6, 3.2); g.fillStyle = '#ffb347'; g.fillRect(15, -1, 2.4, 2); }
}
function drawPerson(g, p) {
  g.save(); g.translate(p.x, p.y); g.fillStyle = 'rgba(8,12,18,0.4)'; g.beginPath(); g.ellipse(2, 3, 9 * p.scale, 7 * p.scale, 0, 0, TAU); g.fill();
  g.rotate(p.a); g.scale(p.scale, p.scale);
  const L = p.look, mv = p.sp > 6, sw = mv ? Math.sin(p.ph) : 0, isP = p.kind === 'player', armed = p.weapon !== 'fist' && (isP || p.angry || ((p.kind === 'cop' || p.kind === 'swat') && G.heat > 1));
  if (p.st === 'crawl') { g.fillStyle = L.pants; g.fillRect(-17, -4, 13, 3.4); g.fillRect(-17, 1, 13, 3.4); g.fillStyle = L.top; g.fillRect(-6, -5.5, 11, 11); g.fillStyle = L.skin; g.fillRect(3 + Math.sin(p.ph * 6) * 2, -7, 8, 2.6); g.fillRect(3 - Math.sin(p.ph * 6) * 2, 4.4, 8, 2.6); g.beginPath(); g.arc(8, 0, 4, 0, TAU); g.fill(); g.fillStyle = L.hair; g.beginPath(); g.arc(7.2, 0, 4, 1, TAU - 1); g.fill(); bloodSpots(g, p, 12, 9, 6); g.restore(); return; }
  g.fillStyle = L.pants; g.beginPath(); g.ellipse(sw * 5.5, -3, 4.6, 2.5, 0, 0, TAU); g.ellipse(-sw * 5.5, 3, 4.6, 2.5, 0, 0, TAU); g.fill();
  g.fillStyle = '#101216'; g.beginPath(); g.arc(sw * 5.5 + 3.4, -3, 1.9, 0, TAU); g.arc(-sw * 5.5 + 3.4, 3, 1.9, 0, TAU); g.fill();
  // 腕
  const limb = (x0, y0, x1, y1) => { g.lineCap = 'round'; g.strokeStyle = L.top; g.lineWidth = 3.7; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.fillStyle = L.skin; g.beginPath(); g.arc(x1, y1, 1.9, 0, TAU); g.fill(); };
  g.save(); if (p.swing > 0) g.rotate((p.swing / 0.2 - 0.5) * 2);
  if (armed) { limb(0, 6.4, 9, 1.4); limb(0, -6.4, p.weapon === 'shotgun' || p.weapon === 'smg' ? 11 : 7, p.weapon === 'cleaver' ? -6 : -0.6); drawGun(g, p.weapon); } else if (p.swing > 0) { limb(0, 6.4, 13, 2); limb(0, -6.4, 5, -5); } else if (p.st === 'flee') { limb(0, 7, 6, 9); limb(0, -7, 6, -9); } else { limb(0, 7, -sw * 5, 7.6); limb(0, -7, sw * 5, -7.6); }
  g.restore();
  // 胴と頭
  g.fillStyle = L.top; g.beginPath(); g.ellipse(-0.5, 0, isP ? 6.2 : 4.7, isP ? 8.6 : 8, 0, 0, TAU); g.fill();
  if (isP) { g.fillStyle = '#d9a90f'; g.beginPath(); g.ellipse(-3.6, 0, 3, 7, 0, 0, TAU); g.fill(); g.strokeStyle = '#3a3320'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-5, -5); g.lineTo(4, 5.5); g.stroke(); }
  if (p.kind === 'swat') { g.fillStyle = '#3b4148'; g.fillRect(-3.6, -5, 6.6, 10); }
  if (p.kind === 'gang') { g.fillStyle = '#d9f3ee'; g.beginPath(); g.moveTo(-4.6, 0); g.lineTo(-1, -3.4); g.lineTo(-1, 3.4); g.fill(); }
  if (p.kind === 'boss') { g.fillStyle = '#a01e2c'; g.fillRect(2, -1, 3, 2); }
  bloodSpots(g, p, Math.round((isP ? p.blood * 34 : (1 - p.hp / p.maxHp) * 14)), 6, 8.4);
  if (L.hat) { g.fillStyle = L.hat; g.beginPath(); g.arc(0.6, 0, 4.7, 0, TAU); g.fill(); g.fillStyle = p.kind === 'swat' ? '#56707e' : '#0c1226'; g.beginPath(); g.ellipse(4.2, 0, 1.7, 3.5, 0, 0, TAU); g.fill(); if (p.kind === 'cop') { g.fillStyle = '#e4c14a'; g.fillRect(1.6, -0.9, 1.8, 1.8); } }
  else if (isP) { g.fillStyle = L.skin; g.beginPath(); g.arc(1.8, 0, 3.8, 0, TAU); g.fill(); g.fillStyle = L.hair; g.beginPath(); g.arc(1.2, 0, 3.5, 0.9, TAU - 0.9); g.fill(); g.fillStyle = '#ffd43a'; g.beginPath(); g.arc(-0.4, 0, 4.9, 0.85, TAU - 0.85); g.quadraticCurveTo(-1, 0, 2.8, 3.7); g.fill(); }
  else { g.fillStyle = L.skin; g.beginPath(); g.arc(0.6, 0, 4.3, 0, TAU); g.fill(); g.fillStyle = L.hair; g.beginPath(); g.arc(-0.2, 0, 4.3, 0.95, TAU - 0.95); g.fill(); }
  if (L.umb && p.st === 'walk' && !p.report) { g.globalAlpha = 0.93; g.fillStyle = L.umb; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.lineTo(2 + Math.cos(a) * 12, Math.sin(a) * 12); } g.fill(); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 0.8; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.moveTo(2, 0); g.lineTo(2 + Math.cos(a) * 12, Math.sin(a) * 12); } g.stroke(); g.globalAlpha = 1; }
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
function drawCar(g, c) {
  const { l, w } = c.T, hl = l / 2, hw = w / 2;
  g.save(); if (c.sunk) g.globalAlpha = clamp(1.4 - c.sunk, 0, 1);
  g.translate(c.x, c.y); g.fillStyle = 'rgba(6,9,14,0.45)'; g.save(); g.translate(3, 4); g.rotate(c.a); rrect(g, -hl, -hw, l, w, 6); g.fill(); g.restore();
  g.rotate(c.a); g.fillStyle = '#0f1114'; for (const [x, y] of [[-0.32, -1], [-0.32, 1], [0.3, -1], [0.3, 1]]) g.fillRect(x * l - 4.5, y * (hw - 1.4) - 1.8, 9, 3.6);
  const body = c.dead ? '#1d1b1a' : c.col; g.fillStyle = body; rrect(g, -hl, -hw + 0.8, l, w - 1.6, c.type === 'truck' || c.type === 'swat' ? 3 : 6); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1; g.stroke();
  const roof = proj(c.x, c.y, 9), s = Math.sin(c.a), k = Math.cos(c.a), dx = (roof[0] - c.x) * k + (roof[1] - c.y) * s, dy = -(roof[0] - c.x) * s + (roof[1] - c.y) * k;
  const glass = c.dead ? '#0b0b0c' : c.glassBlood ? '#5d1119' : '#20303d';
  if (c.type === 'truck') {
    g.fillStyle = glass; g.fillRect(hl - 9, -hw + 4, 5, w - 8); g.fillStyle = c.dead ? '#25211f' : '#c9c4b6'; g.fillRect(-hl + 2 + dx, -hw + dy, l - 27, w); g.strokeStyle = 'rgba(0,0,0,0.3)'; for (let x = -hl + 12; x < hl - 28; x += 11) { g.beginPath(); g.moveTo(x + dx, -hw + dy); g.lineTo(x + dx, hw + dy); g.stroke(); }
  } else {
    const van = c.type === 'van' || c.type === 'swat' || c.type === 'kei', a = van ? -hl + 3 : -hl * 0.62, b = van ? hl * 0.52 : hl * 0.36;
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
  } else if (s.kind === 'box') { g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 1; g.beginPath(); for (let q = X + 8; q < X + rw; q += 9) { g.moveTo(q, Y); g.lineTo(q, Y + rh); } g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.22)'; g.strokeRect(X + 1, Y + 1, rw - 2, rh - 2); }
  else if (s.kind === 'stall') { g.fillStyle = 'rgba(255,255,255,0.45)'; for (let q = X; q < X + rw; q += 16) g.fillRect(q, Y, 8, rh); }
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
  world(g, DPR);
  for (let a = Math.floor(v.x0 / DC); a <= Math.floor(v.x1 / DC); a++) for (let b = Math.floor(v.y0 / DC); b <= Math.floor(v.y1 / DC); b++) { g.drawImage(groundChunk(a, b), a * DC, b * DC, DC + 0.4, DC + 0.4); const d = Decals.chunk(a, b); if (d) g.drawImage(d.cv, a * DC, b * DC); }
  G.pools.forEach((q) => drawPool(g, q));
  // 店の目印
  for (const q of World.pois) if (inV(v, q.x, q.y, 40)) { const r = 13 + Math.sin(G.t * 3) * 1.5; g.strokeStyle = q.col; g.lineWidth = 2.5; g.beginPath(); g.arc(q.x, q.y, r, 0, TAU); g.stroke(); g.fillStyle = 'rgba(12,14,20,0.8)'; g.beginPath(); g.arc(q.x, q.y, 10.5, 0, TAU); g.fill(); g.fillStyle = q.col; g.font = `900 13px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(q.icon, q.x, q.y + 0.5); }
  Missions.drawGround(g);
  for (const q of G.peds) if (q.dead && !q.gone && inV(v, q.x, q.y, 30)) drawCorpse(g, q);
  for (const q of G.pickups) { const b = Math.sin(G.t * 4 + q.x) * 1.5; g.save(); g.translate(q.x, q.y + b); if (q.t === 'cash') { g.fillStyle = '#7dbb7f'; g.fillRect(-6, -3.5, 12, 7); g.fillStyle = '#e8f3dc'; g.beginPath(); g.arc(0, 0, 2.2, 0, TAU); g.fill(); } else if (q.t === 'ammo') { g.fillStyle = '#d9a441'; g.fillRect(-5, -4, 10, 8); g.fillStyle = '#5d2f16'; g.fillRect(-5, -1, 10, 2); } else { g.fillStyle = '#7a1f2b'; g.fillRect(-6, -8, 12, 16); g.fillStyle = '#efe6d2'; g.fillRect(-3.5, -5, 7, 4); } g.restore(); }
  G.gibs.forEach((b) => drawGib(g, b));
  for (const q of G.peds) if (!q.dead && !(q === p && p.car) && inV(v, q.x, q.y, 30)) drawPerson(g, q);
  for (const c of G.cars) if (inV(v, c.x, c.y, 60)) drawCar(g, c);
  for (const q of G.parts) {
    if (q.t === 'blood') { g.fillStyle = q.c; g.beginPath(); g.arc(q.x, q.y - q.z * 0.5, q.r, 0, TAU); g.fill(); }
    else if (q.t === 'shell') { g.fillStyle = q.c; g.fillRect(q.x - 1, q.y - 0.6, 2.4, 1.2); }
    else if (q.t === 'puff') { g.globalAlpha = clamp(q.life / q.max, 0, 1) * 0.6; g.fillStyle = q.c; g.beginPath(); g.arc(q.x, q.y, q.r * (1.9 - q.life / q.max), 0, TAU); g.fill(); g.globalAlpha = 1; }
  }
  for (const n of World.nodes) if (n.lights && inV(v, n.x, n.y, 90)) for (const [a, b, k] of [[-62, -62, 'h'], [62, 62, 'h'], [62, -62, 'v'], [-62, 62, 'v']]) { g.fillStyle = '#23272c'; g.fillRect(n.x + a - 4, n.y + b - 4, 8, 8); }
  // 木と建物。画面の外側から順に描く
  const S = [], seen = new Set(), M = 60;
  for (let a = Math.floor((v.x0 - M) / GC); a <= Math.floor((v.x1 + M) / GC); a++) for (let b = Math.floor((v.y0 - M) / GC); b <= Math.floor((v.y1 + M) / GC); b++) for (const s of World.grid.get(a + b * 1000) || EMPTY) if (!seen.has(s)) { seen.add(s); const qx = clamp(C.x, s.x, s.x + s.w), qy = clamp(C.y, s.y, s.y + s.h); S.push([hyp(qx - C.x, qy - C.y), s]); }
  for (const t of World.trees) if (inV(v, t.x, t.y, 60)) S.push([hyp(t.x - C.x, t.y - C.y) + (p && !p.car && hyp(t.x - p.x, t.y - p.y) < t.r + 8 ? 1e5 : 0), null, t]);
  S.sort((a, b) => b[0] - a[0]);
  for (const [, s, t] of S) { if (s) { if (s.kind !== 'trunk') drawSolid(g, s); } else { const [x, y] = proj(t.x, t.y, 26), sw = Math.sin(G.t * 1.3 + t.x) * 1.4, under = p && hyp(t.x - p.x, t.y - p.y) < t.r + 8; g.globalAlpha = under ? 0.45 : 0.96; const c = [['#2f5238', '#3f6b45', '#548355'], ['#3b5230', '#516e3b', '#6b8a49'], ['#5b2f42', '#83445a', '#a9637a']][t.c]; for (let i = 0; i < 3; i++) { g.fillStyle = c[i]; g.beginPath(); for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + t.x, r = t.r * (1 - i * 0.28) * (0.9 + 0.16 * Math.sin(k * 4 + t.y)); g.lineTo(x + sw * (i + 1) - i * 2 + Math.cos(a) * r, y - i * 2 + Math.sin(a) * r); } g.fill(); } g.globalAlpha = 1; } }

  // 夜の光
  const L = lx; L.setTransform(1, 0, 0, 1, 0, 0); L.globalCompositeOperation = 'source-over'; L.fillStyle = '#535f86'; L.fillRect(0, 0, lightCv.width, lightCv.height); world(L, LS); L.globalCompositeOperation = 'lighter';
  const gl = (x, y, r, col, a = 1) => { if (!inV(v, x, y, r)) return; L.globalAlpha = a; L.drawImage(glow(col), x - r, y - r, r * 2, r * 2); };
  for (const q of World.lamps) gl(q.x, q.y, 125, '#ffcf8a', 0.75);
  for (const n of World.neons) if (!(n.fl && Math.sin(G.t * 23 + n.x) > 0.4)) gl(n.x, n.y, 120, n.col, 0.8);
  for (const q of World.pois) gl(q.x, q.y, 80, q.col, 0.7);
  for (const f of G.fires) gl(f.x, f.y, f.r * 4, '#ff8a2a', 0.6 + Math.random() * 0.2);
  for (const q of G.parts) { if (q.t === 'flash') gl(q.x, q.y, 110, '#ffdf9a', 1); else if (q.t === 'boom') gl(q.x, q.y, 330, '#ffb255', q.life / q.max); else if (q.t === 'fire') gl(q.x, q.y, q.r * 3, '#ff8a2a', 0.35); }
  for (const c of G.cars) if (inV(v, c.x, c.y, 260)) {
    if (c.driver && !c.dead && !c.sunk) { L.save(); L.translate(c.x, c.y); L.rotate(c.a); L.globalAlpha = 0.85; L.drawImage(beam, c.T.l / 2 - 2, -80, 215, 160); L.restore(); const b = toWorld(c, -c.T.l / 2, 0); gl(b.x, b.y, c.thr < 0 ? 52 : 28, '#ff3a30', 0.8); }
    if ((c.siren || c.lampOnly) && !c.dead) gl(c.x, c.y, 185, '#ff2f3a', 0.45 + 0.45 * Math.sin(G.t * 14)); if (c.dead && (c.deadT || 0) < 9) gl(c.x, c.y, 110, '#ff8a2a', 0.7);
  }
  if (p && !p.car) gl(p.x, p.y, 105, '#b9c4e0', 0.55);
  L.globalCompositeOperation = 'source-over'; L.globalAlpha = 1; for (const [, s] of S) if (s && s.roof && s.kind !== 'rail') { L.fillStyle = s.kind === 'bldg' ? '#8793b8' : 'rgba(86,98,138,0.6)'; L.fillRect(...s.roof); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.imageSmoothingEnabled = true; g.drawImage(lightCv, 0, 0, cv.width, cv.height);

  // 自分で光るもの
  world(g, DPR); g.globalCompositeOperation = 'lighter'; const roofs = S.filter((q) => q[1] && q[1].kind === 'bldg').map((q) => q[1]);
  const hid = (x, y, own) => roofs.some((s) => s !== own && s.roof && x > s.roof[0] && x < s.roof[0] + s.roof[2] && y > s.roof[1] && y < s.roof[1] + s.roof[3]);
  const gg = (x, y, r, c, a) => { g.globalAlpha = a; g.drawImage(glow(c), x - r, y - r, r * 2, r * 2); };
  for (const q of World.lamps) if (inV(v, q.x, q.y, 20)) { const [x, y] = proj(q.x, q.y, 26); if (!hid(x, y)) { gg(x, y, 13, '#ffdf9f', 0.95); gg(x, y, 34, '#ffcf8a', 0.28); } }
  for (const n of World.nodes) if (n.lights && inV(v, n.x, n.y, 90)) { const s = lightOf(n), q = lightOf({ phase: n.phase + 1.5 }); for (const [a, b, k] of [[-62, -62, 'h'], [62, 62, 'h'], [62, -62, 'v'], [-62, 62, 'v']]) if (!hid(n.x + a, n.y + b)) gg(n.x + a, n.y + b, 11, s === k ? '#3dffb0' : s === null && q !== k ? '#ffd23a' : '#ff4038', 1); }
  for (const f of G.fires) { gg(f.x, f.y, f.r * (1.1 + Math.sin(G.t * 17 + f.x) * 0.16), '#ff9a30', 0.75); gg(f.x, f.y, f.r * 0.6, '#ffe58a', 0.7); }
  for (const q of G.parts) {
    if (q.t === 'fire') gg(q.x, q.y, q.r * 1.5, q.life / q.max > 0.5 ? '#ffc04a' : '#ff5a22', clamp(q.life / q.max, 0, 1) * 0.8);
    else if (q.t === 'spark') { g.globalAlpha = 0.9; g.strokeStyle = q.c; g.lineWidth = 1.2; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x - q.vx * 0.025, q.y - q.vy * 0.025); g.stroke(); }
    else if (q.t === 'flash') { g.globalAlpha = 1; g.fillStyle = q.c; g.save(); g.translate(q.x, q.y); g.rotate(q.a); g.beginPath(); g.moveTo(-3, -2.5); g.lineTo(q.r, -q.r * 0.3); g.lineTo(q.r * 0.6, 0); g.lineTo(q.r * 1.4, 0); g.lineTo(q.r * 0.6, q.r * 0.2); g.lineTo(q.r, q.r * 0.35); g.lineTo(-3, 2.5); g.fill(); g.restore(); }
    else if (q.t === 'boom') { const k = 1 - q.life / q.max; gg(q.x, q.y, q.r * (0.5 + k), '#ffd27a', 1 - k); }
  }
  g.globalAlpha = 0.85; g.strokeStyle = '#ffe9b0'; g.lineWidth = 1.5; g.beginPath(); for (const b of G.bullets) if (b.t === 'b') { g.moveTo(b.x, b.y); g.lineTo(b.x - b.vx * 0.016, b.y - b.vy * 0.016); } g.stroke();
  for (const b of G.bullets) if (b.t === 'molotov') { const q = Math.sin(b.life / b.max * Math.PI); gg(b.x, b.y - q * 26, 11 + q * 5, '#ffb347', 1); }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  for (const n of World.neons) { if (!inV(v, n.x, n.y, 70)) continue; const [x, y] = proj(n.x, n.y, n.z); if (hid(x, y, n.owner)) continue; const s = signSprite(n), k = 0.36; g.globalAlpha = n.fl && Math.sin(G.t * 23 + n.x) > 0.4 ? 0.3 : 1; g.drawImage(s, x - s.width * k / 2, y - s.height * k / 2, s.width * k, s.height * k); }
  g.globalAlpha = 1;
  // 通報中の目撃者・標的・体力
  for (const q of G.peds) {
    if (q.dead || !inV(v, q.x, q.y, 20)) continue;
    if (q.report) { const r = 1 - q.report.t / 6.5; g.fillStyle = 'rgba(14,16,22,0.88)'; g.beginPath(); g.arc(q.x, q.y - 22, 9, 0, TAU); g.fill(); g.strokeStyle = '#ff5a4a'; g.lineWidth = 2.4; g.beginPath(); g.arc(q.x, q.y - 22, 9, -Math.PI / 2, -Math.PI / 2 + r * TAU); g.stroke(); g.fillStyle = '#fff'; g.fillRect(q.x - 2.6, q.y - 27, 5.2, 10); g.fillStyle = '#2f6f82'; g.fillRect(q.x - 1.7, q.y - 25.6, 3.4, 5.4); }
    if (q.foe && q.hp < q.maxHp) { const w = q.kind === 'boss' ? 44 : 20; g.fillStyle = 'rgba(10,12,16,0.8)'; g.fillRect(q.x - w / 2, q.y - 18 * q.scale, w, 3.4); g.fillStyle = '#ff5a4a'; g.fillRect(q.x - w / 2 + 0.6, q.y - 18 * q.scale + 0.6, (w - 1.2) * q.hp / q.maxHp, 2.2); }
  }
  Missions.drawTop(g);

  // 雨と血の縁
  g.setTransform(DPR, 0, 0, DPR, 0, 0); g.strokeStyle = 'rgba(200,220,240,0.32)'; g.lineWidth = 1.1; g.beginPath();
  for (const d of drops) { d.d += dt * 2.4; if (d.d > 1) { splashes.push({ x: d.x, y: d.y, t: 0 }); d.d = 0; d.x = Math.random(); d.y = Math.random(); } const x = d.x * VW, y = d.y * VH, dx = x - VW / 2 + 60, dy = y - VH / 2 - 130, k = (1 - d.d) * 0.5, k2 = k + 0.05; g.moveTo(x + dx * k, y + dy * k); g.lineTo(x + dx * k2, y + dy * k2); } g.stroke();
  g.lineWidth = 1; for (const s of splashes) { s.t += dt * 4; g.strokeStyle = `rgba(205,225,240,${0.35 * (1 - s.t)})`; g.beginPath(); g.ellipse(s.x * VW, s.y * VH, 1 + s.t * 6, 1 + s.t * 5, 0, 0, TAU); g.stroke(); } while (splashes.length && splashes[0].t >= 1) splashes.shift();
  const vg = g.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.42, VW / 2, VH / 2, hyp(VW, VH) * 0.56), hu = G.hurt; vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(${Math.round(8 + hu * 130)},${Math.round(10 - hu * 8)},${Math.round(24 - hu * 14)},${0.55 + hu * 0.3})`); g.fillStyle = vg; g.fillRect(0, 0, VW, VH);
  if (G.mode === 'play' && !Input.touch) { const x = Input.mx, y = Input.my; g.strokeStyle = '#f2c21a'; g.lineWidth = 2; g.beginPath(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(x + a * 5, y + b * 5); g.lineTo(x + a * 12, y + b * 12); } g.stroke(); g.fillStyle = '#fff'; g.fillRect(x - 1, y - 1, 2, 2); }
}
