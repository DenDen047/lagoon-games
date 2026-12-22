'use strict';
/* 雨錆市の地形。道路の格子・運河・街区・建物・歩道の道筋を作る */
const W = 6400, H = 5600, RW = 54, SW = 28, COAST = 150;
const XS = [420, 1050, 1750, 2350, 3150, 3850, 4450, 5100, 5900];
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
];
const NEON = ['#ff3b6b', '#35e0ff', '#ffc531', '#7dff6a', '#c46bff', '#ff7a2f'];
const SIGNS = ['酒', '質', '湯', '薬', '麻雀', '寿司', 'スナック', '占い', '深夜喫茶', 'おでん', '電気', '金融', 'ビリヤード', '焼鳥', '宿', '古着'];

const World = { solids: [], blocks: [], trees: [], lamps: [], puddles: [], parking: [], walk: [], pois: [], deco: [], grid: new Map(), nodes: [], neons: [] };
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
      if (blk.kind === 'park') park(lot); else if (blk.kind === 'yard') yard(lot); else if (blk.kind === 'market') market(lot); else lots(lot, blk.kind);
      // 街灯
      for (let x = a + 70; x < b - 30; x += 230) World.lamps.push({ x, y: y0 + 5 }, { x: x + 60, y: y1 - 5 });
      for (let y = y0 + 130; y < y1 - 60; y += 230) World.lamps.push({ x: a + 5, y }, { x: b - 5, y: y + 50 });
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
  for (let k = 0; k < 90; k++) {
    const side = k % 4, t = rr(0.05, 0.95);
    const x = side === 0 ? rr(190, 310) : side === 1 ? rr(W - 310, W - 190) : 200 + t * (W - 400), y = side === 2 ? rr(190, 310) : side === 3 ? rr(H - 310, H - 190) : 200 + t * (H - 400);
    if (x > CANAL.x0 - 60 && x < CANAL.x1 + 60) continue;
    if (R() < 0.6) World.trees.push({ x, y, r: rr(15, 24), c: Math.floor(R() * 3) });
    else solid(x - 14, y - 10, 28, 20, 14, 'crate', { col: '#8a6b45' });
  }
  for (let x = 480; x < W - 400; x += 260) World.lamps.push({ x, y: YS[0] - RW - 6 }, { x, y: YS[NY - 1] + RW + 6 });
  for (let y = 480; y < H - 400; y += 260) World.lamps.push({ x: XS[0] - RW - 6, y }, { x: XS[NX - 1] + RW + 6, y });
  World.lamps = World.lamps.filter((l) => l.x < CANAL.x0 - 4 || l.x > CANAL.x1 + 4);

  // 水たまり。近くのネオンの色を映す
  for (let k = 0; k < 900; k++) {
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
  poi('scrap', '解体屋', '解', '#b9b3a5', 0, 4, 0.5);

  World.solids.forEach((s) => {
    for (let gx = Math.floor(s.x / GC); gx <= Math.floor((s.x + s.w) / GC); gx++) for (let gy = Math.floor(s.y / GC); gy <= Math.floor((s.y + s.h) / GC); gy++) {
      const k = gx + gy * 1000; if (!World.grid.has(k)) World.grid.set(k, []); World.grid.get(k).push(s);
    }
  });
})();

function isWater(x, y) {
  if (x < COAST || y < COAST || x > W - COAST || y > H - COAST) return true;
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
