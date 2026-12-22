'use strict';
/* 宇宙人・魔法・ゾンビ。団地の子供探し、円盤のムービー、廃墟の魔法陣 */
const ODD0 = { baby: false, friend: false, book: false, magic: false };
const Occult = {
  hopeT: 0, coolT: 0, zT: 0, copT: 0,
  reset() { G.ufo = null; G.abd = []; G.bolts = []; this.hopeT = 0; },

  /* ---------- 団地と廃墟の中 ---------- */
  fill(room, q) {
    const R = room.R, o = G.odd; room.spots = R.spots.map((s) => ({ ...s, open: false, id: null })); const L = room.spots;
    if (q.id === 'apart') {
      o.baby = false; if (!o.friend) { pick(L.slice(2)).id = 'baby'; UI.toast('どこかの押し入れから「ピポ……ピポ……」と声がする', 5000); }
      for (const at of R.beds) if (chance(0.6)) { const k = spawnPed('civ', at.x, at.y, { resident: true, keep: true, asleep: true, st: 'post', ri: 0 }); delete k.look.umb; }
    } else {
      if (!o.book && !o.magic) pick(L).id = 'book'; R.zomb.forEach((z) => this.spawnZ(z.x, z.y, { keep: true })); UI.toast(o.magic ? '腐った匂いがする' : '本棚のどこかに、魔法の本がある', 4500);
    }
  },
  acts(p, r) {
    const o = G.odd, R = r.R; if (distTo(p, R.door) < 34) return [['E', o.baby ? '宇宙人の子供を抱いて外へ出る' : '外へ出る', () => this.leave(r)]];
    let s = null, m = 33; for (const q of r.spots) if (!q.open && distTo(p, q) < m) { m = distTo(p, q); s = q; }
    if (s) return [['E', r.type === 'apart' ? '押し入れを探す' : '本棚を調べる', () => doAct(0.8, '探している', () => this.open(s, r))]];
    if (R.circle && distTo(p, R.circle) < 48) return [['E', o.magic ? '魔力を満たす' : o.book ? '魔法陣の上で本を読む' : '魔法陣を調べる', () => this.ritual(R.circle)]];
    return [];
  },
  open(s, r) {
    s.open = true; Snd.play('click'); const o = G.odd;
    if (s.id === 'baby') { o.baby = true; Snd.play('ufo'); UI.toast('宇宙人の子供がいた！　外へ連れて行こう', 5000); return; }
    if (s.id === 'book') { o.book = true; Snd.play('magic'); UI.toast('魔法の本を見つけた。奥の魔法陣の上で読もう', 5000); return; }
    const q = Math.random(); if (q < 0.3) { const n = irand(20, 120); G.money += n; Snd.play('cash'); UI.toast('+' + yen(n), 1200); } else if (q < 0.7) { const id = pick(['bottle', 'rag', 'fuel']); Shop.give(id); UI.toast(`${ITEMS[id].n}を見つけた`); } else UI.toast('何もない', 1200);
  },
  ritual(c) {
    const o = G.odd; if (!o.book && !o.magic) { UI.toast('線が弱く光っている。読むための本が要る'); return; }
    if (o.magic) { G.mp = 100; Snd.play('magic'); UI.toast('魔力が満ちた'); return; }
    doAct(3, '呪文を読んでいる', () => { o.magic = true; const p = G.player; ['mfire', 'mbolt', 'mice'].forEach((k) => { p.owned[k] = true; }); p.weapon = 'mfire'; G.mp = 100; Snd.play('magic'); G.shake = 8; for (let i = 0; i < 40; i++) { const a = rand(0, TAU); G.parts.push({ t: 'fire', x: c.x + Math.cos(a) * 44, y: c.y + Math.sin(a) * 44, z: 0, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, r: rand(4, 9), life: rand(0.4, 1), max: 1 }); } UI.banner('魔法を覚えた', '火球・雷・氷。武器の切り替えで選ぶ'); saveGame(); });
  },
  leave(r) {
    let heat = 0; for (const w of G.peds) if (w.report && !w.dead) heat = Math.max(heat, w.report.sev, 1);
    Shop.restore(); Snd.play('click'); if (G.odd.baby) { this.startMovie(); return; } if (heat) addHeat(heat);
  },

  /* ---------- ムービー ---------- */
  startMovie() {
    const p = G.player; G.mode = 'movie'; document.body.classList.remove('play'); document.body.classList.add('movie'); $('talk').lastElementChild.textContent = '押すとムービーを飛ばす'; setHeat(0); p.safe = 1e9; p.weapon = 'fist'; Input.tapSkip = false; G.movie = { t: 0, say: -1 }; G.ufo = { x: p.x + 260, y: p.y + 60, z: 6, a: 0, mode: 'movie', beam: 0 };
    for (const k of G.peds) if (isLaw(k) && !k.dead) { k.quarry = null; k.spotT = 0; } Snd.play('ufo');
  },
  LINES: [[0.4, 'シグレ', '……なんだ、空が明るい。'], [4.2, '宇宙人', 'ピポ、パポ。（その子を、ずっと探していた）'], [7.4, 'シグレ', 'ほら、迎えが来たぞ。もう隠れんぼは終わりだ。'], [10.4, '宇宙人', 'ポピ。（これを持っていけ。困ったときは、空から助ける）']],
  movie(dt) {
    const M = G.movie, p = G.player, u = G.ufo; M.t += dt; const t = M.t, skip = Input.pressed('Space') || Input.pressed('Enter') || Input.tapSkip; Input.tapSkip = false;
    u.z = t < 13 ? lerp(6, 1, smooth(0.6, 4, t)) : lerp(1, 7, smooth(13, 15.4, t)); u.x = p.x + lerp(260, 0, smooth(0.6, 4, t)) - 500 * smooth(13.6, 15.6, t); u.y = p.y + 62 - 200 * smooth(13.6, 15.6, t); u.beam = smooth(3.8, 4.6, t) * (1 - smooth(12.4, 13, t)); u.a += dt * 3;
    p.a += angDiff(p.a, Math.PI / 2) * Math.min(1, dt * 4); if (t > 8.6 && G.odd.baby) { G.odd.baby = false; M.up = t; Snd.play('ufo'); }
    let i = -1; this.LINES.forEach((l, k) => { if (t > l[0] && t < l[0] + 2.9) i = k; }); if (i !== M.say) { M.say = i; $('talk').classList.toggle('hidden', i < 0); if (i >= 0) { $('tkName').textContent = this.LINES[i][1]; $('tkText').textContent = this.LINES[i][2]; } }
    if ((skip && t > 0.8) || t > 15.8) this.endMovie();
  },
  endMovie() {
    const p = G.player; $('talk').classList.add('hidden'); document.body.classList.remove('movie'); $('talk').lastElementChild.textContent = 'クリックか Space で進む'; G.movie = null; G.ufo = null; Object.assign(G.odd, { baby: false, friend: true }); p.safe = 3; p.owned.ray = true; p.weapon = 'ray'; UI.resume(); Snd.play('win'); UI.banner('宇宙人の銃を手に入れた', '弾は無限。警察に追われると円盤が助けに来る'); saveGame();
  },

  /* ---------- 円盤の加勢 ---------- */
  chaser() {
    const p = G.player.car || G.player; let b = null, m = 520;
    for (const k of G.peds) if (!k.dead && isLaw(k) && !k.post && distTo(k, p) < m) { m = distTo(k, p); b = k; } for (const c of G.cars) if (c.ai === 'cop' && !c.dead && !c.gone && c !== G.player.car && distTo(c, p) < m) { m = distTo(c, p); b = c; } return b;
  },
  help(dt) {
    const p = G.player, o = p.car || p; this.coolT = Math.max(0, this.coolT - dt); let u = G.ufo; const can = G.mode === 'play' && !G.room && !G.jail && !p.train;
    if (!u) { this.hopeT = can && G.odd.friend && G.heat >= 2 && G.unseen < 3 ? this.hopeT + dt : 0; if (this.hopeT > 5 && this.coolT <= 0) { this.hopeT = 0; G.ufo = { x: o.x + 700, y: o.y - 500, z: 5, a: 0, mode: 'help', beam: 0, t: 0, idle: 0 }; Snd.play('ufo'); UI.toast('空が光った。宇宙人が助けに来た！', 4500); } return; }
    if (u.mode === 'movie') return; u.a += dt * 3; u.t += dt;
    if (u.mode === 'away') { u.z += dt * 3; u.x += dt * 420; u.y -= dt * 260; u.beam = Math.max(0, u.beam - dt * 3); if (u.z > 7) { G.ufo = null; this.coolT = 120; } return; }
    if (!can || u.t > 26 || u.idle > 2.5) { if (can && G.heat > 0) { setHeat(0); G.aimed = G.defy = 0; UI.toast('円盤が追っ手を連れ去った', 3500); } u.mode = 'away'; return; }
    const k = this.chaser(), to = k || o, e = 1 - Math.exp(-3.4 * dt); u.x += (to.x - u.x) * e; u.y += (to.y - u.y) * e; u.z += (1.2 - u.z) * e; u.idle = k ? 0 : u.idle + dt; u.beam += ((k && u.z < 1.8 ? 1 : 0) - u.beam) * Math.min(1, dt * 6);
    if (k && u.z < 1.8 && hyp(u.x - k.x, u.y - k.y) < 46) { G.abd.push({ k, x: k.x, y: k.y, t: 0, car: !!k.T }); if (k.T) { G.cars = G.cars.filter((c) => c !== k); } else G.peds = G.peds.filter((c) => c !== k); Snd.play('ufo', k.x, k.y); }
  },

  /* ---------- 魔法 ---------- */
  cast(p, aim, w) {
    if (G.mp < w.magic) { Snd.play('click'); p.cd = 0.35; UI.toast('魔力が足りない。少し待つと戻る', 1200); return false; }
    G.mp -= w.magic; p.cd = w.rate; p.atk = 0.18; Snd.play('magic', p.x, p.y); crime(p.x, p.y, 0.4); const X = p.x + Math.cos(aim) * 12, Y = p.y + Math.sin(aim) * 12;
    if (w.spell === 'fire') { G.bullets.push({ t: 'fball', x: X, y: Y, vx: Math.cos(aim) * 430, vy: Math.sin(aim) * 430, life: 0.75, by: p }); return true; }
    const near = (x, y, r, cone, not) => { let b = null, m = r; for (const q of G.peds) { if (q === p || q.dead || q.ally || q.cuffed || not.includes(q)) continue; const d = hyp(q.x - x, q.y - y); if (d < m && (!cone || Math.abs(angDiff(aim, Math.atan2(q.y - y, q.x - x))) < cone) && los(x, y, q.x, q.y)) { m = d; b = q; } } return b; };
    if (w.spell === 'bolt') {
      const hit = []; let x = X, y = Y, q = near(p.x, p.y, 290, 0.45, hit); const pts = [[X, Y]]; if (!q) pts.push([X + Math.cos(aim) * 170, Y + Math.sin(aim) * 170]);
      while (q && hit.length < 4) { hit.push(q); pts.push([q.x, q.y]); x = q.x; y = q.y; q = near(x, y, 130, 0, hit); }
      G.bolts.push({ pts, life: 0.28 }); hit.forEach((k, i) => hurtPed(k, 75 - i * 12, { type: 'zap', ang: aim, by: p })); if (!hit.length) for (const c of G.cars) if (c !== p.car && distTo(c, p) < 190 && Math.abs(angDiff(aim, Math.atan2(c.y - p.y, c.x - p.x))) < 0.3) { hurtCar(c, 45, p); break; } return true;
    }
    for (let i = 0; i < 26; i++) { const a = aim + rand(-0.5, 0.5), v = rand(120, 420); G.parts.push({ t: 'puff', x: X, y: Y, z: 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 0, r: rand(2, 5), life: rand(0.3, 0.6), max: 0.6, c: '#bfeaff' }); }
    for (const q of G.peds) if (q !== p && !q.dead && !q.ally && distTo(p, q) < 165 && Math.abs(angDiff(aim, Math.atan2(q.y - p.y, q.x - p.x))) < 0.55 && los(p.x, p.y, q.x, q.y)) { q.ice = 6; hurtPed(q, 14, { type: 'zap', ang: aim, by: p }); } return true;
  },
  burst(b) { Snd.play('boom', b.x, b.y); scorch(b.x, b.y, 26); G.parts.push({ t: 'boom', x: b.x, y: b.y, z: 0, vx: 0, vy: 0, r: 46, life: 0.3, max: 0.3 }); for (let i = 0; i < 4; i++) G.fires.push({ x: b.x + rand(-16, 16), y: b.y + rand(-16, 16), r: rand(12, 18), life: rand(2, 3.5), by: b.by }); for (const q of G.peds) if (q !== b.by && !q.dead && !q.ally && hyp(q.x - b.x, q.y - b.y) < 44) hurtPed(q, 34, { type: 'fire', by: b.by }); for (const c of G.cars) if (hyp(c.x - b.x, c.y - b.y) < 44) hurtCar(c, 40, b.by); },
  fball(b, dt) { const n = 4; for (let k = 0; k < n && b.life > 0; k++) { b.x += b.vx * dt / n; b.y += b.vy * dt / n; if (solidAt(b.x, b.y, 14) || G.peds.some((q) => q !== b.by && !q.dead && !q.ally && !q.car && hyp(q.x - b.x, q.y - b.y) < 12 * q.scale) || G.cars.some((c) => c !== G.player.car && hyp(c.x - b.x, c.y - b.y) < c.T.w * 0.7)) b.life = 0; } if (chance(0.7)) G.parts.push({ t: 'fire', x: b.x, y: b.y, z: 0, vx: rand(-14, 14), vy: rand(-14, 14), r: rand(4, 8), life: 0.3, max: 0.4 }); if (b.life <= 0) this.burst(b); },

  /* ---------- ゾンビ ---------- */
  spawnZ(x, y, o = {}) { const f = freeSpot(x, y, 8), k = spawnPed('zomb', f.x, f.y, { foe: true, angry: true, fear: 1, ...o }); return k; },
  zomb(p, dt) {
    const pl = G.player; if (p.burn) { if (chance(dt * 16)) G.parts.push({ t: 'fire', x: p.x, y: p.y, z: 6, vx: rand(-12, 12), vy: rand(-30, -8), r: rand(5, 10), life: 0.5, max: 0.5 }); for (const q of G.peds) if (q.kind === 'zomb' && !q.burn && !q.dead && distTo(p, q) < 17) q.burn = p.burn; hurtPed(p, 24 * dt, { type: 'fire', by: p.burn }); if (p.dead) return; }
    else if (!G.room && Sky.n < 0.25 && Sky.cloud < 0.6) p.burn = true;       // 朝日を浴びると燃える
    p.zT = (p.zT || 0) - dt; if (p.zT <= 0 || (p.tz && (p.tz.dead || p.tz.kind === 'zomb'))) { p.zT = 0.4; let b = null, m = 330; for (const q of G.peds) { if (q.dead || q.kind === 'zomb' || (q === pl && (pl.car || pl.train))) continue; const d = distTo(p, q) - (q === pl ? 60 : 0); if (d < m && los(p.x, p.y, q.x, q.y)) { m = d; b = q; } } p.tz = b; if (b && !G.room) scare(p.x, p.y, 110, true); }
    const t = p.tz; if (!t) { p.wT = (p.wT || 0) - dt; if (p.wT <= 0) { p.wT = rand(2, 5); p.wa = rand(0, TAU); } if (p.seed % 3 && !G.room) steerTo(p, p.x + Math.cos(p.wa) * 60, p.y + Math.sin(p.wa) * 60, 22, dt); else lookAround(p, dt); return; }
    const d = distTo(p, t), a = Math.atan2(t.y - p.y, t.x - p.x); if (d > 17) { steerTo(p, t.x, t.y, d < 95 ? 98 : 56, dt); return; }
    p.a += angDiff(p.a, a) * Math.min(1, dt * 9); movePed(p, 0, 0, 0, dt); if (p.cd <= 0) { p.cd = 0.95; p.swing = 0.2; hurtPed(t, t === pl ? 7 : 24, { type: 'fist', ang: a, by: p }); if (t.dead && t !== pl && t.kind === 'civ' && !t.gone) t.turn = G.t + 4; }
  },
  update(dt) {
    G.mp = Math.min(100, G.mp + 9 * dt); this.help(dt); for (const b of G.bolts) b.life -= dt; G.bolts = G.bolts.filter((b) => b.life > 0); for (const a of G.abd) a.t += dt; G.abd = G.abd.filter((a) => a.t < 1.1);
    // ゾンビに殺された人は起き上がる
    if (G.peds.filter((q) => q.kind === 'zomb' && !q.dead).length < 14) for (const q of [...G.peds]) if (q.dead && q.turn && G.t > q.turn && !q.gone) { q.turn = 0; q.gone = true; const z = this.spawnZ(q.x, q.y); z.look.top = q.look.top; z.look.pants = q.look.pants; }
    if (G.room || G.mode !== 'play') return; this.zT -= dt;
    if (this.zT <= 0) { this.zT = 2.5; const r = World.ruinAt, me = G.player.car || G.player; if (r && Sky.n > 0.75 && distTo(me, r) < 900 && G.peds.filter((q) => q.kind === 'zomb' && !q.dead).length < 7) { const a = rand(0, TAU), d = rand(60, 330), f = freeSpot(r.x + Math.cos(a) * d, r.y + Math.sin(a) * d, 9); if (hyp(f.x - me.x, f.y - me.y) > 260 && !isWater(f.x, f.y)) this.spawnZ(f.x, f.y); } }
    // 警官と兵士はゾンビを撃つ
    const Z = G.peds.filter((q) => q.kind === 'zomb' && !q.dead); if (Z.length) for (const k of G.peds) if (isLaw(k) && !k.dead && G.heat === 0 && k.cd <= 0) { const z = Z.find((q) => distTo(q, k) < 210 && los(k.x, k.y, q.x, q.y)); if (z) { k.a = Math.atan2(z.y - k.y, z.x - k.x); k.aimT = 1.5; fire(k, k.a); } }
  },

  /* ---------- 火炎瓶 ---------- */
  craft(b, again) { const g = G.player.bag, L = ['bottle', 'rag', 'fuel'], ok = L.every((k) => g[k] > 0); if (!ok && !L.some((k) => g[k] > 0)) return; UI.item(b, '火炎瓶を作る', ok ? '3 本' : '材料不足', '材料は ' + L.map((k) => `${ITEMS[k].n} ${g[k] || 0}/1`).join('、'), () => { L.forEach((k) => Shop.take(k)); const p = G.player; p.owned.molotov = true; p.ammo.molotov = (p.ammo.molotov || 0) + 3; Snd.play('glass'); UI.toast('火炎瓶を 3 本作った。ゾンビによく効く'); again(); }, !ok); },
  siphon(p) {
    if (p.car || G.room || p.bag.fuel >= 3) return null; const c = G.cars.find((c) => !c.dead && !c.driver && !c.T.boat && !c.siph && carSpeed(c) < 5 && distTo(c, p) < 40); if (!c) return null;
    return ['G', 'ガソリンを抜く', () => doAct(1.8, 'ガソリンを抜いている', () => { c.siph = true; Shop.give('fuel'); if (!c.mine) crime(p.x, p.y, 0.4); UI.toast('ガソリンを手に入れた。瓶と布があれば火炎瓶を作れる', 3500); })];
  },

  /* ---------- 絵 ---------- */
  alien(g, x, y, a, s, bob = 0) {
    g.save(); g.translate(x, y); g.fillStyle = 'rgba(8,12,18,0.35)'; g.beginPath(); g.ellipse(2, 3, 7 * s, 6 * s, 0, 0, TAU); g.fill(); g.rotate(a); g.scale(s, s); g.strokeStyle = '#6fcf8e'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 5); g.lineTo(8, 6 + bob); g.moveTo(0, -5); g.lineTo(8, -6 - bob); g.stroke();
    g.fillStyle = '#5fb87e'; g.beginPath(); g.ellipse(-1, 0, 4, 6, 0, 0, TAU); g.fill(); g.fillStyle = '#9af0b4'; g.beginPath(); g.ellipse(-0.6, 0, 6.6, 6, 0, 0, TAU); g.fill(); g.fillStyle = '#0c1420'; g.beginPath(); g.ellipse(3.2, 2.9, 2.6, 1.6, 0.6, 0, TAU); g.ellipse(3.2, -2.9, 2.6, 1.6, -0.6, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.fillRect(3.6, 2, 0.9, 0.9); g.fillRect(3.6, -3.4, 0.9, 0.9); g.restore();
  },
  ground(g) {
    const r = G.room, c = r && r.R.circle; if (!c) return; const on = G.odd.magic || G.odd.book, k = 0.6 + 0.3 * Math.sin(G.t * 2.4); g.save(); g.translate(c.x, c.y); g.globalAlpha = on ? k : 0.4; g.strokeStyle = g.fillStyle = '#c98bff'; g.lineWidth = 2; for (const R of [46, 40, 20]) { g.beginPath(); g.arc(0, 0, R, 0, TAU); g.stroke(); }
    g.rotate(G.t * (on ? 0.25 : 0.03)); for (const o of [0, Math.PI]) { g.beginPath(); for (let i = 0; i < 3; i++) { const a = o + i * TAU / 3; i ? g.lineTo(Math.cos(a) * 40, Math.sin(a) * 40) : g.moveTo(Math.cos(a) * 40, Math.sin(a) * 40); } g.closePath(); g.stroke(); } for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * TAU / 12); g.fillRect(41.5, -1.6, 3, 3.2); g.restore(); } g.restore();
  },
  lights(gl) {
    const r = G.room, u = G.ufo; if (r && r.R.circle) gl(r.R.circle.x, r.R.circle.y, 120, '#b070ff', 0.8); if (u) gl(u.x, u.y, 260, '#8dffc8', clamp(1.6 - u.z * 0.25, 0, 1)); for (const b of G.bullets) if (b.ray) gl(b.x, b.y, 60, '#6dff9a', 0.9); else if (b.t === 'fball') gl(b.x, b.y, 120, '#ff8a2a', 1); for (const b of G.bolts) for (const q of b.pts) gl(q[0], q[1], 110, '#9ac8ff', 0.9);
    const p = G.player; if (p && WEAPONS[p.weapon].magic && !p.car) gl(p.x, p.y, 90, WEAPONS[p.weapon].c, 0.6);
  },
  ufo(g, x, y, z, a) {
    const s = 1.25 + z * 0.42; g.save(); g.translate(x, y); g.globalAlpha = clamp(2.2 - z * 0.28, 0, 1); g.scale(s, s); g.fillStyle = '#56606e'; g.beginPath(); g.arc(0, 0, 44, 0, TAU); g.fill(); const q = g.createRadialGradient(-12, -14, 4, 0, 0, 44); q.addColorStop(0, '#eef4f8'); q.addColorStop(0.6, '#9aa7b6'); q.addColorStop(1, '#5b6675'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 41, 0, TAU); g.fill(); g.strokeStyle = 'rgba(30,38,50,0.4)'; g.lineWidth = 1.4; g.beginPath(); g.arc(0, 0, 29, 0, TAU); g.stroke();
    for (let i = 0; i < 10; i++) { const k = a * 0.6 + i * TAU / 10; g.fillStyle = Math.floor(a * 3 + i) % 3 ? '#7dffc0' : '#ffe27a'; g.beginPath(); g.arc(Math.cos(k) * 35, Math.sin(k) * 35, 3, 0, TAU); g.fill(); } const d = g.createRadialGradient(-5, -6, 1, 0, 0, 19); d.addColorStop(0, '#e4fff2'); d.addColorStop(1, '#2f8f78'); g.fillStyle = d; g.beginPath(); g.arc(0, 0, 18, 0, TAU); g.fill(); g.restore();
  },
  draw(g) {
    const p = G.player, r = G.room, u = G.ufo, M = G.movie;
    if (r && r.spots) for (const s of r.spots) { if (s.id === 'baby' && !s.open) { const d = distTo(p, s); if (d < 150) { g.globalAlpha = clamp((150 - d) / 80, 0, 1); g.font = `900 14px ${FONT}`; g.textAlign = 'center'; g.fillStyle = '#9af0b4'; g.strokeStyle = '#0d1016'; g.lineWidth = 3; const k = G.t * 1.2 % 1; for (const o of [0, 0.5]) { const y = s.y - 14 - ((k + o) % 1) * 16; g.strokeText('♪', s.x + o * 14 - 4, y); g.fillText('♪', s.x + o * 14 - 4, y); } g.globalAlpha = 1; } } if (s.open) { g.fillStyle = 'rgba(8,9,12,0.65)'; g.fillRect(s.x - 15, s.y - 6, 30, 12); } }
    for (const q of G.peds) if (q.ice > 0 && !q.dead) { g.fillStyle = 'rgba(170,225,255,0.55)'; g.strokeStyle = 'rgba(240,252,255,0.9)'; g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + q.seed; g.lineTo(q.x + Math.cos(a) * 13, q.y + Math.sin(a) * 13); } g.closePath(); g.fill(); g.stroke(); }
    if (p && !p.car && G.odd.baby) this.alien(g, p.x + Math.cos(p.a) * 9, p.y + Math.sin(p.a) * 9, p.a + 1.2, 0.62, Math.sin(G.t * 6));
    if (u) {
      const ux = u.x, uy = M ? u.y + 85 - u.z * 6 : u.y - 54 - u.z * 6; if (u.beam > 0.02) { g.globalCompositeOperation = 'lighter'; const q = g.createRadialGradient(u.x, u.y, 4, u.x, u.y, 78); q.addColorStop(0, `rgba(150,255,205,${0.75 * u.beam})`); q.addColorStop(1, 'rgba(90,255,190,0)'); g.fillStyle = q; g.beginPath(); g.arc(u.x, u.y, 78, 0, TAU); g.fill(); g.globalCompositeOperation = 'source-over'; }
      if (M) { const out = clamp((M.t - 4.4) * 0.9, 0, 1) * (1 - clamp((M.t - 12) * 1.2, 0, 1)); if (out > 0.02) { g.globalAlpha = out; const w = Math.sin(M.t * 5); this.alien(g, p.x - 24, lerp(uy, p.y + 34, out), -Math.PI / 2 + 0.4, 1.5, w); this.alien(g, p.x + 24, lerp(uy, p.y + 36, out), -Math.PI / 2 - 0.4, 1.5, -w); g.globalAlpha = 1; } if (M.up) { const k = clamp((M.t - M.up) / 2.6, 0, 1); if (k < 1) { g.globalAlpha = 1 - k * k; this.alien(g, p.x, lerp(p.y + 10, uy, k), M.t * 2, 0.62 + k * 0.3, 1); g.globalAlpha = 1; } } }
      this.ufo(g, ux, uy, u.z, u.a);
    }
    for (const a of G.abd) { const k = a.t / 1.1, t = u || a, x = lerp(a.x, t.x, k), y = lerp(a.y, t.y - 40, k); g.save(); g.globalAlpha = 1 - k * k; g.translate(x, y); g.rotate(k * 5); g.scale(1 - k * 0.7, 1 - k * 0.7); g.translate(-a.k.x, -a.k.y); if (a.car) drawCar(g, a.k); else drawPerson(g, a.k); g.restore(); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    for (const b of G.bolts) for (const [w, c] of [[6, 'rgba(110,160,255,0.5)'], [2, '#f2f8ff']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); b.pts.forEach(([x, y], i) => { if (!i) { g.moveTo(x, y); return; } const [px, py] = b.pts[i - 1], n = 6; for (let k = 1; k <= n; k++) g.lineTo(lerp(px, x, k / n) + (k < n ? rand(-8, 8) : 0), lerp(py, y, k / n) + (k < n ? rand(-8, 8) : 0)); }); g.stroke(); }
    g.strokeStyle = '#7dffa8'; g.lineWidth = 3; g.beginPath(); for (const b of G.bullets) if (b.ray) { g.moveTo(b.x, b.y); g.lineTo(b.x - b.vx * 0.018, b.y - b.vy * 0.018); } g.stroke(); for (const b of G.bullets) if (b.t === 'fball') { g.drawImage(glow('#ff9a30'), b.x - 20, b.y - 20, 40, 40); g.drawImage(glow('#fff0b0'), b.x - 9, b.y - 9, 18, 18); }
    g.globalCompositeOperation = 'source-over';
  },
  /* ムービーの黒い帯。画面座標で描く */
  bars(g) { const M = G.movie; if (!M) return; const h = VH * 0.1 * smooth(0, 0.8, M.t); g.fillStyle = '#05060a'; g.fillRect(0, 0, VW, h); g.fillRect(0, VH - h, VW, h); },
};
