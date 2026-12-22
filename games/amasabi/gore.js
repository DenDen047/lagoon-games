'use strict';
/* 血しぶき・肉片・血だまり。地面の汚れは 512px ごとの canvas に焼きつける */
const DC = 512;
const Decals = {
  map: new Map(),
  chunk(cx, cy, make) {
    const k = cx + cy * 100; let c = this.map.get(k);
    if (!c && make) {
      const cv = document.createElement('canvas'); cv.width = cv.height = DC;
      c = { cv, g: cv.getContext('2d'), cx, cy, used: G.t }; c.g.translate(-cx * DC, -cy * DC); this.map.set(k, c);
      if (this.map.size > 48) { let o = null; for (const [q, v] of this.map) if (!o || v.used < o[1].used) o = [q, v]; this.map.delete(o[0]); }
    }
    if (c) c.used = G.t;
    return c;
  },
  stamp(x, y, r, fn) {
    for (let cx = Math.floor((x - r) / DC); cx <= Math.floor((x + r) / DC); cx++) for (let cy = Math.floor((y - r) / DC); cy <= Math.floor((y + r) / DC); cy++) {
      const c = this.chunk(cx, cy, true); c.g.save(); fn(c.g); c.g.restore();
    }
  },
  /* 雨が少しずつ血を洗い流す */
  wash() {
    for (const c of this.map.values()) { c.g.globalCompositeOperation = 'destination-out'; c.g.fillStyle = 'rgba(0,0,0,0.05)'; c.g.fillRect(c.cx * DC, c.cy * DC, DC, DC); c.g.globalCompositeOperation = 'source-over'; }
  },
};
const BLOOD = ['#8f0a12', '#a50e17', '#74060d', '#b8141d'];

function bloodDot(x, y, r) { Decals.stamp(x, y, r, (g) => { g.fillStyle = pick(BLOOD); g.globalAlpha = 0.85; g.beginPath(); g.ellipse(x, y, r, r * rand(0.6, 1), rand(0, 3), 0, TAU); g.fill(); }); }
function bloodStreak(x0, y0, x1, y1, w, a = 0.7) {
  Decals.stamp((x0 + x1) / 2, (y0 + y1) / 2, hyp(x1 - x0, y1 - y0) / 2 + w, (g) => { g.strokeStyle = BLOOD[2]; g.globalAlpha = a; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); });
}
function skid(x0, y0, x1, y1) { Decals.stamp((x0 + x1) / 2, (y0 + y1) / 2, 12, (g) => { g.strokeStyle = 'rgba(10,12,14,0.35)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }); }
function scorch(x, y, r) {
  Decals.stamp(x, y, r, (g) => { const q = g.createRadialGradient(x, y, 2, x, y, r); q.addColorStop(0, 'rgba(8,6,5,0.85)'); q.addColorStop(1, 'rgba(8,6,5,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); });
}

/* ang の向きへ血を飛ばす。n は量 */
function spray(x, y, ang, n, spread = 0.6, speed = 170) {
  if (!G.gore) { puff(x, y, 3, '#c9c4b8'); return; }
  for (let i = 0; i < n; i++) {
    const a = ang + rand(-spread, spread), v = rand(0.2, 1) * speed;
    G.parts.push({ t: 'blood', x, y, z: rand(6, 12), vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(10, 90), r: rand(0.8, 3), life: 2, c: pick(BLOOD) });
  }
  const p = G.player;
  if (p && !p.car && !p.dead && hyp(p.x - x, p.y - y) < 62) p.blood = clamp(p.blood + n * 0.0065, 0, 1);
}
function gib(x, y, type, ang, sp, col) {
  if (!G.gore) return;
  const a = ang + rand(-0.8, 0.8), v = sp * rand(0.4, 1);
  G.gibs.push({ x, y, z: 9, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(50, 170), a: rand(0, TAU), s: rand(-12, 12), type, col, life: 9, px: x, py: y });
}
function gibAll(p, ang, sp) {
  const spreadA = () => ang + rand(-1.6, 1.6);
  if (!p.miss.head) gib(p.x, p.y, 'head', spreadA(), sp, p.look);
  if (!p.miss.armL) gib(p.x, p.y, 'arm', spreadA(), sp, p.look);
  if (!p.miss.armR) gib(p.x, p.y, 'arm', spreadA(), sp, p.look);
  gib(p.x, p.y, 'leg', spreadA(), sp, p.look); gib(p.x, p.y, 'leg', spreadA(), sp, p.look);
  gib(p.x, p.y, 'gut', spreadA(), sp * 0.5, p.look); gib(p.x, p.y, 'rib', spreadA(), sp * 0.6, p.look);
  for (let i = 0; i < 9; i++) gib(p.x, p.y, 'meat', spreadA(), sp, p.look);
  spray(p.x, p.y, ang, 60, Math.PI, 260); Snd.play('splat', p.x, p.y);
  if (G.gore) G.pools.push({ x: p.x, y: p.y, r: 4, max: rand(20, 28), s: rand(0, 99) });
}
function puff(x, y, n, c, sp = 40) { for (let i = 0; i < n; i++) { const a = rand(0, TAU), v = rand(0.2, 1) * sp; G.parts.push({ t: 'puff', x, y, z: 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 0, r: rand(2, 5), life: rand(0.3, 0.8), max: 0.8, c }); } }
function sparks(x, y, n) { for (let i = 0; i < n; i++) { const a = rand(0, TAU), v = rand(60, 260); G.parts.push({ t: 'spark', x, y, z: 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 0, r: 1, life: rand(0.1, 0.35), c: '#ffd27a' }); } }

function drawPool(g, p) {
  g.fillStyle = '#6d050c'; g.beginPath();
  for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU, r = p.r * (0.8 + 0.25 * Math.sin(p.s + (i % 14) * 2.3)); g.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); }
  g.fill();
  g.fillStyle = 'rgba(190,24,34,0.5)'; g.beginPath(); g.ellipse(p.x - p.r * 0.2, p.y - p.r * 0.2, p.r * 0.45, p.r * 0.32, 0.5, 0, TAU); g.fill();
}
function drawGib(g, b) {
  g.save(); g.translate(b.x, b.y - b.z * 0.4); g.rotate(b.a); const s = 1 + b.z / 90; g.scale(s, s);
  const L = b.col;
  if (b.type === 'head') { g.fillStyle = '#7c0a10'; g.fillRect(-5.5, -2, 4, 4); g.fillStyle = L.skin; g.beginPath(); g.arc(0, 0, 4.3, 0, TAU); g.fill(); g.fillStyle = L.hair; g.beginPath(); g.arc(-0.8, 0, 4, 1.4, TAU - 1.4); g.fill(); }
  else if (b.type === 'arm' || b.type === 'leg') {
    const len = b.type === 'arm' ? 10 : 13;
    g.fillStyle = b.type === 'arm' ? L.top : L.pants; g.fillRect(-len / 2, -1.9, len * 0.7, 3.8); g.fillStyle = b.type === 'arm' ? L.skin : '#16181c'; g.fillRect(len * 0.2, -1.7, len * 0.32, 3.4);
    g.fillStyle = '#a50e17'; g.fillRect(-len / 2 - 2, -1.8, 2.5, 3.6); g.fillStyle = '#efe6d2'; g.fillRect(-len / 2 - 2.8, -0.7, 1.8, 1.4);
  } else if (b.type === 'gut') { g.strokeStyle = '#b8505a'; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-7, 0); g.bezierCurveTo(-3, -8, -1, 8, 3, 0); g.bezierCurveTo(5, -5, 8, 2, 10, 5); g.stroke(); }
  else if (b.type === 'rib') { g.fillStyle = L.top; g.fillRect(-5, -6, 8, 12); g.fillStyle = '#8f0a12'; g.fillRect(-1, -6, 5, 12); g.strokeStyle = '#efe6d2'; g.lineWidth = 1; for (let i = -4; i <= 4; i += 2.6) { g.beginPath(); g.moveTo(0, i); g.lineTo(5.5, i + 0.6); g.stroke(); } }
  else { g.fillStyle = '#a5141d'; g.beginPath(); g.ellipse(0, 0, 2.8, 1.8, 0, 0, TAU); g.fill(); g.fillStyle = '#d2606a'; g.fillRect(-1, -0.7, 1.6, 1); }
  g.restore();
}
function updateGore(dt) {
  for (const p of G.parts) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.t === 'blood') { p.vz -= 420 * dt; p.z += p.vz * dt; if (p.z <= 0 || solidAt(p.x, p.y, 10)) { p.life = 0; if (!isWater(p.x, p.y)) bloodDot(p.x, p.y, p.r * 1.35); } }
    else if (p.t !== 'spark') { p.vx *= 0.96; p.vy *= 0.96; }
  }
  G.parts = G.parts.filter((p) => p.life > 0); if (G.parts.length > 900) G.parts.splice(0, G.parts.length - 900);
  for (const b of G.gibs) {
    b.life -= dt; b.vz -= 480 * dt; b.z += b.vz * dt; b.x += b.vx * dt; b.y += b.vy * dt;
    if (solidAt(b.x, b.y, 10)) { b.x -= b.vx * dt; b.y -= b.vy * dt; b.vx *= -0.3; b.vy *= -0.3; }
    if (b.z <= 0) {
      b.z = 0; if (b.vz < -60) { b.vz *= -0.35; bloodDot(b.x, b.y, rand(2, 4)); } else b.vz = 0;
      const f = Math.exp(-6 * dt); b.vx *= f; b.vy *= f; b.s *= f;
      if (hyp(b.x - b.px, b.y - b.py) > 4) { bloodStreak(b.px, b.py, b.x, b.y, 2.4, 0.6); b.px = b.x; b.py = b.y; }
    } else { b.px = b.x; b.py = b.y; }
    b.a += b.s * dt;
    if (b.life <= 0 && !isWater(b.x, b.y)) Decals.stamp(b.x, b.y, 14, (g) => drawGib(g, b));
  }
  G.gibs = G.gibs.filter((b) => b.life > 0 && !(b.z <= 0 && isWater(b.x, b.y)));
  for (const p of G.pools) { p.r += (p.max - p.r) * dt * 0.55; if (p.r > p.max * 0.93) { p.done = true; Decals.stamp(p.x, p.y, p.max * 1.2, (g) => drawPool(g, p)); } }
  G.pools = G.pools.filter((p) => !p.done);
  G.washT = (G.washT || 0) + dt; if (G.washT > 14) { G.washT = 0; Decals.wash(); }
}
