'use strict';
/* 進行。主人公の操作・カメラ・ループ */
function newPlayer(at) {
  const f = freeSpot(at.x, at.y, 9);
  G.player = makePed('player', f.x, f.y, { ammo: {}, owned: { fist: true }, armor: 0, car: null, safe: 2, weapon: 'fist', bag: {} }); G.peds.push(G.player); Jobs.dress();
}
function clearWorld() { Occult.reset(); G.room = G.out = G.act = G.fish = null; G.hold = []; Jobs.s = null; World.staff.forEach((s) => { s.next = 0; }); G.peds = []; G.cars = []; G.bullets = []; G.gibs = []; G.parts = []; G.fires = []; G.pools = []; G.pickups = []; World.parking.forEach((s) => { s.on = false; }); World.posts.forEach((s) => { s.next = 0; });
  World.loot.forEach((l) => { if (!l.got) G.pickups.push({ ...l, src: l, life: 1e9 }); }); G.aimed = G.defy = G.baseT = 0; }
function startGame(cont) {
  const s = cont && loadGame(); Sky.start(s && s.sky); if (s && s.me) Object.assign(Look.me, s.me); G.way = null; clearWorld(); G.job = (s && JOBS[s.job] && s.job) || 'none'; G.car = (s && s.car) || null; Crew.load(s && s.crew); Decals.map.clear(); G.mission = null; setHeat(0); newPlayer(poiOf('home')); G.money = 300; G.story = 0; G.stats = { kills: 0, cars: 0, dist: 0, deaths: 0, arrests: 0, jobs: 0 };
  if (s) { G.money = s.money; G.story = s.story; Object.assign(G.stats, s.stats); Object.assign(G.player, { ammo: s.ammo, owned: s.owned, armor: s.armor || 0, bag: s.bag || {} }); }
  G.record = (s && s.record) || 0; G.since = (s && s.since) || 0; G.jail = null; G.esc = null; G.movie = null; G.odd = { ...ODD0, ...((s && s.odd) || {}), baby: false }; G.mp = 100; G.sta = G.focus = 100;
  const p = G.player; G.cam.x = p.x; G.cam.y = p.y; populate(0, true); spawnCar(G.car ? G.car.type : 'kei', p.x + 60, p.y + 36, 0, { col: G.car ? G.car.col : '#9fc3c9', mine: true });
  $('title').classList.add('hidden'); $('hud').classList.remove('hidden'); UI.resume();
  if (!s) UI.talk([[S_, '三年ぶりの雨錆。相変わらず、空まで錆びてる。'], [S_, '弟はこの街で撃たれた。誰がやったのか、梶なら知ってるはずだ。まずは茶屋へ行こう。']], () => { UI.toast('黄色い矢印の先へ進む', 6000); setTimeout(() => UI.toast('地図の青い「警」が警察署。そこで警官になれる', 7000), 5000); });
}
function playerDown(kind) {
  if (G.mode === 'dead') return; G.mode = 'dead'; G.deadT = 3.4; G.arrest = 0; document.body.classList.remove('play'); G.stats.deaths++; G.jail = null; Snd.play('fail');
  const e = $('down'); e.className = ''; e.children[0].textContent = '絶命'; e.children[1].textContent = '診療所で目を覚ます。治療代を引かれる';
}
function revive() {
  const old = G.player, at = poiOf('clinic'); if (old.car) { const c = old.car; old.car = null; c.driver = false; c.ai = 'none'; }
  if (G.mission) Missions.fail('命を落とした'); G.money = Math.floor(G.money * 0.9); clearWorld(); setHeat(0); newPlayer(at);
  Object.assign(G.player, { ammo: old.ammo, owned: old.owned, bag: old.bag, safe: 3 }); G.cam.x = G.player.x; G.cam.y = G.player.y; G.hurt = 0; populate(0, true); $('down').classList.add('hidden'); UI.resume(); saveGame();
}
/* ---------- 逮捕 → パトカー → 刑務所 → 出所 ---------- */
function startEscort() {
  const p = G.player; if (G.mode !== 'play') return; Shop.restore(); G.act = G.fish = null; if (G.mission) Missions.fail('警察に捕まった'); Jobs.fired(); Jobs.clear();
  if (p.car) { const c = p.car; if (!exitCar()) { p.car = null; c.driver = false; c.ai = 'none'; } } p.train = null;
  G.mode = 'escort'; setHeat(0); G.arrest = G.aimed = G.defy = 0; G.stats.arrests++; p.safe = 1e9; p.weapon = 'fist'; p.ammo = {}; G.money = Math.floor(G.money * 0.9); Snd.play('fail'); document.body.classList.remove('play'); UI.banner('逮捕', '弾と所持金の一割を没収された', true);
  const E = G.esc = { st: 0, t: 0 }, q = nearLane(p, 0, 420); if (!q) { E.st = 2; E.t = 9; return; }
  G.cars = G.cars.filter((c) => c.keep || hyp(c.x - q.x, c.y - q.y) > 70); E.c = spawnCar('police', q.x, q.y, q.a, { from: q.from, to: q.to, keep: true, lampOnly: true }); laneStart(E.c);
  E.cop = G.peds.find((k) => k.kind === 'cop' && !k.dead && distTo(k, p) < 160) || spawnPed('cop', p.x - 16, p.y); E.cop.keep = true;
}
function escort(dt) {
  const E = G.esc, p = G.player, c = E.c; E.t += dt; const skip = Input.pressed('Space') || Input.pressed('Enter') || Input.tapSkip; Input.tapSkip = false; if (skip && E.st < 2 && E.t > 0.6) { E.st = 2; E.t = 9; }
  if (E.st === 0) {
    steerTo(p, c.x, c.y, 78, dt); steerTo(E.cop, p.x - Math.cos(p.a) * 17, p.y - Math.sin(p.a) * 17, 95, dt);
    if (distTo(p, c) < 40 || E.t > 6) { E.st = 1; E.t = 0; E.cop.gone = true; p.car = c; c.driver = true; c.siren = true; c.ai = 'escort'; Snd.play('thud'); UI.toast('警官「乗れ。刑務所まで送ってやる」', 4000); }
  } else if (E.st === 1) { p.x = c.x; p.y = c.y; if (E.t > 9) { E.st = 2; E.t = 8.2; } }
  else if (!E.last && E.t > 9) {         // 刑務所の前へ場面を移す
    E.last = true; const g = { x: World.prison.x + World.prison.w / 2, y: YS[2] - 27 }; clearWorld(); G.peds = [p]; const n = nearestNode(World.prison.x - 60, YS[2]);
    E.c = spawnCar('police', g.x + 560, g.y, Math.PI, { ai: 'none', driver: true, siren: true, keep: true }); p.car = E.c; p.x = E.c.x; p.y = E.c.y; G.cam.x = p.x; G.cam.y = p.y; populate(0, true); if (skip) E.t = 12.9;
  } else if (E.last) { const k = E.c; p.x = k.x; p.y = k.y; const d = k.x - World.prison.x - World.prison.w / 2; driveTo(k, k.x - 100, YS[2] - 27, d < 60 ? 0 : 200, dt); if (E.t > 13) enterJail(); }
  const f = E.st === 2 ? (E.last ? clamp(1 - (E.t - 9) * 1.2, 0, 1) : clamp((E.t - 8.2) * 1.6, 0, 1)) : 0; $('fade').style.opacity = Math.max(f, E.last ? clamp((E.t - 12) * 1.2, 0, 1) : 0);
}
function enterJail() {
  const p = G.player, y = World.yard, c = p.car; p.car = null; if (c) c.gone = true; G.esc = null; $('fade').style.opacity = 0; G.jail = { t: G.surrender ? 60 : 120 }; G.surrender = false; p.x = y.x; p.y = y.y; p.safe = 2; p.blood = 0; p.hp = p.maxHp; G.cam.x = p.x; G.cam.y = p.y;
  for (let i = 0; i < 7; i++) { const f = freeSpot(y.x + Math.cos(i * 0.9) * (90 + i * 22), y.y + Math.sin(i * 0.9) * 70, 9), k = spawnPed('civ', f.x, f.y, { post: f, st: 'post', keep: true, inmate: true }); delete k.look.umb; k.look.top = '#8a9a78'; k.look.pants = '#8a9a78'; }
  for (const s of [-1, 1]) { const f = freeSpot(y.x + s * 250, y.y, 9); spawnPed('cop', f.x, f.y, { post: f, st: 'post', keep: true }); }
  UI.resume(); UI.banner('刑務所', `刑期が終わるまで ${G.jail.t} 秒。窓口で保釈金も払える`);
}
function leaveJail(why) {
  const p = G.player, q = World.prison; G.jail = null; G.record++; G.since = 0; G.peds.forEach((k) => { if (k.post && !World.posts.includes(k.post)) k.keep = false; });
  const f = freeSpot(q.x + q.w / 2, YS[2] - RW - 14, 9); p.x = f.x; p.y = f.y; G.cam.x = p.x; G.cam.y = p.y; p.safe = 3; p.hp = p.maxHp; spawnCar('kei', f.x + 90, YS[2] - 27, Math.PI, { col: '#c5cf9a' }); Snd.play('win'); saveGame(); UI.banner(why, '次に何人も殺せば、警察は撃ってくる'); setTimeout(() => UI.toast('北へ行けば駅がある。目の前の車に乗ってもいい', 5000), 2500);
}
function switchWeapon(d) { const p = G.player, L = WORDER.filter((k) => p.owned[k] && (!WEAPONS[k].pack || p.ammo[k] > 0)); if (!L.length) return; p.weapon = L[(L.indexOf(p.weapon) + d + L.length) % L.length] || L[0]; Snd.play('click'); }

function controlPlayer(dt) {
  const p = G.player, ax = Input.axis(), k = Input.keys, real = dt / G.ts; p.safe = Math.max(0, p.safe - dt); p.cd -= dt; p.swing = Math.max(0, p.swing - dt); p.hitT = p.hitT || 0;
  const o = p.car || p, sc = toScreen(o.x, o.y); let aim = Math.atan2(Input.my - sc.y, Input.mx - sc.x); G.aimDist = hyp(Input.mx - sc.x, Input.my - sc.y) / G.cam.z; let trig = Input.down, aiming = Input.aimBtn;
  if (Input.touch) { const gun = WEAPONS[p.weapon].n || (p.car && p.car.type === 'tank'); aiming = Input.aim.on; trig = Input.aim.on && Input.aim.m > (gun ? 0.88 : 0.45); if (Input.aim.on) { aim = Math.atan2(Input.aim.y, Input.aim.x); G.aimDist = 170; } else aim = hyp(ax.x, ax.y) > 0.1 ? Math.atan2(ax.y, ax.x) : p.a; }
  // 狙っている間は集中力を使って時間を遅くする
  const canAim = !!WEAPONS[p.weapon].n && !p.train && !(p.car && !['pistol', 'smg'].includes(p.weapon)) || (p.car && p.car.type === 'tank'); G.aimA = aim; G.aiming = aiming && canAim;
  if (G.focus <= 0) G.tiredF = true; if (G.focus > 22 || !aiming) G.tiredF = false; G.slow = G.aiming && !G.tiredF; G.focus = clamp(G.focus + (G.slow ? -15 : 11) * real, 0, 100);
  if (p.train) { const t = p.train; G.sta = Math.min(100, G.sta + 14 * dt); G.promptT = t.stop > 0 ? [['E', `${STATIONS[t.at].name}駅で降りる`]] : null; if (t.stop > 0 && Input.pressed('KeyE')) Trains.leave(); return; }
  // 時間のかかる作業。動くとやめる
  if (G.act) { const A = G.act; if (hyp(ax.x, ax.y) > 0.3 && A.t > 0.2) { G.act = null; UI.toast('やめた', 900); } else { A.t += dt; movePed(p, 0, 0, 0, dt); G.promptT = [['…', A.label]]; if (A.t >= A.max) { G.act = null; A.fn(); } return; } }
  if (G.fish) { Shop.fishing(p, ax, dt); if (G.fish) return; }
  if (Input.pressed('KeyP') && !G.jail && !G.room) { const k = Phone.crook(); if (!(k && !k.tip && G.promptT && G.promptT.some((x) => x[0] === 'P'))) { Phone.menu(); return; } }
  if (Input.pressed('KeyI') && !G.jail) { Shop.bagMenu(); return; }
  if (Input.pressed('KeyQ')) switchWeapon(1); if (Input.wheel) { switchWeapon(Input.wheel > 0 ? 1 : -1); Input.wheel = 0; }
  WORDER.forEach((w, i) => { if (Input.pressed('Digit' + (i + 1)) && p.owned[w]) { p.weapon = w; Snd.play('click'); } });
  // 近くの店と車
  let poi = null, m = p.car ? 78 : 34; for (const q of World.pois) { const d = distTo(o, q); if (d < m && (!p.car || (['garage', 'scrap'].includes(q.id) && carSpeed(p.car) < 90))) { m = d; poi = q; } }
  let car = null; if (!p.car) { let n = 46; for (const c of G.cars) { if (c.dead || c.sunk) continue; const R_ = c.T.boat ? 46 : 22; const l = toLocal(c, p.x, p.y), d = hyp(Math.max(0, Math.abs(l.x) - c.T.l / 2), Math.max(0, Math.abs(l.y) - c.T.w / 2)); if (d < R_ && d < n && carSpeed(c) < 170) { n = d; car = c; } } }
  const tr = !p.car && Trains.near(p); let ped = null; if (!p.car && !poi && !tr) { let n = 32; for (const q of G.peds) if (q !== p && distTo(p, q) < n && canTalk(q)) { n = distTo(p, q); ped = q; } }
  const A = [...Jobs.acts(p), ...Shop.acts(p)], hasE = A.some((a) => a[0] === 'E'), L = A.map((a) => [a[0], a[1]]); if (hasE) { /* 目の前の用事を先に */ } else if (poi) L.push(['E', poi.name]); else if (tr) L.push(['E', '電車に乗る ¥40']); else if (ped) L.push(['E', '話す']); if (car) L.push(['F', car.driver ? `${car.T.name}を奪う` : car.locked && !car.mine ? (p.bag.pick > 0 ? `${car.T.name}の鍵を開けて盗む` : `${car.T.name}の窓を割って盗む`) : `${car.T.name}に乗る`]); G.promptT = L.length ? L : null;
  for (const a of A) if (Input.pressed('Key' + a[0])) { a[2](); return; }
  if (Input.pressed('KeyE')) { if (poi) { UI.usePoi(poi); return; } if (tr) { Trains.board(tr); return; } if (ped) { UI.chat(ped); return; } }
  if (Input.pressed('KeyF')) { if (p.car) { if (carSpeed(p.car) < 150) { exitCar(); return; } UI.toast('速すぎて降りられない'); } else if (car) { if (car.locked && !car.mine && !car.driver) Shop.breakIn(car); else enterCar(car); return; } }
  if (p.car) {
    const c = p.car; p.x = c.x; p.y = c.y; p.a = c.a; G.stats.dist += carSpeed(c) * dt; c.hb = k.has('Space') || Input.brake;
    if (Input.touch) { const l = hyp(ax.x, ax.y); if (l > 0.2) { const d = angDiff(c.a, Math.atan2(ax.y, ax.x)); if (Math.abs(d) > 2.3 && carSpeed(c) < 90) { c.thr = -1; c.str = 0; } else { c.thr = l * (Math.abs(d) > 1.2 ? 0.5 : 1); c.str = clamp(d * 2, -1, 1); } } else { c.thr = 0; c.str = 0; } } else { c.thr = -ax.y; c.str += (ax.x - c.str) * Math.min(1, dt * 11); }
    if (c.hot > 0) { c.hot -= dt; c.thr = 0; G.promptT = [['…', '配線をつないでいる']]; }
    if (Input.pressed('KeyH')) { if (c.type === 'police' && G.job === 'cop') c.siren = !c.siren; else Snd.play('horn', c.x, c.y); } if (Input.pressed('KeyR')) UI.toast(Snd.nextStation());
    if (c.type === 'tank') { c.turret = aim; if (trig && p.cd <= 0) { p.cd = 1.5; shell(c, aim, p); G.shake = 9; crime(c.x, c.y, 1); } }
    else if (trig && ['pistol', 'smg'].includes(p.weapon)) fire(p, aim, { x: c.x + Math.cos(aim) * 12, y: c.y + Math.sin(aim) * 12 }); else if (trig && Input.fresh) UI.toast('車から撃てるのは拳銃と短機関銃だけ');
  } else {
    const mv = hyp(ax.x, ax.y) > 0.1; let run = mv && !G.aiming && (k.has('ShiftLeft') || k.has('ShiftRight') || (Input.touch && hyp(ax.x, ax.y) > 0.92)); if (G.sta <= 0) G.tired = true; if (G.sta > 28) G.tired = false; if (G.tired) run = false; G.sta = clamp(G.sta + (run ? -17 : mv ? 11 : 20) * dt, 0, 100);
    movePed(p, ax.x, ax.y, run ? 184 : G.aiming ? 82 : 118, dt); p.a = aim; G.stats.dist += p.sp * dt; if (trig) fire(p, aim);
    p.blood = Math.max(0, p.blood - dt * 0.009 * Math.min(1.5, Sky.rain));   // 血は雨で落ちる
  }
  // 銃を向けられている間、止まっていれば逮捕、動けば発砲
  if (G.aimed > 0 && G.heat === 2) { G.aimed -= dt; if ((p.car ? carSpeed(p.car) < 25 : p.sp < 15) && !trig) G.arrest += dt * 0.75; else { G.defy += dt; if (G.defy > 1.8) { G.defy = 0; addHeat(3 - G.heatPts); } } } else G.defy = Math.max(0, G.defy - dt * 0.3);
  Input.fresh = false;
  G.pickups = G.pickups.filter((q) => { q.life -= dt; if (q.t !== 'book' && distTo(p, q) < 22 && !p.car) { if (q.src) q.src.got = true; if (q.t === 'cash') { G.money += q.n; UI.toast('+' + yen(q.n), 1200); } else { p.owned[q.w] = true; p.ammo[q.w] = (p.ammo[q.w] || 0) + q.n; UI.toast(`${WEAPONS[q.w].name} +${q.n}`, 1400); } Snd.play('cash'); return false; } return q.life > 0; });
}
function step(dt) {
  G.t += dt; const p = G.player, live = G.mode === 'play';
  if (live) { const pa = G.arrest; controlPlayer(dt); if (G.mode !== 'play') return; updatePeds(dt); if (G.arrest === pa) G.arrest = Math.max(0, G.arrest - dt * 1.5); if (G.arrest > 1.6 && G.mode === 'play') startEscort();
    if (G.jail) { G.jail.t -= dt; if (G.jail.t <= 0) leaveJail('出所'); }
    const b = World.base, o = p.car || p; if (!p.train && o.x > b.x && o.x < b.x + b.w && o.y > b.y && o.y < b.y + b.h) { if (G.baseT <= 0) UI.toast('ここは軍の基地だ。兵士に見つかると撃たれる', 4000); G.baseT = Math.min(5, G.baseT + dt); } else G.baseT = Math.max(0, Math.min(G.baseT, 5) - dt * 2); }
  else { if (G.mode === 'movie') { Occult.movie(dt); if (G.mode !== 'movie') return; }
    if (G.mode === 'escort') { escort(dt); if (G.mode !== 'escort') return; } if (p && p.car && G.mode === 'dead') { p.car.thr = 0; p.car.str = 0; } updatePeds(dt); if (p && G.mode === 'dead') p.car && (p.x = p.car.x, p.y = p.car.y); }
  Sky.update(dt); Phone.update(); Shop.update(dt); Crims.update(dt); Jobs.update(dt); Crew.update(); Occult.update(dt);
  Trains.update(dt); updateCars(dt); updateBullets(dt); updateGore(dt); populate(dt); Missions.update(dt);
  if (G.heat > 0 && live) { G.unseen += dt; if (G.unseen > 11) { G.unseen = 5; setHeatDown(); } }
  G.shake *= Math.exp(-9 * dt); G.hurt = Math.max(0, G.hurt - dt * 1.4);
  if (G.mode === 'dead') { G.deadT -= dt; if (G.deadT <= 0) revive(); }
  camera(dt);
}
function setHeatDown() { const n = G.heat - 1, u = G.unseen; setHeat(n); G.unseen = u; UI.toast(n ? '追っ手が減った' : '警察を振り切った'); }
function camera(dt) {
  const C = G.cam, p = G.player;
  if (G.mode === 'title') { const a = G.t * 0.03; C.x = 2050 + Math.cos(a) * 430; C.y = 2160 + Math.sin(a) * 330; C.z = baseZoom() * 1.05; return; }
  if (G.mode === 'movie') { const e = 1 - Math.exp(-3 * dt); C.x += (p.x - C.x) * e; C.y += (p.y + 118 - C.y) * e; C.z += (Math.min(baseZoom() * 1.35, VH / 370, VW / 220) - C.z) * e; return; }
  if (G.room) { const R = G.room.R, e = 1 - Math.exp(-5 * dt); C.x += (lerp(R.x + R.w / 2, p.x, 0.35) - C.x) * e; C.y += (lerp(R.y + R.h / 2, p.y, 0.35) - C.y) * e; C.z += (Math.min(baseZoom() * 1.5, VW / 400, VH / 270) - C.z) * (1 - Math.exp(-6 * dt)); return; }
  if (p.train) { const e = 1 - Math.exp(-4 * dt); C.x += (p.x + (p.train.stop > 0 ? 0 : Math.sign(STATIONS[p.train.to].x - p.x) * p.train.v * 0.35) - C.x) * e; C.y += (p.y + 70 - C.y) * e; C.z += (baseZoom() * 0.82 - C.z) * e; return; }
  const c = p.car; let tx, ty, tz = baseZoom(); if (c) { tx = c.x + c.vx * 0.42; ty = c.y + c.vy * 0.42; tz *= 1 - 0.24 * clamp(carSpeed(c) / 480, 0, 1); } else { const s = toScreen(p.x, p.y), k = Input.touch ? 0 : 0.14 / C.z; tx = p.x + (Input.mx - s.x) * k; ty = p.y + (Input.my - s.y) * k; tz *= G.aiming ? 1.3 : 1.12; }
  const e = 1 - Math.exp(-5 * dt); C.x += (tx - C.x) * e; C.y += (ty - C.y) * e; C.z += (tz - C.z) * (1 - Math.exp(-2 * dt));
}

/* ---------- 入力 ---------- */
cv.addEventListener('pointermove', (e) => { Input.mx = e.clientX; Input.my = e.clientY; });
cv.addEventListener('pointerdown', (e) => { Snd.init(); if (e.pointerType === 'touch') return; Input.mx = e.clientX; Input.my = e.clientY; });
// 右ボタンを押したまま左を押すと pointerdown が来ないので、ボタンは mouse イベントで見る
cv.addEventListener('mousedown', (e) => { if (Input.touch) return; if (e.button === 0) { Input.down = true; Input.fresh = true; if (G.mode === 'escort' || G.mode === 'movie') Input.tapSkip = true; } if (e.button === 2) Input.aimBtn = true; });
addEventListener('mouseup', (e) => { if (e.button === 0) Input.down = false; if (e.button === 2) Input.aimBtn = false; });
cv.addEventListener('touchstart', () => { if (G.mode === 'escort' || G.mode === 'movie') Input.tapSkip = true; }, { passive: true });
addEventListener('wheel', (e) => { if (G.mode === 'play') Input.wheel = e.deltaY; }, { passive: true });
addEventListener('contextmenu', (e) => e.preventDefault());
$('talk').addEventListener('click', () => { if (G.mode === 'movie') Input.tapSkip = true; UI.advance(); });
addEventListener('keydown', (e) => {
  Snd.init(); if (e.repeat) return;
  if (G.mode === 'talk' && ['Space', 'Enter', 'KeyE'].includes(e.code)) { e.preventDefault(); UI.advance(); Input.hit.clear(); }
  else if (e.code === 'Escape' || e.code === 'KeyM') { if (G.mode === 'play') UI.pause(); else if (G.mode === 'menu' && $('title').classList.contains('hidden')) UI.close(); }
});
function setTouch() { if (Input.touch) return; Input.touch = true; document.body.classList.add('touch'); $('pad').classList.remove('hidden'); }
addEventListener('touchstart', () => { setTouch(); Snd.init(); }, { passive: true }); if (matchMedia('(pointer: coarse)').matches) setTouch();
function stick(el, cb) {
  let id = null; const nub = el.firstElementChild, mv = (e) => { const r = el.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 50, y = (e.clientY - r.top - r.height / 2) / 50; const l = hyp(x, y); if (l > 1) { x /= l; y /= l; } nub.style.transform = `translate(${x * 40}px,${y * 40}px)`; cb(x, y, true); };
  const up = (e) => { if (e.pointerId !== id) return; id = null; nub.style.transform = ''; cb(0, 0, false); };
  el.addEventListener('pointerdown', (e) => { id = e.pointerId; el.setPointerCapture(id); mv(e); }); el.addEventListener('pointermove', (e) => { if (e.pointerId === id) mv(e); }); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}
stick($('stL'), (x, y) => { Input.move.x = x; Input.move.y = y; }); stick($('stR'), (x, y, on) => { Input.aim.on = on && hyp(x, y) > 0.3; Input.aim.m = hyp(x, y); if (Input.aim.on) { Input.aim.x = x; Input.aim.y = y; } });
document.querySelectorAll('.pbtns button').forEach((b) => { b.addEventListener('pointerdown', () => { if (b.dataset.k) Input.hit.add(b.dataset.k); else { Input.brake = true; if (G.player && !G.player.car) Input.hit.add('KeyG'); } }); const u = () => { Input.brake = false; }; b.addEventListener('pointerup', u); b.addEventListener('pointercancel', u); });
$('btnMenu').onclick = () => { if (G.mode === 'play') UI.pause(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && G.mode === 'play') UI.pause(); });

/* ---------- 起動 ---------- */
Forge.load();
try { Object.assign(G, JSON.parse(localStorage.getItem(PREF)) || {}); } catch (e) { /* 設定が読めなければ既定値 */ }
$('goreT').checked = G.gore; $('goreT').onchange = (e) => { G.gore = e.target.checked; savePref(); };
const hasSave = !!loadGame(); $('btnCont').classList.toggle('hidden', !hasSave); if (hasSave) { $('btnNew').textContent = '最初から'; $('btnNew').classList.remove('main'); }
$('btnCont').onclick = () => { Snd.init(); startGame(true); }; $('btnNew').onclick = () => { Snd.init(); Object.assign(Look.me, ME0); Look.menu('この姿で始める', () => { $('modal').classList.add('hidden'); startGame(false); }); };
G.player = makePed('player', -5000, -5000, { ammo: {}, owned: {}, armor: 0, car: null, safe: 9 }); camera(0); populate(0, true);
let last = performance.now(), acc = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (!window.__manual) {
    if (G.mode !== 'menu' && G.mode !== 'talk') { const tg = G.mode === 'play' && G.slow ? 0.32 : 1; if (G.mode !== 'play') G.slow = G.aiming = false; G.ts += (tg - G.ts) * Math.min(1, dt * 12); if (Math.abs(tg - G.ts) < 0.01) G.ts = tg; acc += dt; let n = 0; while (acc >= 1 / 60 && n++ < 5) { step(1 / 60 * G.ts); acc -= 1 / 60; Input.hit.clear(); if (G.mode === 'menu' || G.mode === 'talk') break; } if (n >= 5) acc = 0; }
    render(dt); if (G.mode !== 'title') UI.hud(); Snd.update();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
