'use strict';
/* 進行。主人公の操作・カメラ・ループ */
function newPlayer(at) {
  const f = freeSpot(at.x, at.y, 9);
  G.player = makePed('player', f.x, f.y, { ammo: {}, owned: { fist: true }, armor: 0, car: null, safe: 2, weapon: 'fist' }); G.peds.push(G.player);
}
function clearWorld() { G.peds = []; G.cars = []; G.bullets = []; G.gibs = []; G.parts = []; G.fires = []; G.pools = []; G.pickups = []; World.parking.forEach((s) => { s.on = false; }); }
function startGame(cont) {
  const s = cont && loadGame(); clearWorld(); Decals.map.clear(); G.mission = null; setHeat(0); newPlayer(poiOf('home')); G.money = 300; G.story = 0; G.stats = { kills: 0, cars: 0, dist: 0, deaths: 0, arrests: 0, jobs: 0 };
  if (s) { G.money = s.money; G.story = s.story; Object.assign(G.stats, s.stats); Object.assign(G.player, { ammo: s.ammo, owned: s.owned, armor: s.armor || 0 }); }
  const p = G.player; G.cam.x = p.x; G.cam.y = p.y; populate(0, true); spawnCar('kei', p.x + 60, p.y + 36, 0, { col: '#9fc3c9' });
  $('title').classList.add('hidden'); $('hud').classList.remove('hidden'); UI.resume();
  if (!s) UI.talk([[S_, '三年ぶりの雨錆。相変わらず、空まで錆びてる。'], [S_, '弟はこの街で撃たれた。誰がやったのか、梶なら知ってるはずだ。まずは茶屋へ行こう。']], () => UI.toast('黄色い矢印の先へ進む', 5000));
}
function playerDown(kind) {
  if (G.mode === 'dead') return; G.mode = 'dead'; G.deadT = 3.4; G.arrest = 0; document.body.classList.remove('play'); G.stats[kind === 'dead' ? 'deaths' : 'arrests']++; Snd.play('fail');
  const e = $('down'); e.className = kind === 'dead' ? '' : 'jail'; e.children[0].textContent = kind === 'dead' ? '絶命' : '連行'; e.children[1].textContent = kind === 'dead' ? '診療所で目を覚ます。治療代を引かれる' : '警察署の前で放り出される。罰金と弾を取られる'; G.downKind = kind;
}
function revive() {
  const old = G.player, k = G.downKind, at = k === 'dead' ? poiOf('clinic') : poiOf('bath'); if (old.car) { const c = old.car; old.car = null; c.driver = false; c.ai = 'none'; }
  if (G.mission) Missions.fail(k === 'dead' ? '命を落とした' : '警察に捕まった'); G.money = Math.floor(G.money * (k === 'dead' ? 0.9 : 0.85)); clearWorld(); setHeat(0); newPlayer(at);
  Object.assign(G.player, { ammo: k === 'dead' ? old.ammo : {}, owned: old.owned, safe: 3 }); G.cam.x = G.player.x; G.cam.y = G.player.y; G.hurt = 0; populate(0, true); $('down').classList.add('hidden'); UI.resume(); saveGame();
}
function switchWeapon(d) { const p = G.player, L = WORDER.filter((k) => p.owned[k] && (!WEAPONS[k].pack || p.ammo[k] > 0)); if (!L.length) return; p.weapon = L[(L.indexOf(p.weapon) + d + L.length) % L.length] || L[0]; Snd.play('click'); }

function controlPlayer(dt) {
  const p = G.player, ax = Input.axis(), k = Input.keys; p.safe = Math.max(0, p.safe - dt); p.cd -= dt; p.swing = Math.max(0, p.swing - dt); p.hitT = p.hitT || 0;
  const o = p.car || p, sc = toScreen(o.x, o.y); let aim = Math.atan2(Input.my - sc.y, Input.mx - sc.x); G.aimDist = hyp(Input.mx - sc.x, Input.my - sc.y) / G.cam.z; let trig = Input.down;
  if (Input.touch) { trig = Input.aim.on; if (Input.aim.on) { aim = Math.atan2(Input.aim.y, Input.aim.x); G.aimDist = 170; } else aim = hyp(ax.x, ax.y) > 0.1 ? Math.atan2(ax.y, ax.x) : p.a; }
  if (Input.pressed('KeyQ')) switchWeapon(1); if (Input.wheel) { switchWeapon(Input.wheel > 0 ? 1 : -1); Input.wheel = 0; }
  WORDER.forEach((w, i) => { if (Input.pressed('Digit' + (i + 1)) && p.owned[w]) { p.weapon = w; Snd.play('click'); } });
  // 近くの店と車
  let poi = null, m = p.car ? 78 : 34; for (const q of World.pois) { const d = distTo(o, q); if (d < m && (!p.car || (['garage', 'scrap'].includes(q.id) && carSpeed(p.car) < 90))) { m = d; poi = q; } }
  let car = null; if (!p.car) { let n = 46; for (const c of G.cars) { if (c.dead || c.sunk) continue; const l = toLocal(c, p.x, p.y), d = hyp(Math.max(0, Math.abs(l.x) - c.T.l / 2), Math.max(0, Math.abs(l.y) - c.T.w / 2)); if (d < 22 && d < n && carSpeed(c) < 170) { n = d; car = c; } } }
  G.promptT = poi ? ['E', poi.name] : car ? ['F', car.driver ? `${car.T.name}を奪う` : `${car.T.name}に乗る`] : null;
  if (Input.pressed('KeyE') && poi) { UI.usePoi(poi); return; }
  if (Input.pressed('KeyF')) { if (p.car) { if (carSpeed(p.car) < 150) { exitCar(); return; } UI.toast('速すぎて降りられない'); } else if (car) { enterCar(car); return; } }
  if (p.car) {
    const c = p.car; p.x = c.x; p.y = c.y; p.a = c.a; G.stats.dist += carSpeed(c) * dt; c.hb = k.has('Space') || Input.brake;
    if (Input.touch) { const l = hyp(ax.x, ax.y); if (l > 0.2) { const d = angDiff(c.a, Math.atan2(ax.y, ax.x)); if (Math.abs(d) > 2.3 && carSpeed(c) < 90) { c.thr = -1; c.str = 0; } else { c.thr = l * (Math.abs(d) > 1.2 ? 0.5 : 1); c.str = clamp(d * 2, -1, 1); } } else { c.thr = 0; c.str = 0; } } else { c.thr = -ax.y; c.str += (ax.x - c.str) * Math.min(1, dt * 11); }
    if (Input.pressed('KeyH')) Snd.play('horn', c.x, c.y); if (Input.pressed('KeyR')) UI.toast(Snd.nextStation());
    if (trig && ['pistol', 'smg'].includes(p.weapon)) fire(p, aim, { x: c.x + Math.cos(aim) * 12, y: c.y + Math.sin(aim) * 12 }); else if (trig && Input.fresh) UI.toast('車から撃てるのは拳銃と短機関銃だけ');
  } else {
    const run = k.has('ShiftLeft') || k.has('ShiftRight') || (Input.touch && hyp(ax.x, ax.y) > 0.92); movePed(p, ax.x, ax.y, run ? 178 : 118, dt); p.a = aim; G.stats.dist += p.sp * dt; if (trig) fire(p, aim);
    p.blood = Math.max(0, p.blood - dt * 0.007);
  }
  Input.fresh = false;
  G.pickups = G.pickups.filter((q) => { q.life -= dt; if (q.t !== 'book' && distTo(p, q) < 22 && !p.car) { if (q.t === 'cash') { G.money += q.n; UI.toast('+' + yen(q.n), 1200); } else { p.owned[q.w] = true; p.ammo[q.w] = (p.ammo[q.w] || 0) + q.n; UI.toast(`${WEAPONS[q.w].name} +${q.n}`, 1400); } Snd.play('cash'); return false; } return q.life > 0; });
}
function step(dt) {
  G.t += dt; const p = G.player, live = G.mode === 'play';
  if (live) { const pa = G.arrest; controlPlayer(dt); if (G.mode !== 'play') return; updatePeds(dt); if (G.arrest === pa) G.arrest = Math.max(0, G.arrest - dt * 1.5); if (G.arrest > 1.6 && G.mode === 'play') playerDown('jail'); }
  else { if (p && p.car) { p.car.thr = 0; p.car.str = 0; } updatePeds(dt); if (p && G.mode === 'dead') p.car && (p.x = p.car.x, p.y = p.car.y); }
  updateCars(dt); updateBullets(dt); updateGore(dt); populate(dt); Missions.update(dt);
  if (G.heat > 0 && live) { G.unseen += dt; if (G.unseen > 11) { G.unseen = 5; setHeatDown(); } }
  G.shake *= Math.exp(-9 * dt); G.hurt = Math.max(0, G.hurt - dt * 1.4);
  if (G.mode === 'dead') { G.deadT -= dt; if (G.deadT <= 0) revive(); }
  camera(dt);
}
function setHeatDown() { const n = G.heat - 1, u = G.unseen; setHeat(n); G.unseen = u; UI.toast(n ? '追っ手が減った' : '警察を振り切った'); }
function camera(dt) {
  const C = G.cam, p = G.player;
  if (G.mode === 'title') { const a = G.t * 0.03; C.x = 2050 + Math.cos(a) * 430; C.y = 2160 + Math.sin(a) * 330; C.z = baseZoom() * 1.05; return; }
  const c = p.car; let tx, ty, tz = baseZoom(); if (c) { tx = c.x + c.vx * 0.42; ty = c.y + c.vy * 0.42; tz *= 1 - 0.24 * clamp(carSpeed(c) / 480, 0, 1); } else { const s = toScreen(p.x, p.y), k = Input.touch ? 0 : 0.14 / C.z; tx = p.x + (Input.mx - s.x) * k; ty = p.y + (Input.my - s.y) * k; tz *= 1.12; }
  const e = 1 - Math.exp(-5 * dt); C.x += (tx - C.x) * e; C.y += (ty - C.y) * e; C.z += (tz - C.z) * (1 - Math.exp(-2 * dt));
}

/* ---------- 入力 ---------- */
cv.addEventListener('pointermove', (e) => { Input.mx = e.clientX; Input.my = e.clientY; });
cv.addEventListener('pointerdown', (e) => { Snd.init(); if (e.pointerType === 'touch') return; Input.mx = e.clientX; Input.my = e.clientY; if (e.button === 0) { Input.down = true; Input.fresh = true; } });
addEventListener('pointerup', (e) => { if (e.pointerType !== 'touch') Input.down = false; });
addEventListener('wheel', (e) => { if (G.mode === 'play') Input.wheel = e.deltaY; }, { passive: true });
addEventListener('contextmenu', (e) => e.preventDefault());
$('talk').addEventListener('click', () => UI.advance());
addEventListener('keydown', (e) => {
  Snd.init(); if (e.repeat) return;
  if (G.mode === 'talk' && ['Space', 'Enter', 'KeyE'].includes(e.code)) { e.preventDefault(); UI.advance(); Input.hit.clear(); }
  else if (e.code === 'Escape' || e.code === 'KeyM') { if (G.mode === 'play') UI.pause(); else if (G.mode === 'menu') UI.close(); }
});
function setTouch() { if (Input.touch) return; Input.touch = true; document.body.classList.add('touch'); $('pad').classList.remove('hidden'); }
addEventListener('touchstart', () => { setTouch(); Snd.init(); }, { passive: true }); if (matchMedia('(pointer: coarse)').matches) setTouch();
function stick(el, cb) {
  let id = null; const nub = el.firstElementChild, mv = (e) => { const r = el.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 50, y = (e.clientY - r.top - r.height / 2) / 50; const l = hyp(x, y); if (l > 1) { x /= l; y /= l; } nub.style.transform = `translate(${x * 40}px,${y * 40}px)`; cb(x, y, true); };
  const up = (e) => { if (e.pointerId !== id) return; id = null; nub.style.transform = ''; cb(0, 0, false); };
  el.addEventListener('pointerdown', (e) => { id = e.pointerId; el.setPointerCapture(id); mv(e); }); el.addEventListener('pointermove', (e) => { if (e.pointerId === id) mv(e); }); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}
stick($('stL'), (x, y) => { Input.move.x = x; Input.move.y = y; }); stick($('stR'), (x, y, on) => { Input.aim.on = on && hyp(x, y) > 0.3; if (Input.aim.on) { Input.aim.x = x; Input.aim.y = y; } });
document.querySelectorAll('.pbtns button').forEach((b) => { b.addEventListener('pointerdown', () => { if (b.dataset.k) Input.hit.add(b.dataset.k); else Input.brake = true; }); const u = () => { Input.brake = false; }; b.addEventListener('pointerup', u); b.addEventListener('pointercancel', u); });
$('btnMenu').onclick = () => { if (G.mode === 'play') UI.pause(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && G.mode === 'play') UI.pause(); });

/* ---------- 起動 ---------- */
try { Object.assign(G, JSON.parse(localStorage.getItem(PREF)) || {}); } catch (e) { /* 設定が読めなければ既定値 */ }
$('goreT').checked = G.gore; $('goreT').onchange = (e) => { G.gore = e.target.checked; savePref(); };
const hasSave = !!loadGame(); $('btnCont').classList.toggle('hidden', !hasSave); if (hasSave) { $('btnNew').textContent = '最初から'; $('btnNew').classList.remove('main'); }
$('btnCont').onclick = () => { Snd.init(); startGame(true); }; $('btnNew').onclick = () => { Snd.init(); startGame(false); };
G.player = makePed('player', -5000, -5000, { ammo: {}, owned: {}, armor: 0, car: null, safe: 9 }); camera(0); populate(0, true);
let last = performance.now(), acc = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (!window.__manual) {
    if (G.mode !== 'menu' && G.mode !== 'talk') { acc += dt; let n = 0; while (acc >= 1 / 60 && n++ < 5) { step(1 / 60); acc -= 1 / 60; Input.hit.clear(); if (G.mode === 'menu' || G.mode === 'talk') break; } if (n >= 5) acc = 0; }
    render(dt); if (G.mode !== 'title') UI.hud(); Snd.update();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
