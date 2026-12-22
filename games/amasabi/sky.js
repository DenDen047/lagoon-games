'use strict';
/* 時刻・季節・天気。1 日は 12 分、季節は 2 日ごとに変わる */
const SEASONS = ['春', '夏', '秋', '冬'], WX = { clear: '晴れ', cloud: '曇り', rain: '雨', storm: '大雨', snow: '雪', fog: '霧' };
const WODDS = [{ clear: 5, cloud: 3, rain: 2, fog: 1 }, { clear: 6, cloud: 2, rain: 1, storm: 2 }, { clear: 5, cloud: 3, rain: 2, fog: 1 }, { clear: 3, cloud: 2, snow: 6 }];
const LEAF = [[['#4c6b3f', '#66884f', '#86a864'], ['#5d7a3f', '#7d9a51', '#9cb968'], ['#a8597c', '#d083a4', '#f0b4cb']], [['#2f5238', '#3f6b45', '#548355'], ['#3b5230', '#516e3b', '#6b8a49'], ['#2f5a3a', '#42774b', '#5d955c']], [['#7a4a22', '#a8692c', '#cf8f3c'], ['#7c3322', '#a94a2c', '#cf6a3a'], ['#8a6a24', '#b8902f', '#dcb548']], [['#4a4038', '#5c5148', '#6e6359'], ['#33473a', '#435b4a', '#566f5b'], ['#4a4038', '#5c5148', '#6e6359']]];
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const Sky = {
  hour: 21, day: 1, w: 'rain', left: 90, rain: 1, snow: 0, cloud: 1, fog: 0, depth: 0, wetness: 1, n: 1, season: 0,
  start(s) { Object.assign(this, { hour: 8, day: 1, w: 'clear', left: 110, rain: 0, snow: 0, cloud: 0, fog: 0, depth: 0, wetness: 0 }, s || {}); this.season = Math.floor((this.day - 1) / 2) % 4; this.tick(0); },
  save() { return { hour: this.hour, day: this.day, w: this.w, left: this.left, depth: this.depth, wetness: this.wetness }; },
  roll() { const L = WODDS[this.season], sum = Object.values(L).reduce((a, b) => a + b, 0); let q = Math.random() * sum; for (const k of Object.keys(L)) { q -= L[k]; if (q <= 0) { this.w = k; break; } } this.left = rand(70, 160); },
  skip(h) { this.hour += h; while (this.hour >= 24) { this.hour -= 24; this.newDay(); } this.roll(); this.tick(99); },
  newDay() { this.day++; const s = Math.floor((this.day - 1) / 2) % 4; if (s !== this.season) { this.season = s; UI.toast(`${SEASONS[s]}になった`, 4000); if (s === 3) this.w = 'snow'; } },
  tick(dt) {
    const e = 1 - Math.exp(-dt * 0.35), w = this.w; this.rain += ((w === 'storm' ? 1.6 : w === 'rain' ? 0.8 : 0) - this.rain) * e; this.snow += ((w === 'snow' ? 1 : 0) - this.snow) * e; this.cloud += ((w === 'clear' ? 0 : w === 'storm' ? 1.2 : 0.75) - this.cloud) * e; this.fog += ((w === 'fog' ? 1 : 0) - this.fog) * e;
    if (dt > 50) this.depth = w === 'snow' ? 1 : this.season === 3 ? this.depth : 0; else this.depth = clamp(this.depth + dt * (this.snow * 0.03 - (this.season === 3 ? 0.002 : 0.02) - this.rain * 0.03), 0, 1);
    this.wetness = dt > 50 ? +(w === 'rain' || w === 'storm') : clamp(this.wetness + dt * (this.rain > 0.1 ? 0.05 * this.rain : -0.012), 0, 1);   // 雨がやむと水たまりは乾く
    const h = this.hour; this.n = 1 - smooth(5, 7.2, h) * (1 - smooth(17.2, 19.6, h));
  },
  update(dt) { this.hour += dt / 30; if (this.hour >= 24) { this.hour -= 24; this.newDay(); } this.left -= dt; if (this.left <= 0) this.roll(); this.tick(dt); },
  amb(wild) { const n = this.n, dusk = 4 * n * (1 - n), c = this.cloud, D = [246 - 52 * c, 246 - 44 * c, 244 - 30 * c], N = [lerp(83, 128, wild), lerp(95, 140, wild), lerp(134, 176, wild)], T = [26, -14, -46]; return `rgb(${[0, 1, 2].map((i) => Math.round(clamp(lerp(D[i], N[i], n) + T[i] * dusk, 0, 255))).join(',')})`; },
  label() { const m = Math.floor(this.hour % 1 * 6) * 10; return `${SEASONS[this.season]} ${this.day}日目　${Math.floor(this.hour)}:${String(m).padStart(2, '0')}　${WX[this.w]}`; },
  wet: () => Sky.rain > 0.15 || Sky.snow > 0.3,
  /* 積もった雪。建物と人の下に敷く */
  ground(g) {
    const d = this.depth; if (d < 0.03) return; g.fillStyle = `rgba(236,242,250,${0.34 * d})`; g.beginPath(); g.rect(COAST, COAST, CANAL.x0 - COAST, H - COAST * 2); g.rect(CANAL.x1, COAST, W - COAST - CANAL.x1, H - COAST * 2); for (const j of CANAL.bridges) g.rect(CANAL.x0, YS[j] - RW, CANAL.x1 - CANAL.x0, RW * 2); g.fill();
    const v = view(); g.fillStyle = `rgba(242,247,252,${0.62 * d})`; g.beginPath(); for (const b of World.blocks) if (b.x < v.x1 && b.x + b.w > v.x0 && b.y < v.y1 && b.y + b.h > v.y0) g.rect(b.x, b.y, b.w, b.h); g.fill(); g.beginPath(); g.ellipse(ISLE.x, ISLE.y, ISLE.rx, ISLE.ry, 0, 0, TAU); g.fill();
  },
  flakes: Array.from({ length: 190 }, () => ({ x: Math.random(), y: Math.random(), s: Math.random() })),
  fall(g, dt) {
    if (this.fog > 0.02) { g.fillStyle = `rgba(196,204,214,${0.34 * this.fog})`; g.fillRect(0, 0, VW, VH); } if (this.snow < 0.03) return;
    g.fillStyle = 'rgba(248,251,255,0.9)'; g.beginPath(); const n = this.flakes.length * Math.min(1, this.snow); for (let i = 0; i < n; i++) { const f = this.flakes[i]; f.y += dt * G.ts * (0.05 + f.s * 0.09); f.x += dt * G.ts * Math.sin(G.t * 0.8 + i) * 0.03; if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); } const x = f.x * VW, y = f.y * VH, r = 1 + f.s * 2; g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } g.fill();
  },
};
