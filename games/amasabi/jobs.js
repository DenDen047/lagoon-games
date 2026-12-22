'use strict';
/* 職業と、主人公以外の犯罪者・その逮捕 */
const walkSpot = (a, b) => { const L = World.walk.filter((w) => { const d = distTo(w, G.cam); return d > a && d < b; }); return L.length ? pick(L) : null; };
const Crims = {
  t: 25,
  guilty(k, kill) { if (!k || k === G.player || k.ally || k.dead || isLaw(k)) return; if (!k.wanted) k.wt = 0; k.wanted = true; if (kill) k.killer = true; },
  /* 人をはねた運転手は、車を降りてその場で捕まる */
  hitRun(c) { if (c.cops || c.vip || !c.driver) return; const k = ejectDriver(c, false); if (k) { k.st = 'post'; k.crook = { ph: 'flee' }; k.up = true; this.guilty(k, true); } },
  spawn(duty) {
    const n = walkSpot(duty ? 420 : 300, duty ? 1000 : 750); if (!n) return null;
    const f = freeSpot(n.x, n.y, 9), kill = chance(0.45), k = spawnPed('civ', f.x, f.y, { crook: { ph: 'stalk', plan: kill ? 'kill' : 'rob', t: 0 }, hp: 85, maxHp: 85, weapon: kill ? pick(['cleaver', 'pistol']) : 'fist', keep: !!duty, duty }); delete k.look.umb; k.look.top = '#2b2d33'; k.look.hair = '#1a1a1c';
    let v = null, m = 330; for (const q of G.peds) if (q !== k && q.kind === 'civ' && !q.dead && !q.ally && !q.crook && !q.post && distTo(q, k) < m) { m = distTo(q, k); v = q; }
    if (!v) { const g = freeSpot(f.x + 80, f.y + 20, 9); v = spawnPed('civ', g.x, g.y); } k.crook.prey = v; return k;
  },
  dispatch(w) {
    if (G.cars.some((c) => c.chase === w && !c.dead) || w.dsT > G.t) return; w.dsT = G.t + 12; const q = nearLane(w, 560, 900); if (!q) return;
    spawnCar('police', q.x, q.y, q.a, { ai: 'npc', driver: true, cops: 2, chase: w, siren: true, from: q.from, to: q.to });
  },
  update(dt) {
    if (G.mode !== 'play' || G.room || G.jail) return; const L = G.peds.filter((k) => (k.wanted || k.crook) && !k.dead && !k.gone);
    if (!L.length && !isWater(G.cam.x, G.cam.y)) { this.t -= dt; if (this.t <= 0) { this.t = rand(35, 60); if (G.job !== 'cop') this.spawn(false); } }
    for (const w of L) {
      if (!w.wanted) continue; w.wt = (w.wt || 0) + dt; const has = G.peds.some((c) => c.quarry === w && !c.dead);
      if (!has && !w.cuffed) { let b = null, m = 520; for (const c of G.peds) if (c.kind === 'cop' && !c.dead && !c.post && !c.quarry && distTo(c, w) < m && (canSee(c, w, 430) || w.wt > 6)) { m = distTo(c, w); b = c; } if (b) { b.quarry = w; continue; } }
      if (!has && w.wt > (w.duty && !w.cuffed ? 45 : 4)) this.dispatch(w);
    }
  },
  car(c, dt) {
    const w = c.chase; if (!w || w.dead || w.gone || !G.peds.includes(w)) { c.chase = null; c.ai = 'cop'; if (G.heat === 0) copAI(c, dt); return; }
    const d = distTo(c, w); c.siren = true;
    if (d < 190) { driveTo(c, w.x, w.y, 0, dt); if (carSpeed(c) < 45) { for (let i = 0; i < 2; i++) { const q = toWorld(c, 4 - i * 10, (i % 2 ? 1 : -1) * (c.T.w / 2 + 12)), f = freeSpot(q.x, q.y, 8); spawnPed('cop', f.x, f.y, { quarry: w }); } c.cops = 0; c.driver = false; c.ai = 'none'; c.siren = false; c.lampOnly = true; } return; }
    roadTo(c, w, 270, dt);
  },
  cuff(w, by) { w.cuffed = true; w.holder = by; w.cufT = 0; w.angry = false; w.up = false; w.st = 'post'; w.weapon = 'fist'; w.keep = true; Snd.play('click', w.x, w.y); if (w.tip && by !== G.player) { G.money += 60; UI.toast('通報した人物が捕まった。謝礼 ¥60', 3500); } },
  /* 捕まった人は、連れていく警官のあとを歩く */
  held(p, dt) { const h = p.holder; p.cufT += dt; if (h && h !== G.player && !h.dead && distTo(p, h) > 17) steerTo(p, h.x, h.y, 88, dt); else movePed(p, 0, 0, 0, dt); if (p.cufT > 70) this.gone(p); },
  gone(w) { w.gone = true; if (w.foe) w.dead = true; },
  cop(p, dt) {
    const w = p.quarry; if (!w || w.gone || w.dead || !G.peds.includes(w)) { p.quarry = null; p.wn = undefined; return false; }
    const d = distTo(p, w);
    if (w.cuffed) {
      if (w.holder !== p) { if (w.holder && w.holder !== G.player && !w.holder.dead && !w.holder.gone) { p.a += angDiff(p.a, Math.atan2(w.y - p.y, w.x - p.x)) * dt * 5; if (d > 40) steerTo(p, w.x, w.y, 80, dt); else movePed(p, 0, 0, 0, dt); return true; } if (d < 26) w.holder = p; else steerTo(p, w.x, w.y, 110, dt); return true; }
      let c = null, m = 800; for (const k of G.cars) if (k.type === 'police' && !k.driver && !k.dead && !k.mine && distTo(k, p) < m) { m = distTo(k, p); c = k; }
      if (!c) { this.dispatch(w); movePed(p, 0, 0, 0, dt); return true; }
      if (m < 42 || w.cufT > 30) { this.gone(w); G.peds.forEach((k) => { if (k.quarry === w) k.gone = true; }); p.gone = true; c.driver = true; c.lampOnly = false; c.cops = 2; c.chase = null; c.ai = 'cop'; Snd.play('thud', c.x, c.y); } else steerTo(p, c.x, c.y, 70, dt);
      return true;
    }
    if (d < 24) { this.cuff(w, p); if (distTo(w, G.player) < 420) UI.toast(w.killer ? '警官「殺人の現行犯で逮捕する」' : '警官「現行犯で逮捕する」'); return true; }
    if (w.killer && !w.up && w.weapon !== 'fist' && w.weapon !== 'cleaver' && d < 230 && los(p.x, p.y, w.x, w.y)) { const a = Math.atan2(w.y - p.y, w.x - p.x); p.a = a; p.aimT = 0.5; if (p.cd <= 0) fire(p, a); steerTo(p, w.x, w.y, 60, dt); p.a = a; return true; }
    steerTo(p, w.x, w.y, 142, dt); return true;
  },
  crook(p, dt) {
    const K = p.crook; K.t = (K.t || 0) + dt; if (p.hp < p.maxHp * 0.45) p.up = true;
    if (p.up) { movePed(p, 0, 0, 0, dt); return; }
    if (K.ph === 'stalk') {
      const v = K.prey; if (!v || v.dead || v.gone || K.t > 22) { K.ph = 'flee'; if (!p.wanted && !p.duty) { p.crook = null; p.st = 'walk'; p.wn = undefined; } return; }
      const d = distTo(p, v); if (d > 20) { steerTo(p, v.x, v.y, d < 130 ? 118 : 74, dt); return; }
      p.a = Math.atan2(v.y - p.y, v.x - p.x); movePed(p, 0, 0, 0, dt); if (p.cd > 0) return; p.cd = 0.5; p.swing = 0.2;
      hurtPed(v, K.plan === 'kill' ? 34 : 12, { type: p.weapon === 'cleaver' ? 'cut' : 'fist', ang: p.a, by: p }); this.guilty(p, v.hp <= 0); K.n = (K.n || 0) + 1; if (!v.dead && v.st !== 'crawl') { v.st = 'flee'; v.stT = 9; v.fx = p.x; v.fy = p.y; } scare(p.x, p.y, 240, true);
      if (v.dead || K.plan === 'rob' || K.n > 5) { K.ph = 'flee'; K.t = 0; } return;
    }
    let c = null, m = 420; for (const q of G.peds) if (!q.dead && ((isLaw(q) && q.kind !== 'army') || (q === G.player && G.job === 'cop' && !q.car)) && distTo(p, q) < m) { m = distTo(p, q); c = q; }
    if (c && p.weapon === 'pistol' && m < 210 && p.cd <= 0 && los(p.x, p.y, c.x, c.y)) { const a = Math.atan2(c.y - p.y, c.x - p.x); p.a = a; p.aimT = 0.4; fire(p, a); return; }
    if (c) { const a = Math.atan2(p.y - c.y, p.x - c.x) + Math.sin(p.seed + G.t) * 0.5; steerTo(p, p.x + Math.cos(a) * 80, p.y + Math.sin(a) * 80, 106, dt); } else walkAlong(p, dt, 92);
  },
};

const JOBS = {
  none: { n: '無職', d: '何にも縛られない' },
  cop: { n: '警官', d: '無線で呼ばれた現場へ行き、犯人に手錠をかける。1 人 ¥300。人を襲うと免職', car: 'police', col: '#e9e9e6', look: { top: '#27437c', c2: '#1b2f5c', hood: '#1b2f5c', badge: 1 } },
  taxi: { n: 'タクシー運転手', d: '手を挙げた客を乗せて送る。早く着くとチップがつく', car: 'taxi', col: '#1d6b52', look: { top: '#2f5f46', c2: '#234836', hood: '#1f3d2f' } },
  medic: { n: '救急隊員', d: '倒れた人のもとへ急いで手当てをする。1 人 ¥220', car: 'van', col: '#f2f2ee', look: { top: '#e8ecee', c2: '#c23a3a', hood: '#dfe4e6' } },
  fisher: { n: '漁師', d: '魚が早くかかり、五割増しで売れる', look: { top: '#3f6f8a', c2: '#2c5068', hood: '#e0a63a' } },
  farmer: { n: '農家', d: '収穫の手伝いの報酬が上がる', look: { top: '#7a8a4a', c2: '#5f6d38', hood: '#d8c07a' } },
};
const Jobs = {
  s: null, t: 5,
  dress() { const L = G.player.look, u = (JOBS[G.job] || JOBS.none).look; Look.apply(G.player); if (u) Object.assign(L, { scarf: null, badge: 0 }, u); },
  set(k, quiet) { this.clear(); G.job = k; this.t = 4; this.dress(); if (quiet) return; const J = JOBS[k], p = G.player; if (k === 'cop') { p.owned.pistol = true; p.ammo.pistol = Math.max(p.ammo.pistol || 0, 36); } if (J.car) this.ride(); saveGame(); UI.banner(J.n, k === 'none' ? '仕事を辞めた' : '今日から働く'); },
  ride() { const J = JOBS[G.job], p = G.player, q = nearLane(p, 0, 520); if (!J.car || !q) return; G.cars = G.cars.filter((c) => c === p.car || (!c.jobCar && (c.keep || hyp(c.x - q.x, c.y - q.y) > 70))); spawnCar(J.car, q.x, q.y, q.a, { keep: true, mine: true, jobCar: true, col: J.col }); UI.toast(`${CARS[J.car].name}を道に用意した`, 4000); },
  menu() {
    if (G.heat > 0 || G.jail || G.room) { UI.close && G.mode === 'menu' && UI.close(); UI.toast('いまは職を変えられない'); return; }
    UI.open('職業を選ぶ', (b) => { UI.p(b, `いまの職業は${JOBS[G.job].n}。いつでも変えられる。`); for (const k of Object.keys(JOBS)) UI.item(b, JOBS[k].n, k === G.job ? '現職' : null, JOBS[k].d, () => { UI.close(); this.set(k); }, k === G.job); if (JOBS[G.job].car) UI.item(b, '仕事の車をもう一度用意する', null, '', () => { UI.close(); this.ride(); }); UI.item(b, '戻る', null, '', () => UI.close()); });
  },
  /* 警察署の窓口 */
  police(q) {
    if (G.player.car) { UI.toast('車から降りて入る'); return; }
    UI.open(q.name, (b) => {
      UI.p(b, G.job === 'cop' ? '署長「無線が入ったら、黄色い矢印の先へ急げ。犯人に近づけば手錠をかけられる。」' : '署長「人手が足りない。前科は問わん。今日から働けるか？」');
      if (G.job === 'cop') { UI.item(b, '仕事のパトカーを用意してもらう', null, '', () => { UI.close(); this.ride(); }); UI.item(b, '警官を辞める', null, '', () => { UI.close(); this.set('none'); }); } else UI.item(b, '警官になる', null, G.heat > 0 ? '追われたままではなれない' : '制服・拳銃・パトカーが支給される。犯人 1 人の逮捕で ¥300 から', () => { UI.close(); this.set('cop'); }, G.heat > 0);
      UI.item(b, '自首する', null, '刑期は半分になる', () => { UI.close(); G.surrender = true; startEscort(); }); UI.item(b, '出る', null, '', () => UI.close());
    });
  },
  clear() { const s = this.s; if (!s) return; if (s.k) s.k.keep = false; this.s = null; this.t = rand(6, 10); },
  fired() { if (G.job !== 'cop') return; this.set('none', true); UI.banner('懲戒免職', '警官の身分を失った', true); },
  target() { const s = this.s; if (!s || G.mission || G.room) return null; return s.at ? { ...s.at, col: '#f2c21a' } : s.k ? { x: s.k.x, y: s.k.y, col: '#f2c21a' } : null; },
  text() {
    if (G.mission || G.job === 'none') return null; const n = JOBS[G.job].n, s = this.s;
    if (G.job === 'cop') return { a: n, b: s ? (s.k.up ? '降参した。近づいて手錠をかける' : '犯人に追いついて手錠をかける') : '無線を待っている' };
    if (G.job === 'taxi') return { a: n, b: !(G.player.car && G.player.car.type === 'taxi') ? 'タクシーに乗ると客が見つかる' : !s ? '客を探している' : s.at ? `目的地へ送る　残り ${Math.max(0, Math.ceil(s.left))} 秒` : '客のそばに停める', hot: s && s.at && s.left < 10 };
    if (G.job === 'medic') return { a: n, b: s ? `けが人のもとへ急ぐ　残り ${Math.max(0, Math.ceil(s.left))} 秒` : '通報を待っている', hot: s && s.left < 15 };
    return null;
  },
  update(dt) {
    if (G.mode !== 'play') return; if (G.job === 'cop' && G.heat >= 2) { this.fired(); return; } if (G.mission || G.room || G.jail || G.heat > 0) return; const p = G.player, s = this.s, taxi = G.job === 'taxi' && p.car && p.car.type === 'taxi';
    if (!s) {
      if (!['cop', 'medic'].includes(G.job) && !taxi) return; this.t -= dt; if (this.t > 0) return; this.t = 2;
      if (G.job === 'cop') { const k = Crims.spawn(true); if (k) { this.s = { k }; UI.toast(`無線「${k.crook.plan === 'kill' ? '刃物か銃を持った男' : 'ひったくり'}の通報。急行せよ」`, 4500); Snd.play('alert'); } return; }
      const n = walkSpot(320, 950); if (!n) return; const f = freeSpot(n.x, n.y, 9), k = spawnPed('civ', f.x, f.y, { post: f, st: 'post', keep: true }); delete k.look.umb;
      if (G.job === 'medic') { k.patient = true; k.st = 'crawl'; k.hp = 15; this.s = { k, left: 80 }; UI.toast('無線「けが人が一名。至急向かってくれ」', 4000); } else { k.hail = true; this.s = { k }; }
      return;
    }
    if (s.k && !s.at && (s.k.dead || s.k.gone || !G.peds.includes(s.k))) { this.clear(); return; }
    if (G.job === 'cop') { if (s.k.cuffed) this.clear(); return; }
    if (G.job === 'medic') { s.left -= dt; if (s.left <= 0) { s.k.patient = false; hurtPed(s.k, 99, { type: 'fire', by: null }); UI.toast('間に合わなかった'); this.clear(); } return; }
    if (!s.at) { if (taxi && distTo(p.car, s.k) < 95 && carSpeed(p.car) < 30) { s.k.gone = true; const o = p.car, b = pick(World.blocks.filter((q) => !['prison', 'base'].includes(q.kind) && q.x < W - 900 && hyp(q.x + q.w / 2 - o.x, q.y + q.h - o.y) > 900)); s.at = { x: b.x + b.w / 2, y: b.y + b.h + 27 }; const d = distTo(o, s.at); s.left = 18 + d / 85; s.pay = Math.round(d * 0.11 / 10) * 10; Snd.play('thud'); UI.toast(`客「${pick(['急いでくれ', 'ここまで頼む', '雨で参ったよ'])}」`); } return; }
    s.left -= dt; if (!p.car || p.car.type !== 'taxi') { s.off = (s.off || 0) + dt; if (s.off > 12) { UI.toast('客は怒って降りていった'); this.clear(); } return; } s.off = 0;
    if (distTo(p.car, s.at) < 75 && carSpeed(p.car) < 60) { const tip = s.left > 0 ? Math.round(s.pay * 0.4) : 0; G.money += s.pay + tip; Snd.play('cash'); UI.toast(`運賃 ${yen(s.pay)}${tip ? `　チップ ${yen(tip)}` : ''}`, 3500); this.clear(); this.t = 3; }
  },
  acts(p) {
    const L = []; if (p.car || G.room) return L;
    if (G.job === 'cop') for (const k of G.peds) if ((k.wanted || (k.crook && k.crook.ph === 'flee')) && !k.dead && !k.cuffed && distTo(k, p) < 32) { L.push(['E', '手錠をかける', () => { Crims.cuff(k, p); const n = k.killer ? 450 : 300; G.money += n; G.stats.busts = (G.stats.busts || 0) + 1; Snd.play('cash'); UI.toast(`逮捕した。報奨金 ${yen(n)}。連行は応援のパトカーに任せる`, 4000); }]); break; }
    if (G.job !== 'cop' && G.heat === 0) { const k = Phone.crook(); if (k && !k.tip && distTo(k, p) < 380 && los(p.x, p.y, k.x, k.y)) L.push(['P', '通報する', () => Phone.report(k)]); }
    if (G.job === 'medic' && this.s && distTo(this.s.k, p) < 32) { const k = this.s.k; L.push(['E', '手当てをする', () => doAct(2.4, '手当てをしている', () => { if (k.dead) return; k.patient = false; k.hp = k.maxHp; k.st = 'walk'; k.post = null; k.wn = undefined; G.money += 220; Snd.play('win'); UI.toast('助かった。報酬 ¥220'); this.clear(); })]); }
    return L;
  },
};
