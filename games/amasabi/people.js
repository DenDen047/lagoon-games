'use strict';
/* 人・武器・弾・火・手配 */
const WEAPONS = {
  fist: { name: '素手', dmg: 14, rate: 0.36, melee: 24, snd: 'swing' },
  cleaver: { name: '鉈', dmg: 58, rate: 0.42, melee: 34, cut: true, snd: 'swing', price: 180 },
  pistol: { name: '拳銃', dmg: 36, rate: 0.27, spread: 0.035, n: 1, spd: 1100, len: 0.55, snd: 'pistol', price: 350, pack: 24, ammoPrice: 60, kick: 2 },
  shotgun: { name: '散弾銃', dmg: 19, rate: 0.8, spread: 0.15, n: 8, spd: 950, len: 0.3, snd: 'shotgun', price: 900, pack: 12, ammoPrice: 90, kick: 7 },
  smg: { name: '短機関銃', dmg: 19, rate: 0.075, spread: 0.085, n: 1, spd: 1100, len: 0.5, snd: 'smg', price: 1400, pack: 90, ammoPrice: 120, kick: 1.6, auto: true },
  rifle: { name: '自動小銃', dmg: 34, rate: 0.11, spread: 0.045, n: 1, spd: 1300, len: 0.6, snd: 'smg', price: 2600, pack: 60, ammoPrice: 160, kick: 2.4, auto: true },
  molotov: { name: '火炎瓶', dmg: 0, rate: 0.9, thrown: true, snd: 'swing', price: 250, pack: 3, ammoPrice: 150 },
  ray: { name: '宇宙人の銃', dmg: 60, rate: 0.17, spread: 0.012, n: 1, spd: 1400, len: 0.6, snd: 'ray', kick: 1.2, ray: true },
  mfire: { name: '魔法 火球', magic: 22, spell: 'fire', rate: 0.6, c: '#ff8a2a' }, mbolt: { name: '魔法 雷', magic: 28, spell: 'bolt', rate: 0.7, c: '#9ac8ff' }, mice: { name: '魔法 氷', magic: 24, spell: 'ice', rate: 0.7, c: '#bfeaff' },
};
const WORDER = ['fist', 'cleaver', 'pistol', 'shotgun', 'smg', 'rifle', 'molotov', 'ray', 'mfire', 'mbolt', 'mice'];
const SKINS = ['#e6bd98', '#d5a279', '#b98158', '#8d5d3d', '#f0cdb0'], HAIRS = ['#15130f', '#2b1d14', '#4a3222', '#7d7a75', '#a8743a', '#5e2032'];
const TOPS = ['#5d7488', '#8c4a45', '#4f7056', '#b7a98d', '#6b5a7e', '#c17f3b', '#37464f', '#a7b4bb', '#7a2f4a'];

function makePed(kind, x, y, o = {}) {
  const look = { skin: pick(SKINS), hair: pick(HAIRS), top: pick(TOPS), pants: pick(['#262b36', '#3a3630', '#43506a', '#1d1d22']) };
  if (kind === 'civ' && chance(0.38)) look.umb = pick(['#c23a4a', '#2c5f8a', '#d9d4c5', '#3a3f46', '#d8a52c', '#4f8a72']);
  if (kind === 'cop') Object.assign(look, { top: '#27437c', pants: '#18233f', hat: '#1b2f5c' });
  if (kind === 'swat') Object.assign(look, { top: '#23272c', pants: '#1a1c20', hat: '#0f1113' });
  if (kind === 'army') Object.assign(look, { top: '#5a6a3c', pants: '#444f30', hat: '#47552f' });
  if (kind === 'gang') Object.assign(look, { top: '#1f8a83', pants: '#23262b' });
  if (kind === 'boss') Object.assign(look, { top: '#e8e2d3', pants: '#e8e2d3', hair: '#0f0f12' });
  if (kind === 'player') Object.assign(look, { top: '#23262d', pants: '#20242b', skin: '#e6bd98', hair: '#17141a' });
  if (kind === 'zomb') Object.assign(look, { skin: '#8fa876', hair: '#2c3324', top: pick(['#56604e', '#4a4f58', '#6a5548', '#5b4a5e']) });
  const hp = { civ: 45, cop: 80, swat: 160, army: 130, gang: 75, boss: 900, player: 100, zomb: 110 }[kind];
  const p = Object.assign({ kind, x, y, a: rand(0, TAU), hp, maxHp: hp, look, miss: {}, st: 'walk', ph: rand(0, 9), sp: 0, cd: rand(0.3, 1), wound: 0, blood: 0, seed: irand(1, 999), stT: 0, foot: 0, vx: 0, vy: 0, scale: kind === 'boss' ? 1.3 : 1 }, o);
  if (!p.weapon) p.weapon = { cop: 'pistol', swat: 'smg', army: 'rifle', gang: chance(0.25) ? 'cleaver' : chance(0.3) ? 'smg' : 'pistol', boss: 'shotgun' }[kind] || 'fist';
  return p;
}
function spawnPed(kind, x, y, o) { const p = makePed(kind, x, y, o); G.peds.push(p); return p; }

/* ---------- 罪と目撃者 ---------- */
function addHeat(n) {
  if (G.jail || G.mode === 'escort') return;
  const before = G.heat; G.heatPts = clamp(G.heatPts + n, 0, 6.4);
  // 出所したあとに何人も殺した前科者は、最初から撃たれる
  if (G.record && G.since >= 3 && G.heatPts >= 1 && G.heatPts < 3) { G.heatPts = 3; UI.toast('前科者がまた殺した。警察は最初から撃ってくる', 4000); }
  if (G.player) { const o = G.room ? G.room.poi : G.player.car || G.player; G.lastSeen = { x: o.x, y: o.y }; }
  G.heat = Math.min(6, Math.floor(G.heatPts)); G.unseen = 0;
  if (G.heat > before) { Snd.play('alert'); UI.toast(['', '警官が捕まえに来る', '警官が銃を抜いた。動くと撃たれる', '発砲許可が出た', '機動隊が出動した', '生死を問わず、の命令が出た', '軍が出動した'][G.heat]); }
}
function setHeat(n) { G.heatPts = n; G.heat = n; G.unseen = 0; }
/* 罪は見られて初めて手配になる。警官ならすぐ、通行人は通報し終えたとき */
/* 視界。向いている側の約 115 度だけが見え、壁や棚の向こうと背中側は見えない */
const FOV = 1.0, LOUD = new Set(['bullet', 'pellet', 'boom']);   // 見えない所にいる相手が気づくのは、銃声と爆発だけ
function canSee(p, o, range = 230) {
  if (p.asleep || p.dead) return false; const d = distTo(p, o); if (d > range) return false;
  return Math.abs(angDiff(p.a, Math.atan2(o.y - p.y, o.x - p.x))) < FOV && los(p.x, p.y, o.x, o.y);
}
/* 物音。聞こえた敵は音のほうを向き、見に来る */
function noise(x, y, r) { for (const p of G.peds) if (!p.dead && p !== G.player && (p.foe || isLaw(p) || p.clerk || p.resident) && hyp(p.x - x, p.y - y) < r) { p.asleep = false; p.inv = { x, y, t: 5 }; p.alert = Math.max(p.alert || 0, 0.45); } }
const isLaw = (p) => p.kind === 'cop' || p.kind === 'swat' || p.kind === 'army';
function crime(x, y, sev, loud) {
  const at = { x, y };
  const tgt = G.player;
  if (G.jail) { G.jail.t += 8; UI.toast('看守に見られた。刑期が延びた'); return; }
  if (G.peds.some((p) => !p.dead && isLaw(p) && hyp(p.x - x, p.y - y) < 430 && (loud || p.spotT > 0 || canSee(p, at, 430))) || G.cars.some((c) => c.cops && !c.dead && hyp(c.x - x, c.y - y) < 430 && (loud || (toLocal(c, x, y).x > 0 && los(c.x, c.y, x, y))))) { addHeat(sev); return; }
  if (G.heat >= 3 && G.unseen < 4) { addHeat(sev * 0.35); return; }
  let w = null, m = 340;
  for (const p of G.peds) { if (p.dead || p.kind !== 'civ' || p.report || p.wound || p.burn) continue; const d = hyp(p.x - x, p.y - y); if (d < m && d > 6 && (loud || canSee(p, at, 340))) { m = d; w = p; } }
  if (w && tgt) w.report = { t: rand(4, 6.5), sev };
}
function scare(x, y, r, quiet) {
  for (const p of G.peds) if (p.kind === 'civ' && !p.dead && hyp(p.x - x, p.y - y) < r && (!quiet || canSee(p, { x, y }, r))) { if (p.st !== 'flee' && chance(0.3)) Snd.play('scream', p.x, p.y); p.st = 'flee'; p.stT = rand(5, 9); p.fx = x; p.fy = y; }
  for (const c of G.cars) if (c.ai === 'traffic' && !c.panic && hyp(c.x - x, c.y - y) < r && (!quiet || toLocal(c, x, y).x > 0)) c.panic = 6;
}

/* ---------- ダメージ ---------- */
function hurtPed(p, dmg, o) {
  if (p.dead) return;
  if (p === G.player) {
    if (G.mode === 'dead' || p.safe > 0) return;
    if (p.armor > 0 && o.type !== 'fire') { const a = Math.min(p.armor, dmg * 0.7); p.armor -= a; dmg -= a; }
    G.hurt = Math.min(1, G.hurt + dmg / 45); G.shake = Math.max(G.shake, 3);
  }
  if (p.kind === 'zomb') dmg *= o.type === 'fire' ? 3 : o.type === 'boom' || o.type === 'ray' ? 1.4 : 0.6;   // ゾンビは火に弱い
  if (p.ally && p.armor > 0 && o.type !== 'fire') { const a = Math.min(p.armor, dmg * 0.7); p.armor -= a; dmg -= a; }
  p.hp -= dmg; p.asleep = false; const loud = LOUD.has(o.type);
  const ang = o.ang === undefined ? rand(0, TAU) : o.ang;
  if (o.type !== 'fire') { spray(p.x, p.y, ang, o.type === 'fist' ? 4 : clamp(dmg * 0.4, 5, 24)); Snd.play(o.type === 'fist' ? 'thud' : 'splat', p.x, p.y); p.vx += Math.cos(ang) * dmg * 1.4; p.vy += Math.sin(ang) * dmg * 1.4; }
  if (o.by && o.by !== G.player && p !== G.player && !p.wanted && o.by.kind !== 'zomb' && (p.kind === 'civ' || isLaw(p))) Crims.guilty(o.by, p.hp <= 0);
  if (o.by === G.player && !p.wanted && !p.ally && p.kind !== 'zomb') {
    if (p.kind === 'gang' || p.kind === 'boss') alertGang(p, loud); else if (p.kind === 'army') { angerArmy(p, loud); if (p.hp > 0 || loud) addHeat(0.6); } else { crime(p.x, p.y, p.kind === 'civ' ? 0.5 : 1, loud); if (isLaw(p) && p.hp > 0) { p.spotT = 3; addHeat(1); } }
    if (p.kind === 'civ') { scare(p.x, p.y, 260, !loud); if (p.hp > 0) { p.st = 'flee'; p.stT = 8; p.fx = G.player.x; p.fy = G.player.y; } }
  }
  if (p.hp <= 0) killPed(p, ang, dmg, o);
  else if (p.kind === 'civ' && !p.ally && !p.crook && (o.type === 'bullet' || o.type === 'cut') && p.hp < 22) { p.wound = 14; p.st = 'crawl'; p.report = null; }
}
function killPed(p, ang, dmg, o) {
  const loud = LOUD.has(o.type);
  p.dead = true; p.deadT = 0; p.report = null; p.lie = ang + Math.PI; p.pose = [rand(-0.9, 0.9), rand(-0.9, 0.9), rand(-0.5, 0.5), rand(-0.5, 0.5)];
  const cut = (k, type) => { if (p.miss[k] || !G.gore) return; p.miss[k] = true; gib(p.x, p.y, type, ang, 190, p.look); spray(p.x, p.y, ang, 18, 0.9, 210); };
  let gone = false;
  if (o.type === 'boom' || o.type === 'crush') gone = true;
  else if (o.type === 'cut') chance(0.45) ? cut('head', 'head') : cut(pick(['armL', 'armR']), 'arm');
  else if (o.type === 'pellet') { if (dmg > 30 || o.close) { chance(0.35) ? cut('head', 'head') : cut(pick(['armL', 'armR']), 'arm'); for (let i = 0; i < 4; i++) gib(p.x, p.y, 'meat', ang, 200, p.look); } }
  else if (o.type === 'bullet' && chance(0.16)) { if (G.gore) { p.miss.head = true; for (let i = 0; i < 4; i++) gib(p.x, p.y, 'meat', ang, 160, p.look); spray(p.x, p.y, ang, 20, 0.5, 230); } }
  else if (o.type === 'car') { if (dmg > 130) gone = chance(0.55); if (!gone && dmg > 70) cut(pick(['armL', 'armR', 'head']), 'arm'); }
  if (o.type === 'ray') { puff(p.x, p.y, 14, '#8dffb0', 70); scorch(p.x, p.y, 13); p.gone = true; }
  else if (gone && G.gore) { gibAll(p, ang, o.type === 'boom' ? 340 : 240); p.gone = true; }
  else { spray(p.x, p.y, ang, 14); if (G.gore && !p.burn && !isWater(p.x, p.y)) G.pools.push({ x: p.x - Math.cos(ang) * 4, y: p.y - Math.sin(ang) * 4, r: 2, max: rand(14, 24), s: rand(0, 99) }); }
  if (p.burn) p.char = true;
  if (p === G.player) { playerDown('dead'); return; }
  if (p.ally) UI.toast(`${p.name}が死んだ`, 4000);
  if (o.by === G.player && p.wanted) { G.stats.kills++; if (G.job === 'cop') { G.money += 80; UI.toast('犯人は死んだ。生かして捕まえれば ¥300 だった', 3500); } }
  else if (o.by === G.player) { G.stats.kills++; if (G.record && !p.foe) G.since++; if (p.kind === 'army' && loud) { angerArmy(p, loud); addHeat(0.7); } if (p.kind === 'civ') crime(p.x, p.y, 0.8, loud); if ((p.kind === 'cop' || p.kind === 'swat') && (loud || G.heat > 0)) addHeat(0.5); }
  scare(p.x, p.y, 280, !loud);
  if (chance(p.kind === 'civ' ? 0.6 : 0.8)) G.pickups.push({ t: 'cash', n: irand(8, p.kind === 'civ' ? 60 : 130), x: p.x + rand(-9, 9), y: p.y + rand(-9, 9), life: 40 });
  if (WEAPONS[p.weapon].pack && p.weapon !== 'molotov' && chance(0.6)) G.pickups.push({ t: 'ammo', w: p.weapon, n: Math.ceil(WEAPONS[p.weapon].pack * 0.35), x: p.x + rand(-12, 12), y: p.y + rand(-12, 12), life: 40 });
}
function angerArmy(p, loud = true) { for (const q of G.peds) if (q.kind === 'army' && !q.dead && (q === p || (distTo(p, q) < 700 && (loud || canSee(q, p, 260))))) q.angry = true; }
function alertGang(p, loud = true) { for (const q of G.peds) if ((q.kind === 'gang' || q.kind === 'boss') && !q.dead && (q === p || (distTo(p, q) < 420 && (loud || canSee(q, p, 260))))) q.angry = true; }

/* ---------- 攻撃 ---------- */
function fire(p, aim, from) {
  const w = WEAPONS[p.weapon]; if (p.cd > 0) return false;
  const isP = p === G.player; if (w.magic) return isP ? Occult.cast(p, aim, w) : false;
  if (isP && w.pack) { if ((p.ammo[p.weapon] || 0) <= 0) { Snd.play('click'); p.cd = 0.3; if (!w.thrown) UI.toast('弾切れ'); return false; } p.ammo[p.weapon]--; }
  p.cd = w.rate * (isP ? 1 : p.ally ? 2 : p.kind === 'boss' ? 1.3 : w.auto ? 1.6 : 3.2); p.atk = 0.18; Snd.play(w.snd, p.x, p.y);
  const sx = from ? from.x : p.x, sy = from ? from.y : p.y;
  if (w.melee) {
    p.swing = 0.2;
    for (const q of G.peds) {
      if (q === p || q.dead || q.car || (q === G.player && G.player.car)) continue;
      const d = distTo(p, q); if (d > w.melee + 6 * q.scale || Math.abs(angDiff(aim, Math.atan2(q.y - p.y, q.x - p.x))) > 0.95) continue;
      if (isP ? q.ally : q !== (p.ally ? p.tgt : G.player)) continue;
      const back = isP && !q.angry && !(q.spotT > 0) && !canSee(q, p); if (back && (q.foe || isLaw(q))) UI.toast('不意打ち', 1000);
      hurtPed(q, w.dmg * (isP ? (back ? 4 : 1) : p.ally ? 0.7 : 0.35), { type: w.cut ? 'cut' : 'fist', ang: aim, by: p }); if (!w.cut) break;
    }
    if (isP) for (const c of G.cars) if (distTo(p, c) < 40 && !c.dead) { hurtCar(c, w.dmg * 0.15, p); Snd.play('thud', c.x, c.y); break; }
    return true;
  }
  if (w.thrown) {
    const d = isP ? clamp(G.aimDist || 160, 60, 260) : 160;
    G.bullets.push({ t: 'molotov', x: sx, y: sy, vx: Math.cos(aim) * d / 0.6, vy: Math.sin(aim) * d / 0.6, life: 0.6, max: 0.6, by: p });
    if (isP) crime(p.x, p.y, 0.6); return true;
  }
  for (let i = 0; i < w.n; i++) {
    const err = w.spread * (isP ? (G.slow ? 0.35 : 1) : 2.1), a = aim + rand(-err, err), v = w.spd * rand(0.92, 1.06);
    G.bullets.push({ t: 'b', x: sx + Math.cos(aim) * 13, y: sy + Math.sin(aim) * 13, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: w.len, max: w.len, dmg: w.dmg * (isP ? 1 : p.ally ? 0.6 : 0.36), by: p, skip: p.car || null, pel: w.n > 1, ray: w.ray });
  }
  G.parts.push({ t: 'flash', x: sx + Math.cos(aim) * 17, y: sy + Math.sin(aim) * 17, z: 0, vx: 0, vy: 0, a: aim, r: w.n > 1 ? 15 : 10, life: 0.05, c: w.ray ? '#a0ffc0' : '#ffe2a0' });
  const ca = aim + 1.9; if (!w.ray) G.parts.push({ t: 'shell', x: sx, y: sy, z: 0, vx: Math.cos(ca) * 50, vy: Math.sin(ca) * 50, r: 1, life: 1.2, c: '#d9a441' });
  if (isP) { G.shake = Math.max(G.shake, w.kick); scare(p.x, p.y, 330); noise(p.x, p.y, 380); if (!p.noiseT || G.t > p.noiseT) { p.noiseT = G.t + 2; crime(p.x, p.y, 0.35, true); } }
  return true;
}
const friendly = (a, b) => { if (!a) return false; if ((a.kind === 'zomb') !== (b.kind === 'zomb')) return false; if (a === G.player || a.ally) return !!b.ally || (a.ally && (b === G.player || (b.kind === 'civ' && !b.crook))); if (b.ally) return false; if (a.wanted || b.wanted) return !!(a.wanted && b.wanted); return sameSide(a, b); };
const sameSide = (a, b) => a !== G.player && b !== G.player && ((a.kind === 'gang' || a.kind === 'boss') === (b.kind === 'gang' || b.kind === 'boss'));
function updateBullets(dt) {
  for (const b of G.bullets) {
    b.life -= dt;
    if (b.t === 'shell') {
      const n = Math.ceil(hyp(b.vx, b.vy) * dt / 9);
      for (let k = 0; k < n && b.life > 0; k++) { b.x += b.vx * dt / n; b.y += b.vy * dt / n; if (solidAt(b.x, b.y, 16) || G.cars.some((c) => c !== b.skip && !c.gone && hyp(c.x - b.x, c.y - b.y) < c.T.w * 0.7) || G.peds.some((p) => !p.dead && !p.car && p !== b.by && hyp(p.x - b.x, p.y - b.y) < 10)) b.life = 0; }
      if (b.life <= 0) explode(b.x, b.y, b.by); continue;
    }
    if (b.t === 'fball') { Occult.fball(b, dt); continue; }
    if (b.t === 'molotov') {
      b.x += b.vx * dt; b.y += b.vy * dt; if (solidAt(b.x, b.y, 30)) { b.x -= b.vx * dt * 2; b.y -= b.vy * dt * 2; b.life = 0; }
      if (b.life <= 0) { Snd.play('glass', b.x, b.y); for (let i = 0; i < 9; i++) G.fires.push({ x: b.x + rand(-34, 34), y: b.y + rand(-34, 34), r: rand(14, 24), life: rand(5, 8), by: b.by }); scare(b.x, b.y, 300); }
      continue;
    }
    const d = hyp(b.vx, b.vy) * dt, n = Math.ceil(d / 7);
    for (let k = 0; k < n && b.life > 0; k++) {
      b.x += b.vx * dt / n; b.y += b.vy * dt / n;
      if (solidAt(b.x, b.y, 16)) { sparks(b.x, b.y, 3); b.life = 0; break; }
      for (const c of G.cars) { if (c === b.skip) continue; const l = toLocal(c, b.x, b.y); if (Math.abs(l.x) < c.T.l / 2 && Math.abs(l.y) < c.T.w / 2) { b.life = 0; sparks(b.x, b.y, 3); hurtCar(c, b.dmg * 0.45, b.by); if (c === G.player.car) hurtPed(G.player, b.dmg * 0.4, { type: 'fist', by: b.by }); else if (c.driver && chance(0.16) && b.by === G.player) shootDriver(c, Math.atan2(b.vy, b.vx)); if (chance(0.2)) Snd.play('glass', c.x, c.y); break; } }
      if (b.life <= 0) break;
      for (const p of G.peds) {
        if (p.dead || p === b.by || (p === G.player && p.car) || friendly(b.by, p) || hyp(p.x - b.x, p.y - b.y) > 9 * p.scale) continue;
        const a = Math.atan2(b.vy, b.vx); hurtPed(p, b.dmg, { type: b.ray ? 'ray' : b.pel ? 'pellet' : 'bullet', ang: a, by: b.by, close: distTo(p, b.by) < 90 });
        if (chance(0.35) && G.gore) bloodStreak(p.x + Math.cos(a) * 8, p.y + Math.sin(a) * 8, p.x + Math.cos(a) * rand(18, 40), p.y + Math.sin(a) * rand(18, 40), rand(1, 2.4));
        b.life = 0; break;
      }
    }
  }
  G.bullets = G.bullets.filter((b) => b.life > 0);
  for (const f of G.fires) {
    f.life -= dt; if (chance(dt * 9)) G.parts.push({ t: 'fire', x: f.x + rand(-f.r, f.r) * 0.6, y: f.y + rand(-f.r, f.r) * 0.6, z: 0, vx: rand(-8, 8), vy: rand(-26, -8), r: rand(5, 11), life: rand(0.3, 0.7), max: 0.7 });
    for (const p of G.peds) if (!p.dead && !(p === G.player && p.car) && hyp(p.x - f.x, p.y - f.y) < f.r) { if (p === G.player) hurtPed(p, 16 * dt, { type: 'fire', by: f.by }); else if (!p.burn) { p.burn = f.by || true; p.st = 'burn'; Snd.play('scream', p.x, p.y); if (f.by === G.player && p.kind !== 'zomb') crime(p.x, p.y, 0.7); } }
    for (const c of G.cars) if (!c.dead && hyp(c.x - f.x, c.y - f.y) < f.r + 14) hurtCar(c, 11 * dt, f.by);
  }
  G.fires = G.fires.filter((f) => f.life > 0);
}
function explode(x, y, by) {
  Snd.play('boom', x, y); G.shake = Math.max(G.shake, 16 * clamp(1.3 - hyp(x - G.cam.x, y - G.cam.y) / 700, 0, 1)); scorch(x, y, 62);
  G.parts.push({ t: 'boom', x, y, z: 0, vx: 0, vy: 0, r: 105, life: 0.4, max: 0.4 });
  for (let i = 0; i < 22; i++) { const a = rand(0, TAU), v = rand(20, 190); G.parts.push({ t: 'fire', x, y, z: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rand(9, 22), life: rand(0.4, 1.1), max: 1.1 }); }
  puff(x, y, 16, '#2a2a2c', 110); sparks(x, y, 24);
  for (const p of G.peds) { if (p.dead || (p === G.player && p.car)) continue; const d = hyp(p.x - x, p.y - y); if (d < 105) hurtPed(p, d < 62 ? 220 : 70, { type: 'boom', ang: Math.atan2(p.y - y, p.x - x), by }); }
  for (const c of G.cars) { const d = hyp(c.x - x, c.y - y); if (!c.dead && d > 1 && d < 105) { hurtCar(c, 60, by); const a = Math.atan2(c.y - y, c.x - x); c.vx += Math.cos(a) * 160 / c.T.m; c.vy += Math.sin(a) * 160 / c.T.m; } }
  scare(x, y, 520);
}

/* ---------- 動き ---------- */
function movePed(p, dx, dy, sp, dt) {
  p.vx *= Math.exp(-7 * dt); p.vy *= Math.exp(-7 * dt);
  let nx = p.x + (dx * sp + p.vx) * dt, ny = p.y + (dy * sp + p.vy) * dt;
  if (isWater(nx, ny)) { if (!isWater(nx, p.y)) ny = p.y; else if (!isWater(p.x, ny)) nx = p.x; else { nx = p.x; ny = p.y; } }
  const h = pushOut(nx, ny, 7 * p.scale); if (h) { nx = h.x; ny = h.y; }
  const m = hyp(nx - p.x, ny - p.y); p.sp = m / Math.max(dt, 0.001); p.ph += m * 0.13; p.x = nx; p.y = ny;
  if (p.foot > 0 && G.gore) { p.step = (p.step || 0) + m; if (p.step > 13) { p.step = 0; p.foot -= 0.07; p.side = !p.side; const s = p.side ? 3 : -3; bloodDot(p.x - Math.sin(p.a) * s, p.y + Math.cos(p.a) * s, 1.9); } }
  if (m > 0.2) for (const q of G.pools) if (hyp(q.x - p.x, q.y - p.y) < q.r) p.foot = 1;
}
/* 壁を避けながら目標へ向かう */
function steerTo(p, tx, ty, sp, dt) {
  const base = Math.atan2(ty - p.y, tx - p.x);
  p.av = (p.av || 0) - dt; let a = base;
  const ok = (q) => { for (const d of [14, 30]) { const x = p.x + Math.cos(q) * d, y = p.y + Math.sin(q) * d; if (solidAt(x, y) || isWater(x, y)) return false; } return true; };
  if (p.av > 0 && ok(p.avA)) a = p.avA;
  else if (!ok(base)) { const s = p.seed % 2 ? 1 : -1; for (const o of [0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3]) if (ok(base + o * s)) { a = base + o * s; p.avA = a; p.av = 0.45; break; } }
  p.a += angDiff(p.a, a) * Math.min(1, dt * 10); movePed(p, Math.cos(a), Math.sin(a), sp, dt);
}
const carComing = (x, y) => G.cars.some((c) => { const v = carSpeed(c); if (v < 35 || Math.abs(c.x - x) > 260 || Math.abs(c.y - y) > 260) return false; const dx = x - c.x, dy = y - c.y, al = (dx * c.vx + dy * c.vy) / v, la = Math.abs(dx * c.vy - dy * c.vx) / v; return al > -20 && al < v * 1.5 + 30 && la < 62; });
/* 突っ込んでくる車から横へ飛びのく */
function dodgeCar(p, dt) {
  p.dg = (p.dg || 0) - dt;
  if (p.dg <= 0) { p.dg = 0.12; p.dv = null; for (const c of G.cars) { const v = carSpeed(c); if (v < 45 || Math.abs(c.x - p.x) > 210 || Math.abs(c.y - p.y) > 210) continue; const dx = p.x - c.x, dy = p.y - c.y, al = (dx * c.vx + dy * c.vy) / v, la = (c.vx * dy - c.vy * dx) / v; if (al > 0 && al < v * 0.65 + c.T.l / 2 && Math.abs(la) < c.T.w / 2 + 11) { const s = la >= 0 ? 1 : -1; p.dv = [-c.vy / v * s, c.vx / v * s]; break; } } }
  if (!p.dv) return false; p.a = Math.atan2(p.dv[1], p.dv[0]); movePed(p, p.dv[0], p.dv[1], 135, dt); return true;
}
function walkAlong(p, dt, sp = 38) {
  if (p.wn === undefined) { let m = 1e9; World.walk.forEach((n, i) => { const d = hyp(n.x - p.x, n.y - p.y); if (d < m) { m = d; p.wn = i; } }); p.off = rand(-7, 7); }
  // 車道を渡る前に、信号と近づく車を見る
  if (p.wp !== undefined && Math.floor(p.wp / 4) !== Math.floor(p.wn / 4)) {
    const A = World.walk[p.wp], B = World.walk[p.wn];
    if (hyp(A.x - p.x, A.y - p.y) < 22) { const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, q = nearestNode(mx, my), dir = Math.abs(A.x - B.x) > Math.abs(A.y - B.y) ? 'h' : 'v'; if ((q.lights && hyp(q.x - mx, q.y - my) < 150 && lightOf(q) !== dir) || carComing(mx, my)) { p.a += angDiff(p.a, Math.atan2(B.y - p.y, B.x - p.x)) * Math.min(1, dt * 6); movePed(p, 0, 0, 0, dt); return; } }
    sp = Math.max(sp, 56);
  }
  const n = World.walk[p.wn];
  if (hyp(n.x + p.off - p.x, n.y + p.off - p.y) < 12) { const o = n.links.filter((l) => l !== p.wp); p.wp = p.wn; p.wn = o.length ? pick(o) : n.links[0]; }
  const t = World.walk[p.wn]; steerTo(p, t.x + p.off, t.y + p.off, sp, dt);
}
/* 見張りはときどき別の方向へ向き直る */
function lookAround(p, dt) { p.lkT = (p.lkT === undefined ? rand(1, 4) : p.lkT) - dt; if (p.lkT <= 0 || p.lkA === undefined) { p.lkT = rand(2.5, 5.5); p.lkA = p.a + rand(-2.2, 2.2); } p.a += angDiff(p.a, p.lkA) * Math.min(1, dt * 2.4); movePed(p, 0, 0, 0, dt); }
function updatePed(p, dt) {
  p.cd -= dt; p.atk = Math.max(0, (p.atk || 0) - dt); p.swing = Math.max(0, (p.swing || 0) - dt);
  const pl = G.player, d = distTo(p, pl);
  if (p.report) { p.report.t -= dt; if (p.report.t <= 0) { addHeat(p.report.sev); p.report = null; } }
  if (p.ice > 0) { p.ice -= dt; movePed(p, 0, 0, 0, dt); if (p.burn) p.ice = 0; return; }
  if (p.kind === 'zomb') { Occult.zomb(p, dt); return; }
  if (p.burn) { p.stT -= dt; if (p.stT <= 0) { p.stT = rand(0.3, 0.8); p.dir = rand(0, TAU); } p.a = p.dir; movePed(p, Math.cos(p.dir), Math.sin(p.dir), 125, dt); if (chance(dt * 14)) G.parts.push({ t: 'fire', x: p.x, y: p.y, z: 6, vx: rand(-12, 12), vy: rand(-30, -8), r: rand(4, 9), life: 0.5, max: 0.5 }); hurtPed(p, 20 * dt, { type: 'fire', by: p.burn }); return; }
  if (p.cuffed) { Crims.held(p, dt); return; }
  if (p.patient) { movePed(p, 0, 0, 0, dt); return; }
  if (p.ally) { Crew.ai(p, dt); return; }
  if (p.st === 'crawl') { p.wound -= dt; const ox = p.x, oy = p.y; p.a = Math.atan2(p.y - pl.y, p.x - pl.x); movePed(p, Math.cos(p.a), Math.sin(p.a), 9, dt); if (G.gore && chance(dt * 14)) bloodStreak(ox, oy, p.x - Math.cos(p.a) * 6, p.y - Math.sin(p.a) * 6, 5, 0.5); if (p.wound <= 0) hurtPed(p, 99, { type: 'fire', by: null }); return; }
  if (p.kind === 'civ') {
    if (dodgeCar(p, dt)) return;
    if (p.crook) { Crims.crook(p, dt); return; }
    if (p.clerk || p.resident) { if (indoorPed(p, dt)) return; }
    if (p.post && p.st !== 'flee') { if (distTo(p, p.post) > 30) steerTo(p, p.post.x, p.post.y, 36, dt); else movePed(p, 0, 0, 0, dt); return; }
    if (p.st === 'flee') { p.stT -= dt; if (p.stT <= 0) { p.st = 'walk'; p.wn = undefined; } const a = Math.atan2(p.y - p.fy, p.x - p.fx) + Math.sin(p.seed + G.t * 1.4) * 0.5; steerTo(p, p.x + Math.cos(a) * 80, p.y + Math.sin(a) * 80, p.report ? 85 : 112, dt); }
    else walkAlong(p, dt, 34 + p.seed % 12);
    return;
  }
  const law = isLaw(p), army = p.kind === 'army';
  if (army && G.heat === 0 && G.baseT < 5) p.angry = false;
  p.spotT = Math.max(0, (p.spotT || 0) - dt);
  if (law && G.heat > 0 && !pl.dead && (canSee(p, pl, 420) || (p.spotT > 0 && d < 440 && los(p.x, p.y, pl.x, pl.y)))) { p.spotT = 2.5; G.unseen = 0; G.lastSeen = { x: pl.x, y: pl.y }; }
  const inBase = army && !p.angry && pl.x > World.base.x && pl.x < World.base.x + World.base.w && pl.y > World.base.y && pl.y < World.base.y + World.base.h;
  if ((p.foe && !p.angry && !law) || inBase) {       // 見つかるまでに少し間がある。近いほど早い
    if (!pl.dead && canSee(p, pl)) p.alert = (p.alert || 0) + dt * (d < 80 ? 4 : 2.3 - d / 180); else p.alert = Math.max(0, (p.alert || 0) - dt * 0.25);
    if (p.alert >= 1) { p.angry = true; Snd.play('alert', p.x, p.y); if (inBase) { angerArmy(p); if (G.heat < 5) addHeat(5 - G.heatPts); } else for (const q of G.peds) if (q.foe && q !== p && distTo(p, q) < 130) q.angry = true; }
  }
  if (p.inv) { p.inv.t -= dt; if (p.inv.t <= 0) p.inv = null; }
  p.aimT = Math.max(0, (p.aimT || 0) - dt); if (law && !army && p.quarry && !(G.heat > 0 && p.spotT > 0) && Crims.cop(p, dt)) return;
  const hostile = !pl.dead && G.mode !== 'dead' && (army ? G.heat >= 6 || p.angry : law ? G.heat > 0 : p.angry);
  if (!hostile) {
    if (p.inv && !G.jail) { if (hyp(p.inv.x - p.x, p.inv.y - p.y) > 40 && p.inv.t < 4.4) steerTo(p, p.inv.x, p.inv.y, 62, dt); else { p.a += angDiff(p.a, Math.atan2(p.inv.y - p.y, p.inv.x - p.x)) * Math.min(1, dt * 7); movePed(p, 0, 0, 0, dt); } return; }
    if (law) { if (p.post) { if (distTo(p, p.post) > 26) steerTo(p, p.post.x, p.post.y, 55, dt); else lookAround(p, dt); } else if (!dodgeCar(p, dt)) walkAlong(p, dt); if (!army && !G.jail && d < 170 && !pl.car && pl.blood > 0.35 && !pl.dead && canSee(p, pl, 170)) { UI.toast('返り血を警官に見られた'); addHeat(1 - G.heatPts); } }
    else if (p.post) { if (distTo(p, p.post) > 26) steerTo(p, p.post.x, p.post.y, 45, dt); else lookAround(p, dt); }
    else walkAlong(p, dt);
    return;
  }
  if (!law) p.angry = true;
  const see = d < 440 && (!law || p.spotT > 0) && los(p.x, p.y, pl.x, pl.y), w = WEAPONS[p.weapon], ta = Math.atan2(pl.y - p.y, pl.x - p.x);
  if (law && !see) {      // 見失ったら、最後に見た場所のまわりを探す
    p.sT = (p.sT || 0) - dt; if (!p.sq || p.sT <= 0 || hyp(p.sq.x - p.x, p.sq.y - p.y) < 16) { const o = G.lastSeen || pl, r = Math.min(260, 20 + G.unseen * 26); p.sq = freeSpot(o.x + rand(-r, r), o.y + rand(-r, r), 8); p.sT = 5; }
    steerTo(p, p.sq.x, p.sq.y, G.unseen < 3 ? 122 : 74, dt); return;
  }
  if (law && G.heat === 1) {              // 手配1は捕まえに来る
    if (d < 26 && !(pl.car && hyp(pl.car.vx, pl.car.vy) > 40)) { G.arrest += dt * 1.6; p.a = ta; movePed(p, 0, 0, 0, dt); } else steerTo(p, pl.x, pl.y, 132, dt);
    return;
  }
  if (law && !army && G.heat === 2 && see && d < 240) {   // 手配2は銃を向けて止まれと言う
    if (G.aimed <= 0 && G.defy < 0.1) UI.toast('警官「動くな！　手を上げろ！」'); G.aimed = 0.3;
    if (d > 120) steerTo(p, pl.x, pl.y, 60, dt); else movePed(p, 0, 0, 0, dt); p.a = ta; return;
  }
  const range = w.melee ? 24 : p.weapon === 'shotgun' ? 190 : 250;
  if (see && d < range) {
    p.a += angDiff(p.a, ta) * Math.min(1, dt * 9); p.str = p.str || (chance(0.5) ? 1 : -1); if (chance(dt * 0.7)) p.str *= -1;
    const sa = ta + Math.PI / 2 * p.str; movePed(p, w.melee ? 0 : Math.cos(sa), w.melee ? 0 : Math.sin(sa), p.kind === 'boss' ? 60 : 34, dt);
    p.see = (p.see || 0) + dt; if (p.see > 0.4 && p.cd <= 0) fire(p, ta);
  } else { p.see = 0; steerTo(p, pl.x, pl.y, p.kind === 'boss' ? 95 : 118, dt); }
}
function updatePeds(dt) {
  for (const p of G.peds) { if (p === G.player) continue; if (p.dead) { p.deadT += dt; continue; } updatePed(p, dt); }
  // 重なりをほどく
  const L = G.peds.filter((p) => !p.dead && !(p === G.player && p.car));
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], dx = b.x - a.x, dy = b.y - a.y, q = dx * dx + dy * dy; if (q < 180 && q > 0.01) { const d = Math.sqrt(q), m = (13.4 - d) / 2; if (m > 0) { if (a !== G.player) { a.x -= dx / d * m; a.y -= dy / d * m; } if (b !== G.player) { b.x += dx / d * m; b.y += dy / d * m; } } } }
  // 古い死体は地面に焼きつける
  const dead = G.peds.filter((p) => p.dead && p !== G.player && !p.gone);
  const bake = new Set(dead.filter((p) => p.deadT > 25 || distTo(p, G.cam) > 1500)); if (dead.length > 40) dead.slice(0, dead.length - 40).forEach((p) => bake.add(p));
  bake.forEach((p) => { if (!isWater(p.x, p.y)) Decals.stamp(p.x, p.y, 26, (g) => drawCorpse(g, p)); });
  G.peds = G.peds.filter((p) => p === G.player || (!bake.has(p) && !p.gone && (p.dead || p.keep || distTo(p, G.cam) < 1350)));
}
