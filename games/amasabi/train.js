'use strict';
/* 海沿いを走る電車。2 本の線路を 1 編成ずつ往復する */
const RAIL = { y0: 200, y1: 284, x0: 260, x1: W - 260, tracks: [221, 263], cars: 4, l: 104, w: 30 };
const STATIONS = [['潮見台', 760], ['雨錆中央', 2150], ['運河東', 3500], ['魚市場前', 5000], ['里山', 7300], ['基地前', 9250]].map(([name, x]) => ({ name, x }));
STATIONS.forEach((s) => { World.labels.push({ x: s.x, y: 310, icon: '駅', col: '#ffb27a' }); for (const d of [-190, -65, 65, 190]) World.lamps.push({ x: s.x + d, y: 340 }); });
World.trees = World.trees.filter((t) => t.y > 300 + t.r || t.y < RAIL.y0 - t.r).filter((t) => t.y > 380 || !STATIONS.some((s) => Math.abs(s.x - t.x) < 275));

const Trains = {
  list: RAIL.tracks.map((y, i) => ({ y, x: i ? STATIONS[4].x : STATIONS[1].x, dir: i ? -1 : 1, v: 0, stop: 6, at: i ? 4 : 1, col: i ? '#c9483a' : '#2f7f9c' })),
  len: RAIL.cars * (RAIL.l + 5),
  next(t) { let n = t.at + t.dir; if (n < 0 || n >= STATIONS.length) { t.dir *= -1; n = t.at + t.dir; } return n; },
  update(dt) {
    const p = G.player;
    for (const t of this.list) {
      if (t.stop > 0) { t.stop -= dt; t.v = 0; if (t.stop <= 0) { t.to = this.next(t); Snd.play('horn', t.x, t.y); } }
      else {
        const T = STATIONS[t.to], d = Math.abs(T.x - t.x), want = Math.min(520, Math.sqrt(2 * 130 * d) + 8);
        t.v += clamp(want - t.v, -200 * dt, 150 * dt); t.x += Math.sign(T.x - t.x) * Math.min(t.v * dt, d);
        if (d < 2) { t.x = T.x; t.at = t.to; t.stop = 7; t.v = 0; if (p.train === t) UI.toast(`${T.name}駅に着いた`); }
      }
      if (t.v > 40) this.hit(t);
      if (p.train === t) { p.x = t.x; p.y = t.y; p.vx = p.vy = 0; p.safe = Math.max(p.safe, 0.3); G.arrest = 0; }
    }
  },
  hit(t) {
    const h = this.len / 2, a = t.to > t.at ? 0 : Math.PI;
    for (const p of G.peds) if (!p.dead && !p.gone && !p.train && !p.car && Math.abs(p.y - t.y) < RAIL.w / 2 + 6 && Math.abs(p.x - t.x) < h + 4) hurtPed(p, 600, { type: 'crush', ang: a, by: null });
    for (const c of G.cars) if (!c.gone && Math.abs(c.y - t.y) < RAIL.w / 2 + c.T.w / 2 && Math.abs(c.x - t.x) < h + c.T.l / 2) { const s = c.y >= t.y ? 1 : -1; c.y = t.y + s * (RAIL.w / 2 + c.T.w / 2 + 2); c.vx = Math.cos(a) * t.v; c.vy = s * 130; c.spin = rand(-4, 4); Snd.play('crash', c.x, c.y); if (!c.dead) hurtCar(c, 170, null); }
  },
  near(p) { return this.list.find((t) => t.stop > 0.4 && Math.abs(p.y - t.y) < 100 && Math.abs(p.x - t.x) < this.len / 2 + 20); },
  board(t) { const p = G.player; if (G.money < 40) { UI.toast('切符代 ¥40 が足りない'); return; } G.money -= 40; p.train = t; Snd.play('cash'); UI.toast(`乗車。次は${STATIONS[this.next({ at: t.at, dir: t.dir })].name}`); },
  leave() { const p = G.player, t = p.train; p.train = null; const f = freeSpot(t.x + rand(-40, 40), 318, 8); p.x = f.x; p.y = f.y; },
  solids() { const out = []; for (const t of this.list) for (let i = 0; i < RAIL.cars; i++) out.push({ x: t.x - this.len / 2 + i * (RAIL.l + 5), y: t.y - RAIL.w / 2, w: RAIL.l, h: RAIL.w, z: 24, kind: 'train', col: '#d6d8d4', band: t.col }); return out; },
};
