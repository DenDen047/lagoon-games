'use strict';
/* 車の動き・交通・パトカー */
const CARS = {
  kei: { name: '軽自動車', l: 40, w: 20, max: 300, acc: 270, m: 0.8, hp: 90, val: 120, cols: ['#e6e2d6', '#9fc3c9', '#d99a9f', '#c5cf9a'] },
  sedan: { name: 'セダン', l: 48, w: 22, max: 360, acc: 310, m: 1, hp: 120, val: 220, cols: ['#8d949c', '#2e3f58', '#7c2830', '#d7d3c8', '#28332c'] },
  taxi: { name: 'タクシー', l: 48, w: 22, max: 365, acc: 320, m: 1, hp: 120, val: 200, cols: ['#1d6b52'] },
  sports: { name: 'スポーツカー', l: 48, w: 22, max: 510, acc: 500, m: 0.95, hp: 110, val: 700, cols: ['#d02f2f', '#e8e4da', '#5a2f8a', '#e07b1f'] },
  van: { name: 'バン', l: 54, w: 25, max: 310, acc: 250, m: 1.6, hp: 170, val: 260, cols: ['#d9d6cc', '#5b7486', '#746a58'] },
  truck: { name: 'トラック', l: 80, w: 28, max: 275, acc: 200, m: 3, hp: 280, val: 420, cols: ['#3c6f8f', '#a14836', '#7d7f55'] },
  police: { name: 'パトカー', l: 48, w: 22, max: 430, acc: 420, m: 1.15, hp: 150, val: 100, cols: ['#e9e9e6'] },
  tractor: { name: 'トラクター', l: 42, w: 24, max: 130, acc: 150, m: 1.5, hp: 180, val: 150, cols: ['#b8402f', '#2f6fa0'] },
  jeep: { name: '軍用ジープ', l: 46, w: 23, max: 390, acc: 370, m: 1.2, hp: 190, val: 380, cols: ['#5a6a3c'] },
  atruck: { name: '軍用トラック', l: 74, w: 28, max: 330, acc: 270, m: 3, hp: 380, val: 480, cols: ['#4f5d35'] },
  tank: { name: '戦車', l: 72, w: 40, max: 175, acc: 210, m: 9, hp: 1100, val: 1500, cols: ['#55633a'] },
  boat: { name: '漁船', l: 62, w: 24, max: 270, acc: 150, m: 1.6, hp: 170, val: 0, boat: true, cols: ['#e6e2d6', '#b9d0d4'] },
  speedboat: { name: 'モーターボート', l: 54, w: 20, max: 480, acc: 320, m: 1, hp: 120, val: 0, boat: true, cols: ['#d0402f', '#2f5f9a'] },
  pboat: { name: '警備艇', l: 60, w: 23, max: 430, acc: 330, m: 1.4, hp: 190, val: 0, boat: true, cols: ['#e9e9e6'] },
  swat: { name: '機動隊車両', l: 64, w: 27, max: 375, acc: 310, m: 2.4, hp: 320, val: 150, cols: ['#2f3d52'] },
};
function spawnCar(type, x, y, a, o = {}) {
  const T = CARS[type]; const c = Object.assign({ type, T, x, y, a, vx: 0, vy: 0, hp: T.hp, col: pick(T.cols), ai: 'none', driver: false, blood: 0, tire: 0, seed: irand(1, 9999), stuck: 0, rev: 0, thr: 0, str: 0, hb: false }, o);
  G.cars.push(c); return c;
}
const toLocal = (c, x, y) => { const dx = x - c.x, dy = y - c.y, s = Math.sin(c.a), k = Math.cos(c.a); return { x: dx * k + dy * s, y: -dx * s + dy * k }; };
const toWorld = (c, x, y) => { const s = Math.sin(c.a), k = Math.cos(c.a); return { x: c.x + x * k - y * s, y: c.y + x * s + y * k }; };
const carSpeed = (c) => hyp(c.vx, c.vy);
const circlesOf = (c) => { const r = c.T.w / 2, o = c.T.l / 2 - r; return [toWorld(c, o, 0), toWorld(c, 0, 0), toWorld(c, -o, 0)]; };

function hurtCar(c, d, by) {
  if (c.dead) return; c.hp -= d; if (by) c.by = by;
  if (c.driver && c.ai === 'traffic') c.panic = 6;
  if (by === G.player && c.cops) addHeat(d * 0.01);
  if (c.hp <= 0 && !c.fuse) c.fuse = by && d > 40 ? 0.15 : 2.6;
}
function wreck(c) {
  c.dead = true; c.ai = 'none'; c.siren = false; const by = c.by || null; G.stats.cars++;
  const had = c === G.player.car, vip = c.vip, drv = c.driver && !had;
  c.driver = false; c.vip = null; explode(c.x, c.y, by);
  if (had) { const p = G.player; p.car = null; p.armor = 0; hurtPed(p, 999, { type: 'boom', ang: rand(0, TAU), by }); }
  if (drv) { const p = makePed(c.cops ? crewOf(c) : 'civ', c.x, c.y); killPed(p, rand(0, TAU), 200, { type: 'boom', by }); }
  if (vip) vip.dead = true;
  if (by === G.player) crime(c.x, c.y, 0.8, true);
}
function shootDriver(c, ang) {
  if (c.vip) { hurtCar(c, 14, G.player); return; }
  c.driver = false; c.ai = 'none'; c.corpse = true; c.blood = Math.max(c.blood, 0.4); c.glassBlood = true; c.cops = 0; c.siren = false;
  spray(c.x, c.y, ang, 20, 0.5, 230); Snd.play('splat', c.x, c.y); G.stats.kills++; crime(c.x, c.y, 0.8, true);
}
const crewOf = (c) => c.type === 'swat' ? 'swat' : c.type === 'atruck' || c.type === 'tank' || c.type === 'jeep' ? 'army' : 'cop';
function ejectDriver(c, thrown) {
  if (!c.driver) return null;
  const s = toWorld(c, 0, -c.T.w / 2 - 12), k = c.vip || makePed(c.cops ? crewOf(c) : 'civ', 0, 0);
  k.x = s.x; k.y = s.y; k.st = 'flee'; k.stT = 9; k.fx = c.x; k.fy = c.y; if (c.vip) k.keep = true;
  if (thrown) { const a = Math.atan2(s.y - c.y, s.x - c.x); k.vx = Math.cos(a) * 150; k.vy = Math.sin(a) * 150; }
  G.peds.push(k); c.driver = false; c.vip = null; c.ai = 'none'; return k;
}

/* ---------- 物理 ---------- */
function physCar(c, dt) {
  const k = Math.cos(c.a), s = Math.sin(c.a); let vf = c.vx * k + c.vy * s, vl = -c.vx * s + c.vy * k;
  const T = c.T;
  if (!c.dead) {
    if (c.thr > 0) vf += T.acc * c.thr * dt * (vf < 0 ? 2.2 : 1 - clamp(vf / T.max, 0, 1) ** 2); else if (c.thr < 0) vf += T.acc * c.thr * dt * (vf > 0 ? 2.3 : vf < -T.max * 0.35 ? 0 : 0.8);
  }
  vf *= Math.exp(-(c.dead ? 3 : c.hb ? 1.5 : c.thr ? 0.12 : 0.8) * dt);
  if (T.boat) vf *= Math.exp(-0.35 * dt);
  const slide = T.boat ? 0 : Math.abs(vl); vl *= Math.exp(-(T.boat ? 1.7 : (c.hb ? 1.5 : 5.2) * (1 - 0.5 * Sky.depth) * (Sky.rain > 0.3 ? 0.88 : 1)) * dt);
  c.a += c.str * 2.7 * clamp(vf / 130, -1, 1) * (c.hb ? 1.35 : 1 - clamp(vf / 1400, 0, 0.3)) * dt + (c.spin || 0) * dt; c.spin = (c.spin || 0) * Math.exp(-4 * dt);
  const k2 = Math.cos(c.a), s2 = Math.sin(c.a); c.vx = k * vf - s * vl; c.vy = s * vf + k * vl;
  const ox = c.x, oy = c.y; c.x += c.vx * dt; c.y += c.vy * dt;
  // タイヤの跡
  if ((slide > 70 || c.tire > 0) && hyp(c.vx, c.vy) > 20 && distTo(c, G.cam) < 800) for (const q of [-1, 1]) {
    const lx = -T.l * 0.32, ly = q * T.w * 0.36, x1 = c.x + lx * k2 - ly * s2, y1 = c.y + lx * s2 + ly * k2, x0 = x1 - (c.x - ox) * 1.3, y0 = y1 - (c.y - oy) * 1.3;
    if (c.tire > 0 && G.gore) bloodStreak(x0, y0, x1, y1, 4, clamp(c.tire, 0, 0.7)); else if (slide > 70) skid(x0, y0, x1, y1);
  }
  c.tire = Math.max(0, c.tire - dt * 0.55);
  if (T.boat) {      // 船は水の上だけを走る
    let nx = 0, ny = 0; for (const q of circlesOf(c)) for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, r = T.w / 2 + 2; if (!isWater(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r)) { nx -= Math.cos(a); ny -= Math.sin(a); } }
    const nl = hyp(nx, ny); if (nl > 0.1) { nx /= nl; ny /= nl; const vn = c.vx * nx + c.vy * ny; if (vn < 0) { c.vx -= nx * vn * 1.2; c.vy -= ny * vn * 1.2; if (vn < -90) crashFx(c, c.x, c.y, -vn * 0.6); } c.x += nx * 70 * dt; c.y += ny * 70 * dt; }
    const bad = circlesOf(c).some((q) => !isWater(q.x, q.y)) || c.x < -SEA || c.y < -SEA || c.x > W + SEA || c.y > H + SEA;
    if (bad) { const v = carSpeed(c); c.x = ox; c.y = oy; c.a = c.la === undefined ? c.a : c.la; c.vx *= -0.35; c.vy *= -0.35; if (v > 90) crashFx(c, c.x, c.y, v * 0.6); } else c.la = c.a;
    if (carSpeed(c) > 40 && chance(dt * 26) && distTo(c, G.cam) < 800) { const q = toWorld(c, -T.l / 2, rand(-T.w, T.w) * 0.4); G.parts.push({ t: 'puff', x: q.x, y: q.y, z: 0, vx: rand(-14, 14), vy: rand(-14, 14), r: rand(3, 6), life: 0.9, max: 0.9, c: '#cfe6ec' }); }
    return;
  }
  // 壁
  for (let i = 0; i < 3; i++) {
    const q = circlesOf(c)[i], h = pushOut(q.x, q.y, T.w / 2); if (!h) continue;
    c.x += h.x - q.x; c.y += h.y - q.y; const vn = c.vx * h.nx + c.vy * h.ny;
    if (vn < 0) { c.vx -= h.nx * vn * 1.25; c.vy -= h.ny * vn * 1.25; const l = (q.x - c.x) * h.ny - (q.y - c.y) * h.nx; c.spin += clamp(-vn * l * 0.0006, -2, 2); if (vn < -70) crashFx(c, h.x - h.nx * 8, h.y - h.ny * 8, -vn); }
  }
  if (isWater(c.x, c.y) && !c.sunk) { c.sunk = 0.01; Snd.play('splash', c.x, c.y); }
  if (c.sunk) { c.sunk += dt; c.vx *= 0.95; c.vy *= 0.95; if (c.sunk > 0.8 && G.player.car === c) { exitCar(); const n = nearestNode(c.x, c.y), f = freeSpot(lerp(c.x, n.x, 0.6), lerp(c.y, n.y, 0.6)); G.player.x = f.x; G.player.y = f.y; hurtPed(G.player, 20, { type: 'fire' }); G.player.blood = 0; UI.toast('岸に泳ぎ着いた。血もすっかり落ちた'); } if (c.sunk > 1.6) { c.gone = true; if (c.vip) c.vip.dead = true; } }
}
function crashFx(c, x, y, v) {
  Snd.play('crash', x, y); sparks(x, y, 6); hurtCar(c, (v - 60) * 0.085, null);
  if (c === G.player.car) { G.shake = Math.max(G.shake, v * 0.025); if (v > 330) hurtPed(G.player, (v - 330) * 0.08, { type: 'fire' }); }
}
function collideCars() {
  const L = G.cars;
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j]; if (Math.abs(a.x - b.x) > 90 || Math.abs(a.y - b.y) > 90) continue;
    let best = null; const A = circlesOf(a), B = circlesOf(b), rs = (a.T.w + b.T.w) / 2;
    for (const p of A) for (const q of B) { const dx = q.x - p.x, dy = q.y - p.y, d = hyp(dx, dy); if (d < rs && (!best || rs - d > best.o)) best = { o: rs - d, nx: d ? dx / d : 1, ny: d ? dy / d : 0, x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }; }
    if (!best) continue;
    const { nx, ny, o, x, y } = best, M = a.T.m + b.T.m, wa = b.T.m / M, wb = a.T.m / M;
    a.x -= nx * o * wa; a.y -= ny * o * wa; b.x += nx * o * wb; b.y += ny * o * wb;
    const vn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (vn <= 0) continue;
    if (vn > 25) { if (a.type === 'tank' && b.type !== 'tank') hurtCar(b, 130, a === G.player.car ? G.player : null); if (b.type === 'tank' && a.type !== 'tank') hurtCar(a, 130, b === G.player.car ? G.player : null); }
    const I = vn * 1.25; a.vx -= nx * I * wa; a.vy -= ny * I * wa; b.vx += nx * I * wb; b.vy += ny * I * wb;
    const tq = (c, s) => { c.spin = (c.spin || 0) + clamp(((x - c.x) * ny - (y - c.y) * nx) * vn * 0.0008 * s, -2.5, 2.5); }; tq(a, -1); tq(b, 1);
    if (vn > 70) {
      const me = G.player.car; crashFx(a, x, y, vn * wa * 1.5); crashFx(b, x, y, vn * wb * 1.5);
      if (me === a || me === b) { const t = me === a ? b : a; t.by = G.player; if (t.cops && vn > 130) addHeat(0.5); if (t.ai === 'traffic') { t.panic = 5; if (vn > 220) crime(x, y, 0.35); } }
    }
  }
}
function runOver(c) {
  const sp = carSpeed(c); if (sp < 40) return;
  for (const p of G.peds) {
    if (p.gone || (p === G.player && p.car) || Math.abs(p.x - c.x) > 50 || Math.abs(p.y - c.y) > 50) continue;
    if (p.ally && c === G.player.car) continue;
    const l = toLocal(c, p.x, p.y); if (Math.abs(l.x) > c.T.l / 2 + 5 || Math.abs(l.y) > c.T.w / 2 + 4) continue;
    if (p.dead) { if (!p.sq || G.t > p.sq) { p.sq = G.t + 0.6; spray(p.x, p.y, Math.atan2(c.vy, c.vx), 14, 1.2, 150); Snd.play('splat', p.x, p.y); c.tire = 1.6; if (G.gore) for (let i = 0; i < 2; i++) gib(p.x, p.y, 'meat', Math.atan2(c.vy, c.vx), 110, p.look); } continue; }
    const ai = c !== G.player.car && c.driver, side = ai && l.x < c.T.l * 0.3;   // 横腹に触れた人は、はねずに押しのける
    if (sp < 85 || side) { if (p !== G.player && c !== G.player.car) { const s = l.y >= 0 ? 1 : -1; p.vx = -Math.sin(c.a) * s * 110; p.vy = Math.cos(c.a) * s * 110; } continue; }   // 徐行中は横へ押しのけるだけ
    if ((p.hitT || 0) > G.t) continue;
    if (p === G.player && p.safe > 0) continue;
    if (c !== G.player.car && c.driver) G.aiHits = (G.aiHits || 0) + 1;
    p.hitT = G.t + 0.4; const by = c === G.player.car ? G.player : null, a = Math.atan2(c.vy, c.vx);
    hurtPed(p, sp * 0.42 * Math.min(1.5, c.T.m), { type: 'car', ang: a + rand(-0.3, 0.3), by });
    if (!p.dead) { p.vx = c.vx * 1.2; p.vy = c.vy * 1.2; } else if (!p.gone) { p.x += c.vx * 0.09; p.y += c.vy * 0.09; }
    if (ai) Crims.hitRun(c);
    c.blood = Math.min(1, c.blood + 0.3); c.tire = 1.4; if (c === G.player.car) G.shake = Math.max(G.shake, 5);
  }
}

/* ---------- 運転 AI ---------- */
/* 止まりきれる距離の中に人がいるか。曲がっている間は進む先のほうを見る */
function pedAhead(c) {
  const v = carSpeed(c), look = c.T.l / 2 + 20 + v * 0.2 + v * v / (c.T.acc * 2.6), hw = c.T.w / 2 + 7, cur = c.str * 2.7 / Math.max(130, v), ram = c.ai === 'cop' && G.heat >= 3;
  for (const p of G.peds) {
    if (p.dead || (p === G.player && (p.car || ram)) || Math.abs(p.x - c.x) > look + 30 || Math.abs(p.y - c.y) > look + 30) continue;
    const l = toLocal(c, p.x, p.y); if (l.x < c.T.l * 0.3 || l.x > look) continue;
    const t = clamp((l.x - c.T.l / 2) / Math.max(v, 40), 0, 1), side = (-Math.cos(p.a) * Math.sin(c.a) + Math.sin(p.a) * Math.cos(c.a)) * Math.min(p.sp, 140) * t, path = clamp(0.5 * cur * l.x * l.x, -40, 40), y = l.y - path;
    if (Math.abs(y) < hw || Math.abs(y + side) < hw || y * (y + side) < 0) return p;
  }
  return null;
}
function driveTo(c, tx, ty, sp, dt) {
  const vf = c.vx * Math.cos(c.a) + c.vy * Math.sin(c.a), d = angDiff(c.a, Math.atan2(ty - c.y, tx - c.x));
  if (c.rev > 0) { c.rev -= dt; c.thr = -0.45; c.str = d > 0 ? 1 : -1; c.str *= -1; c.hb = false; return; }
  const ped = pedAhead(c);
  if (ped) { c.str = clamp(d * 2.4, -1, 1); c.thr = vf > 6 ? -1 : 0; c.hb = false; c.held = (c.held || 0) + dt; if (vf < 6) { c.vx *= 0.8; c.vy *= 0.8; } if (c.held > 3) { c.held = 0; if (chance(0.5)) Snd.play('horn', c.x, c.y); if (ped !== G.player && !ped.post) { const s = toLocal(c, ped.x, ped.y).y >= 0 ? 1 : -1; ped.dv = [-Math.sin(c.a) * s, Math.cos(c.a) * s]; ped.dg = 0.5; } } return; }
  c.held = 0;
  // 近くに人がいるときは、すぐ止まれる速さまで落とす
  const look = Math.max(185, vf * 0.85); if (sp > 120 && !(c.ai === 'cop' && G.heat >= 5)) for (const p of G.peds) if (!p.dead && p !== G.player && Math.abs(p.x - c.x) < look && Math.abs(p.y - c.y) < look) { const l = toLocal(c, p.x, p.y); if (l.x > 0 && l.x < look && Math.abs(l.y) < 42) { sp = Math.min(sp, 130); break; } }
  c.str = clamp(d * 2.4, -1, 1); const want = sp * (Math.abs(d) > 0.45 ? Math.max(0.35, 1 - Math.abs(d) * 0.55) : 1);
  c.thr = clamp((want - vf) / 45, -1, 1); if (sp <= 0 && vf < 8) c.thr = 0; c.hb = false;
  if (sp > 30 && Math.abs(vf) < 16) { c.stuck += dt; if (c.stuck > 1.5) { c.stuck = 0; c.rev = 0.9; } } else c.stuck = Math.max(0, c.stuck - dt);
}
function laneStart(c) {        // from → to の車線の終点と曲がり角の点を並べる
  const A = World.nodes[c.from], B = World.nodes[c.to], d = hyp(B.x - A.x, B.y - A.y), ux = (B.x - A.x) / d, uy = (B.y - A.y) / d;
  c.u = { x: ux, y: uy }; c.end = { x: B.x + uy * 27 - ux * 88, y: B.y - ux * 27 - uy * 88 }; c.wp = null;
  // 曲がる方向を先に決めて、合図を出す
  c.nx2 = c.ai === 'flee' || c.ai === 'escort' ? null : pickNext(c); c.sig = 0; c.yT = 0; if (c.nx2 !== null) { const N = World.nodes[c.nx2], l = hyp(N.x - B.x, N.y - B.y), k = ux * (N.y - B.y) / l - uy * (N.x - B.x) / l; c.sig = k > 0.5 ? 1 : k < -0.5 ? -1 : 0; }
}
function pickNext(c) {
  const B = World.nodes[c.to]; let o = B.links.filter((l) => l !== c.from); if (!o.length) o = B.links;
  if (c.ai === 'escort') { const goal = nearestNode(World.prison.x, World.prison.y + World.prison.h); if (B !== goal) return nextNode(B, goal).id; }
  if (c.ai === 'flee') return o.slice().sort((a, b) => distTo(World.nodes[b], G.player) - distTo(World.nodes[a], G.player))[0];
  return pick(o);
}
function blocked(c, look) {
  const hw = c.T.w / 2 + 4;
  const chk = (x, y, m) => { const l = toLocal(c, x, y); return l.x > 0 && l.x < c.T.l / 2 + look + m && Math.abs(l.y) < hw + m * 0.5; };
  for (const o of G.cars) if (o !== c && Math.abs(o.x - c.x) < 170 && Math.abs(o.y - c.y) < 170 && chk(o.x, o.y, o.T.l * 0.42)) return true;
  for (const p of G.peds) if (!p.dead && !(p === G.player && p.car) && Math.abs(p.x - c.x) < 130 && Math.abs(p.y - c.y) < 130 && chk(p.x, p.y, 5)) return true;
  return false;
}
function trafficAI(c, dt) {
  const fast = c.ai === 'flee'; let red = false; if (c.panic > 0) c.panic -= dt;   // 驚いても信号は守る
  let sp = fast ? 330 : c.ai === 'escort' ? 190 : c.panic > 0 ? 165 : c.x > RURAL_X ? 155 : 135, t;
  if (!c.wp) {
    const rem = (c.end.x - c.x) * c.u.x + (c.end.y - c.y) * c.u.y;
    if (rem < 8) {
      const B = World.nodes[c.to], n = c.ai === 'traffic' && c.nx2 !== null && c.nx2 !== undefined && B.links.includes(c.nx2) ? c.nx2 : pickNext(c), N = World.nodes[n], d = hyp(N.x - B.x, N.y - B.y), ux = (N.x - B.x) / d, uy = (N.y - B.y) / d;
      const p0 = c.end, p2 = { x: B.x + uy * 27 + ux * 80, y: B.y - ux * 27 + uy * 80 }, st = Math.abs(ux * c.u.x + uy * c.u.y) > 0.9;
      const m = st ? { x: (p0.x + p2.x) / 2, y: (p0.y + p2.y) / 2 } : Math.abs(c.u.x) > 0.5 ? { x: p2.x, y: p0.y } : { x: p0.x, y: p2.y };
      c.wp = [0.35, 0.65, 1].map((q) => ({ x: (1 - q) ** 2 * p0.x + 2 * q * (1 - q) * m.x + q * q * p2.x, y: (1 - q) ** 2 * p0.y + 2 * q * (1 - q) * m.y + q * q * p2.y })); c.turn = !st;
      c.from = c.to; c.to = n;
    } else {
      const lx = c.end.x - c.u.x * (rem - Math.min(rem, 62)), ly = c.end.y - c.u.y * (rem - Math.min(rem, 62)); t = { x: lx, y: ly };
      if (!fast) { const B = World.nodes[c.to], g = lightOf(B); if (B.lights && rem > 3 && g !== (Math.abs(c.u.x) > 0.5 ? 'h' : 'v')) { red = true; sp = rem < 36 ? 0 : rem < 150 ? 70 : sp; }
        else if (rem < 34 && rem > 3 && c.yT < 6) {    // 青でも、対向車を待ってから右折し、交差点が詰まっていれば入らない
          const wait = G.cars.some((o) => { if (o === c || o.dead) return false; const d = hyp(o.x - B.x, o.y - B.y); if (d < 85 && carSpeed(o) < 14 && toLocal(c, o.x, o.y).x > 0) return true; return c.sig === 1 && o.ai === 'traffic' && o.u && o.sig !== 1 && ((o.to === c.to && !o.wp && o.u.x * c.u.x + o.u.y * c.u.y < -0.9 && d < 270) || (o.wp && o.from === c.to && d < 110 && toLocal(c, o.x, o.y).x > 0)); });
          if (wait) { red = true; sp = 0; c.yT += dt; }
        } else if (rem < 130 && c.sig) sp = Math.min(sp, 100); } else if (rem < 170) sp = Math.min(sp, 210);
    }
  }
  if (c.wp) { t = c.wp[0]; if (c.turn) sp = Math.min(sp, fast ? 170 : 85); if (hyp(t.x - c.x, t.y - c.y) < (fast ? 44 : 26)) { c.wp.shift(); if (!c.wp.length) laneStart(c); } }
  if (red) { c.wait = Math.min(0, c.wait || 0); if (blocked(c, 26 + carSpeed(c) * 0.3)) sp = 0; }
  else if (!fast && blocked(c, 26 + carSpeed(c) * 0.3)) { sp = 0; c.wait = (c.wait || 0) + dt; if (c.wait > 5) { c.wait = -3; if (chance(0.4)) Snd.play('horn', c.x, c.y); } if (c.wait < 0) sp = 45; } else c.wait = Math.min(0, (c.wait || 0) + dt);
  driveTo(c, t.x, t.y, sp, dt);
}
function shell(c, a, by) {
  const x = c.x + Math.cos(a) * 52, y = c.y + Math.sin(a) * 52; G.bullets.push({ t: 'shell', x, y, vx: Math.cos(a) * 720, vy: Math.sin(a) * 720, life: 0.75, max: 0.75, by, skip: c });
  G.parts.push({ t: 'flash', x, y, z: 0, vx: 0, vy: 0, a, r: 26, life: 0.08, c: '#ffe2a0' }); Snd.play('shotgun', x, y); c.vx -= Math.cos(a) * 35; c.vy -= Math.sin(a) * 35;
}
/* 目的地まで道なりに走る。次に通る交差点を覚えておき、行ったり来たりしない */
function roadTo(c, t, sp, dt) {
  const b = nearestNode(t.x, t.y); if (!c.rn || c.rb !== b.id) { const a = nearestNode(c.x, c.y), n = nextNode(a, b); c.rn = a !== n && distTo(c, n) < distTo(a, n) ? n : a; c.rb = b.id; c.ra = false; }
  if (distTo(c, c.rn) < 90) { if (c.rn === b) c.ra = true; else c.rn = nextNode(c.rn, b); }
  const q = c.ra ? t : c.rn; driveTo(c, q.x, q.y, distTo(c, q) < 240 ? Math.min(sp, 210) : sp, dt);
}
function copAI(c, dt) {
  const p = G.player; let t = p.car || p; const front = toLocal(c, t.x, t.y);
  const spot = distTo(c, t) < 460 && Math.abs(Math.atan2(front.y, front.x)) < 1.35 && los(c.x, c.y, t.x, t.y); if (spot) { G.unseen = 0; G.lastSeen = { x: t.x, y: t.y }; }
  if (G.unseen > 2.5 && G.lastSeen) { c.sT = (c.sT || 0) - dt; if (!c.sq || c.sT <= 0) { c.sT = 7; const n = nearestNode(G.lastSeen.x, G.lastSeen.y); c.sq = G.unseen < 5 ? { ...G.lastSeen } : World.nodes[pick(n.links)]; } t = { x: c.sq.x, y: c.sq.y, ghost: true }; }
  const d = distTo(c, t); c.siren = c.type !== 'atruck' && c.type !== 'tank';
  if (c.T.boat || c.type === 'tank') {        // 警備艇と戦車は乗ったまま撃つ
    if (G.heat === 0) { c.thr = 0; c.siren = false; return; }
    const sight = d < 430 && los(c.x, c.y, t.x, t.y); driveTo(c, t.x, t.y, d < 170 ? 0 : c.T.max, dt); c.gun = (c.gun || 2) - dt;
    if (sight && c.gun <= 0) { const a = Math.atan2(t.y - c.y, t.x - c.x) + rand(-0.09, 0.09); c.turret = a; if (c.type === 'tank') { shell(c, a, null); c.gun = 4.2; } else { c.gun = 0.5; const by = c.gunner || (c.gunner = makePed('cop', c.x, c.y)); by.x = c.x; by.y = c.y; G.bullets.push({ t: 'b', x: c.x, y: c.y, vx: Math.cos(a) * 1000, vy: Math.sin(a) * 1000, life: 0.5, max: 0.5, dmg: 14, by, skip: c }); Snd.play('pistol', c.x, c.y); } }
    return;
  }
  if (G.heat === 0) { c.ai = 'traffic'; c.siren = false; const n = nearestNode(c.x, c.y); c.from = n.id; c.to = pick(n.links); laneStart(c); return; }
  if (t.ghost) { if (d < 130) c.sT = 0; roadTo(c, t, 190, dt); return; }
  const see = spot;
  const ts = p.car ? carSpeed(p.car) : 0;
  if (d < 185 && ts < 55 && see) {
    driveTo(c, t.x, t.y, 0, dt);
    if (carSpeed(c) < 45) { const n = c.cops; for (let i = 0; i < n; i++) { const q = toWorld(c, 4 - i * 10, (i % 2 ? 1 : -1) * (c.T.w / 2 + 12)), f = freeSpot(q.x, q.y, 8); spawnPed(crewOf(c), f.x, f.y, G.heat >= 3 && chance(0.4) ? { weapon: 'shotgun' } : {}); } c.cops = 0; c.driver = false; c.ai = 'none'; c.lampOnly = true; }
    return;
  }
  if (see || d < 240) driveTo(c, t.x + (p.car ? p.car.vx * 0.35 : 0), t.y + (p.car ? p.car.vy * 0.35 : 0), c.T.max, dt);
  else roadTo(c, t, 390, dt);
}
function exitCar() {
  const p = G.player, c = p.car; if (!c) return true;
  if (c.T.boat && !c.dead) {
    let f = null; for (let d = 16; d < 90 && !f; d += 12) for (let k = 0; k < 16; k++) { const x = c.x + Math.cos(k / 16 * TAU) * d, y = c.y + Math.sin(k / 16 * TAU) * d; if (!isWater(x, y) && !pushOut(x, y, 8)) { f = { x, y }; break; } }
    if (!f) { UI.toast('岸か桟橋に寄せてから降りる'); return false; }
    p.car = null; c.driver = false; c.thr = 0; c.str = 0; c.ai = 'none'; p.x = f.x; p.y = f.y; return true;
  }
  p.car = null; c.driver = false; c.thr = 0; c.str = 0; c.ai = 'none';
  for (const s of [-1, 1]) { const q = toWorld(c, 0, s * (c.T.w / 2 + 11)); if (!pushOut(q.x, q.y, 7) && !isWater(q.x, q.y)) { p.x = q.x; p.y = q.y; return; } }
  const f = freeSpot(c.x, c.y, 8); p.x = f.x; p.y = f.y;
}
function enterCar(c) {
  const p = G.player;
  if (c.driver) { ejectDriver(c, true); Snd.play('scream', c.x, c.y); crime(c.x, c.y, c.cops ? 1.2 : 0.6); if (c.cops > 1) { const q = toWorld(c, 0, c.T.w / 2 + 12); spawnPed('cop', q.x, q.y); } }
  if (c.corpse) { c.corpse = false; const q = toWorld(c, 0, -c.T.w / 2 - 12), k = makePed('civ', q.x, q.y); k.dead = true; k.deadT = 0; k.lie = rand(0, TAU); k.pose = [0.5, -0.4, 0.2, -0.3]; G.peds.push(k); }
  c.cops = 0; c.siren = false; c.lampOnly = false; c.ai = 'player'; c.driver = true; p.car = c; c.panic = 0; Snd.play('thud'); UI.toast(c.T.name);
}
function updateCars(dt) {
  for (const c of G.cars) {
    if (c.alarm > 0 && !c.dead) { const b = Math.floor(c.alarm * 1.6); c.alarm -= dt; if (Math.floor(c.alarm * 1.6) !== b) { Snd.play('horn', c.x, c.y); noise(c.x, c.y, 90); } }
    if (!c.dead) {
      if (c.ai === 'traffic' || c.ai === 'flee' || c.ai === 'escort') { if (c.cops && G.heat > 0 && c.ai === 'traffic') c.ai = 'cop'; else trafficAI(c, dt); }
      if (c.ai === 'npc') Crims.car(c, dt);
      if (c.ai === 'cop') copAI(c, dt);
      if (c.ai === 'none') { c.thr = 0; c.str = 0; c.hb = false; }
      if (c.hp < c.T.hp * 0.4 && chance(dt * (c.fuse ? 26 : 8))) { const q = toWorld(c, c.T.l * 0.34, 0); G.parts.push({ t: c.fuse ? 'fire' : 'puff', x: q.x, y: q.y, z: 0, vx: rand(-10, 10), vy: rand(-30, -10), r: rand(5, 11), life: 0.8, max: 0.8, c: '#43464a' }); }
      if (c.fuse) { c.fuse -= dt; if (c.fuse <= 0) wreck(c); }
    } else { c.deadT = (c.deadT || 0) + dt; if (c.deadT < 9 && chance(dt * 9)) G.parts.push({ t: 'fire', x: c.x + rand(-12, 12), y: c.y + rand(-9, 9), z: 0, vx: 0, vy: rand(-30, -10), r: rand(6, 13), life: 0.7, max: 0.7 }); }
    physCar(c, dt); runOver(c);
  }
  collideCars();
  G.cars = G.cars.filter((c) => !c.gone && (c.keep || c === G.player.car || distTo(c, G.cam) < (c.deadT > 40 ? 700 : 1500)));
}

/* ---------- 街に人と車を出し入れする ---------- */
function spawnRing(min, max) { const a = rand(0, TAU), d = rand(min, max); return { x: G.cam.x + Math.cos(a) * d, y: G.cam.y + Math.sin(a) * d }; }
function nearLane(q, min, m) {
  let best = null;
  for (const n of World.nodes) for (const l of n.links) { const B = World.nodes[l], t = rand(0.25, 0.7), d = hyp(B.x - n.x, B.y - n.y), ux = (B.x - n.x) / d, uy = (B.y - n.y) / d, x = lerp(n.x, B.x, t) + uy * 27, y = lerp(n.y, B.y, t) - ux * 27, e = hyp(x - q.x, y - q.y); if (e < m && hyp(x - G.cam.x, y - G.cam.y) > min) { m = e; best = { x, y, a: Math.atan2(uy, ux), from: n.id, to: l }; } }
  return best;
}
function spawnTraffic(min = 750, police = false) {
  const best = nearLane(spawnRing(min, 1300), min, 420);
  if (!best || G.cars.some((c) => hyp(c.x - best.x, c.y - best.y) < 85)) return null;
  const type = police || pick(best.x > RURAL_X ? ['kei', 'kei', 'truck', 'tractor', 'van', 'sedan'] : ['kei', 'kei', 'sedan', 'sedan', 'sedan', 'taxi', 'van', 'truck', 'sports', chance(0.45) ? 'police' : 'kei']);
  const c = spawnCar(type, best.x, best.y, best.a, { ai: 'traffic', driver: true, from: best.from, to: best.to });
  if (type === 'police') c.cops = 2; if (type === 'swat' || type === 'atruck') c.cops = 4; if (type === 'tank') c.cops = 1;
  c.vx = Math.cos(c.a) * 100; c.vy = Math.sin(c.a) * 100; laneStart(c); return c;
}
function spawnCiv(min = 620) {
  const q = spawnRing(min, 1150), i = irand(0, World.walk.length - 1); let bi = null, m = 520;
  for (let k = 0; k < World.walk.length; k++) { const n = World.walk[(i + k) % World.walk.length], d = hyp(n.x - q.x, n.y - q.y); if (d < m) { m = d; bi = (i + k) % World.walk.length; } }
  if (bi === null) return; const n = World.walk[bi], o = pick(n.links), t = Math.random(), x = lerp(n.x, World.walk[o].x, t), y = lerp(n.y, World.walk[o].y, t);
  if (hyp(x - G.cam.x, y - G.cam.y) < min) return;
  spawnPed(chance(0.045) ? 'cop' : 'civ', x, y, { wn: o, wp: bi, off: rand(-8, 8) });
}
function populate(dt, first) {
  if (G.room) return;
  const near = (o) => distTo(o, G.cam) < 1350;
  const civ = G.peds.filter((p) => !p.dead && p.kind === 'civ').length, tr = G.cars.filter((c) => c.ai === 'traffic').length;
  const rural = G.cam.x > RURAL_X, sea = isWater(G.cam.x, G.cam.y), nCiv = sea ? 12 : rural ? 16 : Math.round(lerp(46, 34, Sky.n)), nCar = sea ? 6 : rural ? 10 : 22;
  if (first) { for (let i = 0; i < 90 && G.peds.length < nCiv; i++) spawnCiv(120); for (let i = 0; i < 80 && G.cars.length < nCar - 2; i++) spawnTraffic(260); }
  else { if (civ < nCiv) spawnCiv(); if (tr < nCar && chance(0.5)) spawnTraffic(); }
  // 停まっている車
  for (const s of World.parking) { const v = near(s); if (v && !s.on && (first || distTo(s, G.cam) > 720)) { s.on = true; if (!G.cars.some((c) => distTo(c, s) < 40)) spawnCar(s.type || ['kei', 'sedan', 'van', 'sports', 'kei', 'sedan', 'sedan'][s.k % 7], s.x, s.y, s.a + (s.k % 2 ? Math.PI : 0), { locked: !!s.sale || (!s.type && s.k % 10 < 7), sale: !!s.sale }); } else if (!v && distTo(s, G.cam) > 1600) s.on = false; }
  for (const s of World.staff) if (distTo(s, G.cam) < 1300 && !(s.next > G.t) && !G.peds.some((p) => p.post === s && !p.dead)) { s.next = G.t + 60; const k = spawnPed('civ', s.x, s.y, { post: s, st: 'post', dealer: true }); delete k.look.umb; k.look.top = '#c9a23a'; }
  // 基地の兵士
  const bp = World.posts[2]; if (distTo(bp, G.cam) < 1500) for (const s of World.posts) if (!(s.next > G.t) && (first || distTo(s, G.cam) > 640) && !G.peds.some((p) => p.post === s && !p.dead)) { s.next = G.t + 30; spawnPed('army', s.x, s.y, { post: s, st: 'post' }); }
  // 手配に応じた追っ手
  if (G.heat > 0 && G.mode === 'play') {
    const want = [0, 1, 2, 4, 6, 8, 10][G.heat], have = G.cars.filter((c) => c.ai === 'cop').length, foot = G.peds.filter((p) => !p.dead && isLaw(p) && !p.post).length, atSea = G.player.car && G.player.car.T.boat;
    G.copT = (G.copT || 0) - dt; if (G.copT <= 0 && have < want && foot < want * 2 + 1) { G.copT = [9, 6, 4.5, 3, 2.2, 1.6, 1.4][G.heat];
      let c = null; if (atSea) { const q = spawnRing(700, 900); if (have < Math.min(want, 4) && isWater(q.x, q.y) && isWater(q.x + 60, q.y) && isWater(q.x - 60, q.y) && isWater(q.x, q.y + 60) && isWater(q.x, q.y - 60)) c = spawnCar('pboat', q.x, q.y, Math.atan2(G.cam.y - q.y, G.cam.x - q.x), { driver: true, cops: 2 }); }
      else c = spawnTraffic(720, G.heat >= 6 && chance(0.55) ? (chance(0.25) && !G.cars.some((k) => k.type === 'tank' && k.ai === 'cop') ? 'tank' : 'atruck') : G.heat >= 4 && chance(0.45) ? 'swat' : 'police');
       if (c) c.ai = 'cop'; else G.copT = 0.3; }
  }
}
