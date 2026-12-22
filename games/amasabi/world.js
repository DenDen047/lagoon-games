'use strict';
/* 雨錆市の地形。道路の格子・運河・街区・建物・歩道の道筋を作る */
const W = 10400, H = 5600, SEA = 1700, RW = 54, SW = 28, COAST = 150;
const XS = [420, 1050, 1750, 2350, 3150, 3850, 4450, 5100, 5900, 7100, 8300, 9700];
const YS = [420, 1000, 1600, 2300, 2900, 3500, 4250, 5100];
const NX = XS.length, NY = YS.length;
const CANAL = { x0: 2630, x1: 2870, col: 3, bridges: [0, 1, 3, 5, 7] };
/* つなげて大きくする街区 */
const MERGE = [
  { i: 3, j: 1, w: 1, h: 2 }, { i: 3, j: 3, w: 1, h: 2 }, { i: 3, j: 5, w: 1, h: 2 },
  { i: 0, j: 5, w: 2, h: 2, kind: 'yard' },
  { i: 1, j: 1, w: 1, h: 2, kind: 'park' },
  { i: 6, j: 0, w: 2, h: 1, kind: 'market' },
  { i: 5, j: 3, w: 2, h: 1, kind: 'office' },
  { i: 4, j: 5, w: 1, h: 1, kind: 'park' },
  // 東の田舎・刑務所・軍の基地
  { i: 8, j: 0, w: 1, h: 2, kind: 'field' }, { i: 9, j: 0, w: 1, h: 1, kind: 'field' }, { i: 10, j: 0, w: 1, h: 2, kind: 'field' },
  { i: 9, j: 1, w: 1, h: 1, kind: 'prison' }, { i: 8, j: 2, w: 1, h: 1, kind: 'field' }, { i: 9, j: 2, w: 1, h: 1, kind: 'field' },
  { i: 8, j: 3, w: 1, h: 2, kind: 'field' }, { i: 9, j: 3, w: 1, h: 1, kind: 'village' }, { i: 10, j: 2, w: 1, h: 3, kind: 'forest' },
  { i: 7, j: 4, w: 1, h: 1, kind: 'dealer' }, { i: 9, j: 4, w: 1, h: 3, kind: 'field' }, { i: 8, j: 5, w: 1, h: 2, kind: 'field' }, { i: 10, j: 5, w: 1, h: 2, kind: 'base' },
];
const RURAL_X = 5960;
const isRural = (k) => k === 'field' || k === 'village' || k === 'forest' || k === 'prison' || k === 'base';
/* 海に突き出た桟橋と、沖の島 */
const PIERS = [
  { x: 1380, y: H - 160, w: 46, h: 230 }, { x: 4080, y: -70, w: 46, h: 230 }, { x: 7680, y: H - 160, w: 46, h: 230 }, { x: W - 160, y: 2560, w: 230, h: 46 },
  { x: 3277, y: 6390, w: 46, h: 170 },
];
const ISLE = { x: 3300, y: 6830, rx: 400, ry: 300 };
const NEON = ['#ff3b6b', '#35e0ff', '#ffc531', '#7dff6a', '#c46bff', '#ff7a2f'];
const SIGNS = ['酒', '質', '湯', '薬', '麻雀', '寿司', 'スナック', '占い', '深夜喫茶', 'おでん', '電気', '金融', 'ビリヤード', '焼鳥', '宿', '古着'];

const World = { solids: [], blocks: [], trees: [], lamps: [], puddles: [], parking: [], walk: [], pois: [], deco: [], grid: new Map(), nodes: [], neons: [], labels: [], loot: [], posts: [], rooms: {}, vends: [], staff: [] };
const ROOM_X = 13600, RMW = 440, RMH = 300;   // 店や家の中は、地図の外に置いた部屋
const GC = 160;

(function build() {
  const R = makeRng(70251);
  const rr = (a, b) => a + R() * (b - a), rp = (a) => a[Math.floor(R() * a.length)];
  const owner = {};
  MERGE.forEach((m) => { for (let a = 0; a < m.w; a++) for (let b = 0; b < m.h; b++) owner[(m.i + a) + ',' + (m.j + b)] = m; });
  const hEdge = (i, j) => i >= 0 && i < NX - 1 && j >= 0 && j < NY && !MERGE.some((m) => i >= m.i && i < m.i + m.w && j > m.j && j < m.j + m.h);
  const vEdge = (i, j) => i >= 0 && i < NX && j >= 0 && j < NY - 1 && !MERGE.some((m) => i > m.i && i < m.i + m.w && j >= m.j && j < m.j + m.h);
  World.hEdge = hEdge; World.vEdge = vEdge;

  // 車が走る交差点のつながり
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const n = { id: j * NX + i, i, j, x: XS[i], y: YS[j], links: [] };
    if (hEdge(i, j)) n.links.push(n.id + 1);
    if (hEdge(i - 1, j)) n.links.push(n.id - 1);
    if (vEdge(i, j)) n.links.push(n.id + NX);
    if (vEdge(i, j - 1)) n.links.push(n.id - NX);
    n.lights = n.links.length >= 3; n.phase = R() * 18;
    World.nodes.push(n);
  }

  const solid = (x, y, w, h, z, kind, extra) => { const s = Object.assign({ x, y, w, h, z, kind }, extra); World.solids.push(s); return s; };
  World.addSolid = solid;

  const kindOf = (i, j) => {
    if (i <= 1 && j >= 3) return 'port';
    if (i >= 5 && (j <= 2 || j === 6)) return 'home';
    if (i >= 5) return 'office';
    if (i === 2 || i === 3 || i === 4) return 'neon';
    return 'home';
  };
  const PAL = {
    neon: ['#7a5a62', '#5f6478', '#6d5f7d', '#7b6b58', '#4f6670'], office: ['#717d8c', '#66727c', '#83888f', '#596674'],
    home: ['#8a7663', '#7d6a62', '#74806f', '#8c8478', '#6d7684'], port: ['#6f6257', '#5b6a6d', '#7b5a48', '#626a5c'],
  };

  function building(p, kind, edge) {
    const g = kind === 'home' ? 9 : 4;
    const z = kind === 'neon' ? rr(48, 100) : kind === 'office' ? rr(75, 130) : kind === 'port' ? rr(34, 54) : rr(24, 42);
    const s = solid(p.x + g, p.y + g, p.w - g * 2, p.h - g * 2, z, 'bldg', { col: rp(PAL[kind]), seed: Math.floor(R() * 1e6), dist: kind });
    const signP = kind === 'neon' ? 0.95 : kind === 'port' ? 0.25 : kind === 'office' ? 0.3 : 0.08;
    if (edge && R() < signP) {
      const side = edge, t = rr(0.25, 0.75);
      const pos = side === 'l' ? [s.x - 8, s.y + s.h * t] : side === 'r' ? [s.x + s.w + 8, s.y + s.h * t] : side === 't' ? [s.x + s.w * t, s.y - 8] : [s.x + s.w * t, s.y + s.h + 8];
      const n = { x: pos[0], y: pos[1], z: Math.min(z * 0.7, 46), text: rp(SIGNS), col: rp(NEON), owner: s, fl: R() < 0.15 };
      World.neons.push(n);
    }
  }

  function lots(r, kind) {
    const max = kind === 'home' ? 165 : kind === 'port' ? 300 : kind === 'office' ? 290 : 215;
    const edgeOf = (p) => { const e = []; if (p.x <= r.x + 1) e.push('l'); if (p.x + p.w >= r.x + r.w - 1) e.push('r'); if (p.y <= r.y + 1) e.push('t'); if (p.y + p.h >= r.y + r.h - 1) e.push('b'); return e.length ? rp(e) : null; };
    const rec = (p) => {
      if (p.w > max || p.h > max) {
        const t = rr(0.42, 0.58), gap = R() < 0.4 ? 26 : 0;
        if (p.w > p.h) { const a = p.w * t; rec({ x: p.x, y: p.y, w: a - gap / 2, h: p.h }); rec({ x: p.x + a + gap / 2, y: p.y, w: p.w - a - gap / 2, h: p.h }); }
        else { const a = p.h * t; rec({ x: p.x, y: p.y, w: p.w, h: a - gap / 2 }); rec({ x: p.x, y: p.y + a + gap / 2, w: p.w, h: p.h - a - gap / 2 }); }
        return;
      }
      const e = edgeOf(p), q = R();
      if (e && q < 0.16 && p.w > 95 && p.h > 95) {
        World.deco.push({ t: 'parking', ...p });
        for (let x = p.x + 24; x < p.x + p.w - 18; x += 36) if (R() < 0.62) World.parking.push({ x, y: p.y + 36, a: Math.PI / 2, k: Math.floor(R() * 1e6) });
      } else if (q > (kind === 'home' ? 0.9 : 0.96)) {
        World.deco.push({ t: 'green', ...p });
        for (let k = 0; k < 4; k++) World.trees.push({ x: rr(p.x + 20, p.x + p.w - 20), y: rr(p.y + 20, p.y + p.h - 20), r: rr(15, 24), c: Math.floor(R() * 3) });
      } else building(p, kind, e);
    };
    rec(r);
  }

  function park(r) {
    World.deco.push({ t: 'green', ...r }, { t: 'path', ...r });
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    for (let k = 0; k < r.w * r.h / 9000; k++) {
      const x = rr(r.x + 24, r.x + r.w - 24), y = rr(r.y + 24, r.y + r.h - 24);
      if (Math.abs(x - cx) < 42 || Math.abs(y - cy) < 42 || hyp(x - cx, y - cy) < 120) continue;
      World.trees.push({ x, y, r: rr(18, 32), c: Math.floor(R() * 3) }); solid(x - 4, y - 4, 8, 8, 14, 'trunk');
    }
  }
  function yard(r) {
    World.deco.push({ t: 'yard', ...r });
    const cols = ['#a2452f', '#2f6f82', '#b8862b', '#5a6a3c', '#73505f', '#4c5663'];
    for (let y = r.y + 60; y < r.y + r.h - 100; y += 128) for (let x = r.x + 50; x < r.x + r.w - 130; x += 124) {
      if (R() < 0.22 || (Math.abs(x - (r.x + r.w / 2)) < 140 && Math.abs(y - (r.y + r.h / 2)) < 170)) continue;
      const n = R() < 0.5 ? 2 : 1;
      for (let k = 0; k < n; k++) solid(x, y + k * 32, 92, 30, R() < 0.4 ? 44 : 24, 'box', { col: rp(cols) });
    }
  }
  function market(r) {
    World.deco.push({ t: 'yard', ...r });
    const cols = ['#d8d2c2', '#5f8796', '#a94a3d', '#c9a24a'];
    for (let y = r.y + 50; y < r.y + r.h - 60; y += 96) for (let x = r.x + 60; x < r.x + r.w - 100; x += 130) {
      if (Math.abs(x + 30 - (r.x + r.w / 2)) < 150 || R() < 0.2) continue;
      solid(x, y, 66, 28, 18, 'stall', { col: rp(cols) });
    }
  }

  /* 田畑・農家・林 */
  function field(r, forest) {
    World.deco.push({ t: 'green', ...r });
    if (forest) {
      World.deco.push({ t: 'dirt', x: r.x, y: r.y + r.h * 0.45, w: r.w, h: 34 });
      for (let k = 0; k < r.w * r.h / 9500; k++) { const x = rr(r.x + 24, r.x + r.w - 24), y = rr(r.y + 24, r.y + r.h - 24); if (Math.abs(y - r.y - r.h * 0.45 - 17) < 40) continue; World.trees.push({ x, y, r: rr(20, 36), c: Math.floor(R() * 2) }); if (R() < 0.7) solid(x - 4, y - 4, 8, 8, 14, 'trunk'); }
      return;
    }
    const nx = Math.max(1, Math.round(r.w / 330)), ny = Math.max(1, Math.round(r.h / 250)), w = r.w / nx, h = r.h / ny;
    for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) {
      const p = { x: r.x + a * w + 9, y: r.y + b * h + 9, w: w - 18, h: h - 18 }, q = R();
      if (q < 0.42) World.deco.push({ t: 'paddy', ...p });
      else if (q < 0.72) World.deco.push({ t: 'crop', ...p, c: Math.floor(R() * 3) });
      else if (q < 0.9) {
        World.deco.push({ t: 'dirt', ...p });
        solid(p.x + 34, p.y + 30, 118, 84, 27, 'bldg', { col: rp(['#6b5a4a', '#5a6068', '#7a6a55']), seed: Math.floor(R() * 1e6), dist: 'home' });
        solid(p.x + p.w - 92, p.y + 36, 60, 54, 20, 'crate', { col: rp(['#8a4a3a', '#6f7a6a']) });
        World.parking.push({ x: p.x + p.w - 60, y: p.y + p.h - 50, a: 0, k: 0, type: R() < 0.5 ? 'tractor' : 'kei' });
        World.lamps.push({ x: p.x + 95, y: p.y + 126 });
        for (let k = 0; k < 3; k++) World.trees.push({ x: p.x + rr(20, p.w - 20), y: p.y + p.h - rr(8, 26), r: rr(15, 24), c: Math.floor(R() * 3) });
      } else for (let k = 0; k < 9; k++) World.trees.push({ x: rr(p.x + 20, p.x + p.w - 20), y: rr(p.y + 20, p.y + p.h - 20), r: rr(18, 32), c: Math.floor(R() * 2) });
    }
  }
  /* 塀で囲む。gate があれば下側の中央を開ける */
  function wallRing(r, z, col, gate) {
    const T = 12, o = { col };
    solid(r.x, r.y, r.w, T, z, 'wall', { ...o }); solid(r.x, r.y, T, r.h, z, 'wall', { ...o }); solid(r.x + r.w - T, r.y, T, r.h, z, 'wall', { ...o });
    if (!gate) solid(r.x, r.y + r.h - T, r.w, T, z, 'wall', { ...o });
    else { const m = r.x + r.w / 2; solid(r.x, r.y + r.h - T, m - gate / 2 - r.x, T, z, 'wall', { ...o }); solid(m + gate / 2, r.y + r.h - T, r.x + r.w - m - gate / 2, T, z, 'wall', { ...o }); }
  }
  function prison(r) {
    World.deco.push({ t: 'yard', ...r }); const q = { x: r.x + r.w / 2 - 330, y: r.y + 30, w: 660, h: r.h - 60 }; World.prison = q;
    wallRing(q, 46, '#8d9296'); const B = { col: '#7b838a', seed: 77, dist: 'office' };
    solid(q.x + 40, q.y + 36, q.w - 80, 96, 60, 'bldg', B);
    for (const [x, y] of [[q.x - 6, q.y - 6], [q.x + q.w - 34, q.y - 6], [q.x - 6, q.y + q.h - 34], [q.x + q.w - 34, q.y + q.h - 34]]) { solid(x, y, 40, 40, 74, 'crate', { col: '#a7adb1' }); World.lamps.push({ x: x + 20, y: y + (y > q.y + 50 ? -26 : 66) }); }
    World.lamps.push({ x: q.x + q.w / 2, y: q.y + 150 }); World.yard = { x: q.x + q.w / 2, y: q.y + q.h * 0.66 };
    World.pois.push({ id: 'jailer', name: '看守の窓口', icon: '刑', col: '#b9c4d0', x: q.x + q.w / 2, y: q.y + 152 });
  }
  function armyBase(r) {
    World.deco.push({ t: 'yard', ...r }); World.base = r; wallRing(r, 22, '#5d6650', 170);
    World.deco.push({ t: 'helipad', x: r.x + r.w - 330, y: r.y + 90, w: 220, h: 220 });
    for (let k = 0; k < 4; k++) solid(r.x + 70 + k * 190, r.y + 70, 140, 230, 34, 'bldg', { col: '#5f6a4c', seed: 500 + k, dist: 'port' });
    solid(r.x + 80, r.y + 480, 330, 210, 58, 'bldg', { col: '#6a705c', seed: 606, dist: 'port' });
    for (let k = 0; k < 3; k++) World.parking.push({ x: r.x + 540 + k * 80, y: r.y + 560, a: Math.PI / 2, k: 0, type: 'tank' });
    for (let k = 0; k < 4; k++) World.parking.push({ x: r.x + 140 + k * 74, y: r.y + 830, a: Math.PI / 2, k: 0, type: k % 2 ? 'jeep' : 'atruck' });
    for (let k = 0; k < 9; k++) solid(r.x + r.w - 330 + (k % 3) * 74, r.y + 480 + Math.floor(k / 3) * 60, 46, 30, 16, 'crate', { col: '#4f5a3a' });
    const m = r.x + r.w / 2;
    World.posts = [[m - 110, r.y + r.h - 40], [m + 110, r.y + r.h - 40], [m, r.y + 420], [r.x + 500, r.y + 760], [r.x + 460, r.y + 400], [r.x + r.w - 160, r.y + 420], [r.x + r.w - 380, r.y + 700], [r.x + 100, r.y + 1000], [r.x + r.w - 160, r.y + r.h - 300], [r.x + 480, r.y + 1150]].map(([x, y]) => ({ x, y }));
    World.loot.push({ t: 'ammo', w: 'rifle', n: 120, x: r.x + r.w - 220, y: r.y + 690 }, { t: 'ammo', w: 'smg', n: 120, x: r.x + r.w - 290, y: r.y + 690 });
    for (const y of [660, 910, 1060, 1270]) for (let k = 0; k < 5; k++) World.lamps.push({ x: r.x + 60 + k * (r.w - 120) / 4, y: r.y + y });
    for (let k = 0; k < 6; k++) World.lamps.push({ x: r.x + 120 + k * (r.w - 240) / 5, y: r.y + 380 }, { x: r.x + 120 + k * (r.w - 240) / 5, y: r.y + r.h - 60 });
    World.labels.push({ x: r.x + r.w / 2, y: r.y + r.h / 2, icon: '軍', col: '#a9c47a' });
  }

  /* 中古車店。鍵のかかった車が並ぶ */
  function dealer(r) {
    World.deco.push({ t: 'yard', ...r }); World.dealer = r;
    solid(r.x + 20, r.y + 20, 190, 110, 32, 'bldg', { col: '#8a6a5a', seed: 41, dist: 'office' });
    World.neons.push({ x: r.x + 115, y: r.y + 140, z: 30, text: '中古車', col: '#ffc531', owner: null });
    const T = ['sports', 'sedan', 'kei', 'van', 'sports', 'taxi', 'sedan', 'truck'];
    T.forEach((type, k) => World.parking.push({ x: r.x + 70 + (k % 4) * ((r.w - 140) / 3), y: r.y + (k < 4 ? 210 : 330), a: Math.PI / 2, k: k * 2, type, sale: true }));
    for (let k = 0; k < 4; k++) World.lamps.push({ x: r.x + 70 + k * ((r.w - 140) / 3), y: r.y + 270 });
    World.staff.push({ x: r.x + 230, y: r.y + 150 });
  }
  const done = new Set();
  for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) {
    const m = owner[i + ',' + j] || { i, j, w: 1, h: 1 };
    if (done.has(m)) continue; done.add(m);
    const x0 = XS[m.i] + RW, x1 = XS[m.i + m.w] - RW, y0 = YS[m.j] + RW, y1 = YS[m.j + m.h] - RW;
    const parts = m.i === CANAL.col ? [[x0, CANAL.x0], [CANAL.x1, x1]] : [[x0, x1]];
    parts.forEach(([a, b], k) => {
      const blk = { x: a, y: y0, w: b - a, h: y1 - y0, i: m.i, j: m.j, half: k, kind: m.kind || kindOf(m.i, m.j) };
      World.blocks.push(blk);
      const lot = { x: a + SW, y: y0 + SW, w: b - a - SW * 2, h: y1 - y0 - SW * 2 };
      if (blk.kind === 'park') park(lot); else if (blk.kind === 'yard') yard(lot); else if (blk.kind === 'market') market(lot); else if (blk.kind === 'field') field(lot); else if (blk.kind === 'forest') field(lot, true); else if (blk.kind === 'prison') prison(lot); else if (blk.kind === 'base') armyBase(lot); else if (blk.kind === 'dealer') dealer(lot); else lots(lot, blk.kind === 'village' ? 'home' : blk.kind);
      // 街灯
      const lampGap = isRural(blk.kind) ? 620 : 230;
      for (let x = a + 70; x < b - 30; x += lampGap) World.lamps.push({ x, y: y0 + 5 }, { x: x + 60, y: y1 - 5 });
      for (let y = y0 + 130; y < y1 - 60; y += lampGap) World.lamps.push({ x: a + 5, y }, { x: b - 5, y: y + 50 });
      if (['neon', 'office', 'home', 'port', 'village'].includes(blk.kind) && R() < 0.7) { const x = a + (b - a) * rr(0.2, 0.8); solid(x - 9, y0 + 21, 18, 11, 17, 'vend', { col: rp(['#c23a3a', '#2f6fa8', '#e6e2d6']) }); World.vends.push({ x, y: y0 + 16, next: 0 }); World.lamps.push({ x, y: y0 + 17, small: true }); }
      // 歩道の角
      const c = [[a + 14, y0 + 14], [b - 14, y0 + 14], [b - 14, y1 - 14], [a + 14, y1 - 14]];
      const base = World.walk.length;
      c.forEach(([x, y], q) => World.walk.push({ x, y, links: [base + (q + 1) % 4, base + (q + 3) % 4] }));
    });
  }
  // 横断歩道で渡れる角をつなぐ
  World.walk.forEach((a, ia) => World.walk.forEach((b, ib) => {
    if (ib <= ia || Math.floor(ia / 4) === Math.floor(ib / 4)) return;
    if (hyp(a.x - b.x, a.y - b.y) < 145) { a.links.push(ib); b.links.push(ia); }
  }));
  // 橋の欄干
  CANAL.bridges.forEach((j) => { solid(CANAL.x0 - 6, YS[j] - RW - 6, 252, 6, 9, 'rail'); solid(CANAL.x0 - 6, YS[j] + RW, 252, 6, 9, 'rail'); });
  // 海ぞいの帯
  for (let k = 0; k < 150; k++) {
    const side = k % 4, t = rr(0.05, 0.95);
    const x = side === 0 ? rr(190, 310) : side === 1 ? rr(W - 310, W - 190) : 200 + t * (W - 400), y = side === 2 ? rr(312, 340) : side === 3 ? rr(H - 310, H - 190) : 200 + t * (H - 400);
    if (x > CANAL.x0 - 60 && x < CANAL.x1 + 60) continue;
    if (side === 2 || R() < 0.6) World.trees.push({ x, y, r: rr(15, 24), c: Math.floor(R() * 3) });
    else solid(x - 14, y - 10, 28, 20, 14, 'crate', { col: '#8a6b45' });
  }
  for (let x = 480; x < W - 400; x += 260) World.lamps.push({ x, y: YS[0] - RW - 6 }, { x, y: YS[NY - 1] + RW + 6 });
  for (let y = 480; y < H - 400; y += 260) World.lamps.push({ x: XS[0] - RW - 6, y }, { x: XS[NX - 1] + RW + 6, y });
  World.lamps = World.lamps.filter((l) => l.x < CANAL.x0 - 4 || l.x > CANAL.x1 + 4);

  // 水たまり。近くのネオンの色を映す
  for (let k = 0; k < 1300; k++) {
    let x, y;
    if (k % 2) { x = rp(XS) + rr(-46, 46); y = rr(400, H - 400); } else { y = rp(YS) + rr(-46, 46); x = rr(400, W - 400); }
    let col = null, best = 210;
    World.neons.forEach((n) => { const d = hyp(n.x - x, n.y - y); if (d < best) { best = d; col = n.col; } });
    World.puddles.push({ x, y, rx: rr(8, 30), ry: rr(5, 15), a: rr(0, 3), col });
  }

  // 店や人のいる場所。街区の下側の歩道に置く
  const poi = (id, name, icon, col, i, j, t = 0.5, half = 0) => {
    const b = World.blocks.find((q) => q.i === i && q.j === j && q.half === half);
    World.pois.push({ id, name, icon, col, x: b.x + b.w * t, y: b.y + b.h - 14 });
  };
  poi('home', '隠れ家', '家', '#f2c21a', 2, 2, 0.4);
  poi('tea', '茶屋「雨宿り」', '茶', '#7dff6a', 2, 3, 0.55);
  poi('gun', '金物屋(裏口)', '銃', '#ff5a4a', 4, 2, 0.4);
  poi('gun', '釣具屋(裏口)', '銃', '#ff5a4a', 0, 3, 0.5);
  poi('bath', '銭湯「錆の湯」', '湯', '#35e0ff', 2, 1, 0.5);
  poi('bath', '銭湯「月見湯」', '湯', '#35e0ff', 5, 4, 0.5);
  poi('garage', '板金屋', '修', '#ffa23a', 2, 5, 0.5);
  poi('garage', '板金屋 東店', '修', '#ffa23a', 7, 3, 0.5);
  poi('clinic', '夜間診療所', '医', '#ffffff', 4, 3, 0.5);
  poi('depot', '運送屋', '運', '#c46bff', 1, 3, 0.5);
  poi('food', 'おにぎり屋', '食', '#ffd9a0', 3, 3, 0.5, 1);
  poi('food', '里の直売所', '食', '#ffd9a0', 9, 3, 0.4);
  poi('gun', '猟具店', '銃', '#ff5a4a', 9, 3, 0.75);
  /* 桟橋のボートと島 */
  const moor = (x, y, a, type) => World.parking.push({ x, y, a, k: 0, type });
  moor(1350, H - 20, Math.PI / 2, 'boat'); moor(1456, H - 20, Math.PI / 2, 'boat'); moor(4050, 10, -Math.PI / 2, 'boat'); moor(4156, 20, -Math.PI / 2, 'speedboat');
  moor(7650, H - 20, Math.PI / 2, 'boat'); moor(7756, H - 20, Math.PI / 2, 'speedboat'); moor(W, 2530, 0, 'boat'); moor(W + 10, 2636, 0, 'speedboat'); moor(3246, 6440, -Math.PI / 2, 'boat');
  PIERS.forEach((p, i) => { World.labels.push({ x: p.x + p.w / 2, y: p.y + p.h / 2, icon: '船', col: '#7fd0e8' }); World.lamps.push({ x: p.x + (p.w > p.h ? p.w - 12 : p.w / 2), y: p.y + (p.w > p.h ? p.h / 2 : i === 1 || i === 4 ? 12 : p.h - 12) }); });
  solid(ISLE.x + 120, ISLE.y - 60, 52, 52, 125, 'crate', { col: '#e8e2d3' }); solid(ISLE.x - 190, ISLE.y - 30, 110, 74, 28, 'bldg', { col: '#6b5a4a', seed: 9, dist: 'home' });
  World.lamps.push({ x: ISLE.x + 146, y: ISLE.y + 14 }, { x: ISLE.x - 130, y: ISLE.y + 66 }); World.labels.push({ x: ISLE.x, y: ISLE.y + 110, icon: '島', col: '#e8dca8' });
  for (let k = 0; k < 26; k++) { const a = rr(0, TAU), d = rr(0.45, 0.85), x = ISLE.x + Math.cos(a) * ISLE.rx * d, y = ISLE.y + Math.sin(a) * ISLE.ry * d; if (Math.abs(x - ISLE.x) > 60) World.trees.push({ x, y, r: rr(16, 27), c: Math.floor(R() * 2) }); }
  World.loot.push({ t: 'cash', n: 1500, x: ISLE.x + 146, y: ISLE.y + 40 }, { t: 'ammo', w: 'shotgun', n: 24, x: ISLE.x + 180, y: ISLE.y + 44 });
  poi('mart', '深夜商店', '店', '#8fe3a0', 4, 1, 0.5); poi('mart', '深夜商店 坂上店', '店', '#8fe3a0', 6, 1, 0.45); poi('mart', '深夜商店 港店', '店', '#8fe3a0', 1, 4, 0.5);
  poi('pawn', '質屋「三日月」', '質', '#e0b0ff', 3, 1, 0.5); poi('pawn', '質屋「五光」', '質', '#e0b0ff', 6, 4, 0.5);
  poi('police', '雨錆警察署', '警', '#6fa8ff', 3, 1, 0.5, 1); poi('police', '東警察署', '警', '#6fa8ff', 6, 2, 0.25);
  World.pois.filter((q) => q.id === 'police').forEach((q) => World.neons.push({ x: q.x + 46, y: q.y - 22, z: 30, text: '警察署', col: '#5f9dff', owner: null }));
  poi('work', '職業紹介所', '職', '#ffd0e0', 2, 0, 0.5); poi('work', '職業紹介所 東窓口', '職', '#ffd0e0', 7, 2, 0.5);
  poi('dealer', '中古車店', '車', '#ffc531', 7, 4, 0.5);
  [[5, 1, 0.3], [6, 2, 0.6], [7, 1, 0.5], [0, 1, 0.5], [0, 0, 0.6], [5, 6, 0.5], [9, 3, 0.15]].forEach(([i, j, t]) => poi('house', '民家', '戸', '#9aa4b0', i, j, t));
  [[8, 0], [8, 3], [9, 2]].forEach(([i, j]) => poi('farm', '農家の手伝い', '畑', '#a9d66b', i, j, 0.5));
  PIERS.forEach((p, i) => World.pois.push({ id: 'fish', name: '釣りをする', icon: '釣', col: '#7fd0e8', x: p.w > p.h ? p.x + p.w - 30 : p.x + p.w / 2, y: p.w > p.h ? p.y + p.h / 2 : i === 1 || i === 4 ? p.y + 30 : p.y + p.h - 30 }));
  /* 部屋の中。棚は視線をさえぎる高さ、カウンターは低い */
  ['gun', 'food', 'mart', 'pawn', 'house'].forEach((type, n) => {
    const X = ROOM_X + n * 700, Y = 1000, q = { type, x: X, y: Y, w: RMW, h: RMH, slots: [], door: { x: X + 200, y: Y + RMH - 26 } }; World.rooms[type] = q;
    const wc = { gun: '#6a5a4a', food: '#9a7a55', mart: '#7f958c', pawn: '#6c5a7c', house: '#8f8470' }[type]; q.floor = { gun: '#8a7a66', food: '#b59a74', mart: '#c9cfca', pawn: '#8c7c94', house: '#b39a72' }[type];
    solid(X, Y, RMW, 10, 34, 'wall', { col: wc }); solid(X, Y + RMH - 10, RMW, 10, 34, 'wall', { col: wc }); solid(X, Y, 10, RMH, 34, 'wall', { col: wc }); solid(X + RMW - 10, Y, 10, RMH, 34, 'wall', { col: wc });
    if (type === 'house') {
      solid(X + 230, Y + 10, 8, 105, 30, 'wall', { col: wc }); solid(X + 230, Y + 185, 8, 105, 30, 'wall', { col: wc });
      solid(X + 310, Y + 24, 100, 58, 10, 'bed', { col: '#7f9ab5' }); solid(X + 40, Y + 30, 96, 28, 24, 'shelf', { col: '#7a5a3a' }); solid(X + 80, Y + 130, 70, 44, 12, 'crate', { col: '#8f6b42' }); solid(X + 390, Y + 190, 30, 70, 24, 'shelf', { col: '#7a5a3a' });
      q.slots = [[62, 44], [112, 44], [100, 152], [132, 152], [405, 208], [405, 242]].map(([x, y]) => ({ x: X + x, y: Y + y })); q.bed = { x: X + 360, y: Y + 52 }; q.path = [[300, 140], [190, 100], [50, 110], [60, 230], [190, 220], [330, 220]].map(([x, y]) => ({ x: X + x, y: Y + y }));
      q.door = { x: X + 160, y: Y + RMH - 26 };
    } else {
      solid(X + 330, Y + 40, 18, 130, 13, 'counter', { col: '#8f6b42' }); q.clerk = { x: X + 385, y: Y + 105 }; q.counter = { x: X + 312, y: Y + 105 };
      for (let k = 0; k < 3; k++) { solid(X + 40, Y + 44 + k * 72, 220, 20, 24, 'shelf', { col: type === 'mart' ? '#d5dad6' : '#8a6a48' }); for (let i = 0; i < 5; i++) q.slots.push({ x: X + 62 + i * 44, y: Y + 54 + k * 72 }); }
      q.path = [[290, 80], [60, 96], [150, 168], [290, 240], [60, 240]].map(([x, y]) => ({ x: X + x, y: Y + y }));
    }
  });
  /* 団地と廃墟。宇宙人の子供と魔法陣がある */
  { const X = ROOM_X + 3500, Y = 1000, w = 620, h = 380, c = { col: '#7d8791' }, q = World.rooms.apart = { type: 'apart', odd: true, x: X, y: Y, w, h, floor: '#a59a86', slots: [], spots: [], beds: [], door: { x: X + 42, y: Y + 186 }, path: [[90, 190], [300, 190], [560, 190]].map(([a, b]) => ({ x: X + a, y: Y + b })) };
    const W_ = (a, b, k, l) => solid(X + a, Y + b, k, l, 32, 'wall', c); W_(0, 0, w, 10); W_(0, h - 10, w, 10); W_(0, 0, 10, h); W_(w - 10, 0, 10, h); W_(210, 10, 8, 150); W_(412, 10, 8, 150); W_(210, 222, 8, 148); W_(412, 222, 8, 148);
    for (const y of [156, 218]) { W_(10, y, 100, 8); W_(154, y, 160, 8); W_(358, y, 156, 8); W_(558, y, 52, 8); }
    [10, 218, 420].forEach((x, i) => { for (const top of [1, 0]) { const y = top ? 10 : h - 32; for (const k of [14, 132]) { solid(X + x + k, Y + y, 46, 22, 26, 'shelf', { col: '#8a6a48' }); q.spots.push({ x: X + x + k + 23, y: Y + y + 11 }); } solid(X + x + 14, Y + (top ? 92 : 240), 62, 40, 9, 'bed', { col: ['#7f9ab5', '#b58a7f', '#8fae86'][i] }); q.beds.push({ x: X + x + 45, y: Y + (top ? 112 : 260) }); solid(X + x + 124, Y + (top ? 76 : 276), 36, 28, 12, 'crate', { col: '#8f6b42' }); } });
  }
  { const X = ROOM_X + 4500, Y = 1000, w = 660, h = 420, c = { col: '#59554f' }, q = World.rooms.ruin = { type: 'ruin', odd: true, x: X, y: Y, w, h, floor: '#8b8474', slots: [], spots: [], beds: [], door: { x: X + 60, y: Y + h - 26 }, circle: { x: X + 560, y: Y + 210 }, zomb: [[270, 80], [330, 330], [400, 200], [230, 210], [500, 90]].map(([a, b]) => ({ x: X + a, y: Y + b })) };
    const W_ = (a, b, k, l) => solid(X + a, Y + b, k, l, 32, 'wall', c); W_(0, 0, w, 10); W_(0, h - 10, w, 10); W_(0, 0, 10, h); W_(w - 10, 0, 10, h); W_(150, 10, 10, 120); W_(150, 200, 10, 210); W_(440, 10, 10, 150); W_(440, 262, 10, 148); W_(160, 260, 110, 10); W_(330, 260, 40, 10);
    for (const [x, y] of [[40, 14], [200, 14], [330, 14], [200, 384], [360, 384], [580, 14]]) { solid(X + x, Y + y, 50, 22, 26, 'shelf', { col: '#5a4a3a' }); q.spots.push({ x: X + x + 25, y: Y + y + 11 }); }
    for (const [x, y, k] of [[70, 200, 22], [285, 150, 26], [390, 300, 20], [500, 340, 24]]) solid(X + x, Y + y, k, k * 0.8, 9, 'crate', { col: '#6d675e' });
  }
  poi('apart', '雨錆第三団地', '団', '#9af0b4', 5, 2, 0.5); poi('ruin', '港の廃病院', '廃', '#c98bff', 0, 3, 0.85); poi('ruin', '森の廃墟', '廃', '#c98bff', 10, 2, 0.2);
  { const r = World.ruinAt = World.pois[World.pois.length - 1]; solid(r.x - 95, r.y - 158, 190, 118, 38, 'bldg', { col: '#4e4b45', seed: 5, dist: 'office' }); World.trees = World.trees.filter((t) => Math.abs(t.x - r.x) > 120 || Math.abs(t.y - r.y + 100) > 95); }
  poi('scrap', '解体屋', '解', '#b9b3a5', 0, 4, 0.5);

  World.solids.forEach((s) => {
    for (let gx = Math.floor(s.x / GC); gx <= Math.floor((s.x + s.w) / GC); gx++) for (let gy = Math.floor(s.y / GC); gy <= Math.floor((s.y + s.h) / GC); gy++) {
      const k = gx + gy * 1000; if (!World.grid.has(k)) World.grid.set(k, []); World.grid.get(k).push(s);
    }
  });
})();

function isWater(x, y) {
  if (x > ROOM_X - 100) return false;
  for (const p of PIERS) if (x > p.x && x < p.x + p.w && y > p.y && y < p.y + p.h) return false;
  if (y > H && ((x - ISLE.x) / ISLE.rx) ** 2 + ((y - ISLE.y) / ISLE.ry) ** 2 < 1) return false;
  if (x < COAST || y < COAST || x > W - COAST || y > H - COAST) return true;
  if (x > CANAL.x0 && x < CANAL.x1 && y > 196 && y < 288) return false;   // 鉄橋
  if (x > CANAL.x0 && x < CANAL.x1) return !CANAL.bridges.some((j) => Math.abs(y - YS[j]) < RW + 8);
  return false;
}
const EMPTY = [];
const cellAt = (x, y) => World.grid.get(Math.floor(x / GC) + Math.floor(y / GC) * 1000) || EMPTY;
function solidAt(x, y, minZ = 0) {
  for (const s of cellAt(x, y)) if (s.z > minZ && x > s.x && x < s.x + s.w && y > s.y && y < s.y + s.h) return s;
  return null;
}
/* 円を建物の外へ押し出す。当たっていれば {x,y,nx,ny} */
function pushOut(x, y, r) {
  let hit = null;
  const seen = new Set();
  for (const [ox, oy] of [[-r, -r], [r, -r], [-r, r], [r, r]]) for (const s of cellAt(x + ox, y + oy)) {
    if (seen.has(s)) continue; seen.add(s);
    const cx = clamp(x, s.x, s.x + s.w), cy = clamp(y, s.y, s.y + s.h);
    let dx = x - cx, dy = y - cy, d = hyp(dx, dy);
    if (d >= r) continue;
    if (d < 0.001) {
      const l = x - s.x, rt = s.x + s.w - x, t = y - s.y, b = s.y + s.h - y, m = Math.min(l, rt, t, b);
      dx = m === l ? -1 : m === rt ? 1 : 0; dy = dx ? 0 : m === t ? -1 : 1; x += dx * (m + r); y += dy * (m + r);
    } else { dx /= d; dy /= d; x = cx + dx * r; y = cy + dy * r; }
    hit = { x, y, nx: dx, ny: dy, s };
  }
  return hit;
}
function los(x0, y0, x1, y1) {
  const d = hyp(x1 - x0, y1 - y0), n = Math.ceil(d / 14);
  for (let k = 1; k < n; k++) if (solidAt(lerp(x0, x1, k / n), lerp(y0, y1, k / n), 20)) return false;
  return true;
}
function freeSpot(x, y, r = 12) {
  for (let k = 0; k < 400; k++) {
    const a = k * 2.4, d = Math.sqrt(k) * 12, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
    if (!isWater(px, py) && !pushOut(px, py, r)) return { x: px, y: py };
  }
  return { x, y };
}
const nearestNode = (x, y) => { let b = null, m = 1e9; for (const n of World.nodes) { if (!n.links.length) continue; const d = hyp(n.x - x, n.y - y); if (d < m) { m = d; b = n; } } return b; };
function nextNode(from, to) {
  if (from === to) return to;
  const prev = new Map([[to.id, null]]), q = [to.id];
  while (q.length) { const c = q.shift(); for (const l of World.nodes[c].links) if (!prev.has(l)) { prev.set(l, c); if (l === from.id) return World.nodes[c]; q.push(l); } }
  return to;
}
/* 信号。'v' = 南北が青、'h' = 東西が青、null = 切り替わり中 */
function lightOf(n) { const t = (G.t + n.phase) % 18; return t < 7.5 ? 'v' : t < 9 ? null : t < 16.5 ? 'h' : null; }
const blockOf = (i, j) => World.blocks.find((b) => b.i === i && b.j === j);
