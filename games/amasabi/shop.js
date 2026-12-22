'use strict';
/* 店の中・持ち物・盗み・こまごました稼ぎ */
const ITEMS = {
  onigiri: { n: 'おにぎり', p: 50, c: '#f4f1e6', hp: 50 }, bento: { n: '幕の内弁当', p: 90, c: '#7a2f2a', hp: 80, sta: 60 }, tea: { n: '熱い茶', p: 30, c: '#6f9a4c', hp: 10, sta: 100 }, coffee: { n: '缶コーヒー', p: 20, c: '#8a5a34', hp: 5, sta: 70 }, bread: { n: 'あんパン', p: 35, c: '#c98d4a', hp: 30 },
  med: { n: '救急箱', p: 160, c: '#e8ecee', hp: 100 }, pick: { n: '解錠具', p: 220, c: '#9fb0bd', tool: '車の鍵を、窓を割らずに開けられる' },
  radio: { n: 'ラジオ', p: 120, c: '#b8402f', val: 1 }, silver: { n: '銀の食器', p: 180, c: '#cdd5da', val: 1 }, game: { n: '携帯ゲーム機', p: 220, c: '#5a7fc2', val: 1 }, camera: { n: 'カメラ', p: 300, c: '#2b2f36', val: 1 }, vase: { n: '古い壺', p: 380, c: '#3f7f8a', val: 1 }, watch: { n: '腕時計', p: 480, c: '#d9b45a', val: 1 }, ring: { n: '指輪', p: 700, c: '#e8dff5', val: 1 },
  aji: { n: 'アジ', p: 60, c: '#8fb3c4', fish: 1 }, saba: { n: 'サバ', p: 90, c: '#4f7f9a', fish: 1 }, suzuki: { n: 'スズキ', p: 160, c: '#b9c4c9', fish: 1 }, tako: { n: 'タコ', p: 200, c: '#b5483f', fish: 1 }, tai: { n: 'タイ', p: 320, c: '#e0776a', fish: 1 }, boot: { n: '片方の長靴', p: 4, c: '#4a4f3a', fish: 1 },
  bottle: { n: '空き瓶', p: 15, c: '#4c8f58', tool: '火炎瓶の材料' }, rag: { n: '布きれ', p: 15, c: '#ece6d6', tool: '火炎瓶の材料' }, fuel: { n: 'ガソリン', p: 60, c: '#d8482f', tool: '火炎瓶の材料。止まっている車からも抜ける' },
  armor: { n: '防弾着', p: 400, c: '#3b4148' },
};
/* 'w:pistol' は武器、'a:pistol' は弾 */
function itemOf(id) { if (ITEMS[id]) return ITEMS[id]; const w = WEAPONS[id.slice(2)]; return id[0] === 'w' ? { n: w.name, p: w.price, c: '#2a2f36', gun: 1 } : { n: `${w.name}の弾 ${w.pack}`, p: w.ammoPrice, c: '#d9a441', gun: 1 }; }
const STOCK = {
  gun: ['w:cleaver', 'w:pistol', 'w:shotgun', 'w:smg', 'w:rifle', 'a:pistol', 'a:pistol', 'a:shotgun', 'a:smg', 'a:rifle', 'w:molotov', 'armor', 'armor', 'pick', 'med'],
  food: ['onigiri', 'onigiri', 'onigiri', 'bento', 'bento', 'tea', 'tea', 'tea', 'bread', 'bread', 'onigiri', 'onigiri', 'bento', 'tea', 'med'],
  mart: ['onigiri', 'bread', 'bottle', 'bento', 'rag', 'coffee', 'fuel', 'tea', 'med', 'med', 'radio', 'game', 'pick', 'bottle', 'rag'],
  pawn: ['radio', 'camera', 'watch', 'silver', 'vase', 'game', 'ring', 'camera', 'watch', 'pick', 'silver', 'radio', 'vase', 'game', 'pick'],
};
const total = () => G.hold.reduce((s, id) => s + itemOf(id).p, 0);
const doAct = (max, label, fn) => { G.act = { t: 0, max, label, fn }; };

const Shop = {
  give(id, n = 1) {
    const p = G.player, w = id.slice(2);
    if (id === 'armor') p.armor = 100; else if (WEAPONS[w] && id[1] === ':') { if (id[0] === 'w') p.owned[w] = true; if (WEAPONS[w].pack) p.ammo[w] = (p.ammo[w] || 0) + WEAPONS[w].pack; if (id[0] === 'w') p.weapon = w; } else p.bag[id] = (p.bag[id] || 0) + n;
  },
  take(id) { const b = G.player.bag; if (!(b[id] > 0)) return false; if (--b[id] <= 0) delete b[id]; return true; },
  eat(id, who = G.player) { const it = ITEMS[id]; if (!this.take(id)) return; who.hp = Math.min(who.maxHp, who.hp + (it.hp || 0)); if (who === G.player) G.sta = Math.min(100, G.sta + (it.sta || 0)); Snd.play('click'); },

  /* ---------- 出入り ---------- */
  poi(q) {
    const p = G.player;
    if (World.rooms[q.id]) {
      if (p.car) { UI.toast('車から降りて入る'); return true; }
      if (G.mission && G.mission.steps[G.mission.i] && G.mission.steps[G.mission.i].t === 'chase') { UI.toast('いまは追うのが先だ'); return true; }
      if (q.mad > G.t) { UI.toast(q.id === 'house' ? '警戒されている。しばらく近づけない' : 'シャッターが下りている。しばらく入れない'); return true; }
      if (q.id === 'house') { if (q.next > G.t) { UI.toast('もう金目の物は残っていない'); return true; } UI.open(q.name, (b) => { UI.p(b, '留守か、寝ているか。住人に見つかると通報される。走ると足音で起きる。'); UI.item(b, '鍵をこじ開けて忍び込む', null, '金目の物は質屋で売れる', () => { UI.close(); doAct(1.6, '鍵をこじ開けている', () => { crime(p.x, p.y, 0.6); this.enter(q); }); }); UI.item(b, 'やめる', null, '', () => UI.close()); }); return true; }
      this.enter(q); return true;
    }
    if (q.id === 'dealer') { this.dealer(q); return true; }
    if (q.id === 'police') { Jobs.police(q); return true; }
    if (q.id === 'work') { Jobs.menu(); return true; }
    if (q.id === 'farm') { if (G.mission) { UI.toast('いまの仕事を終えてから'); return true; } UI.open(q.name, (b) => { const pay = G.job === 'farmer' ? 420 : 260; UI.item(b, '収穫を手伝う', pay, '畑を回って 8 か所の作物を集める。車は使えない', () => { UI.close(); this.harvest(q, pay); }); UI.item(b, 'やめる', null, '', () => UI.close()); }); return true; }
    if (q.id === 'fish') { if (p.car) { UI.toast('船や車から降りて釣る'); return true; } G.fish = { st: 0, t: this.wait() }; UI.toast('糸を垂らした。引いたらすぐ合わせる'); return true; }
    return false;
  },
  enter(q) {
    const p = G.player, R = World.rooms[q.id], room = { type: q.id, poi: q, R, t: 0, raid: G.heat > 0 && G.unseen < 4 ? 7 : 0, slots: [] };
    G.out = { x: p.x, y: p.y, peds: G.peds.filter((k) => k !== p && !k.ally), cars: G.cars, pickups: G.pickups, fires: G.fires, gibs: G.gibs, pools: G.pools };
    G.peds = [p]; G.cars = []; G.pickups = []; G.fires = []; G.gibs = []; G.pools = []; G.bullets = []; G.parts = []; G.hold = []; G.room = room; G.aimed = G.defy = 0;
    p.x = R.door.x; p.y = R.door.y - 14; G.cam.x = R.x + R.w / 2; G.cam.y = R.y + R.h / 2;
    if (R.odd) Occult.fill(room, q); else if (q.id === 'house') {
      const L = Object.keys(ITEMS).filter((k) => ITEMS[k].val); room.slots = R.slots.map((s) => ({ ...s, id: chance(0.25) ? 'cash' : pick(L) }));
      const a = chance(0.55), at = a ? R.bed : R.path[0], k = spawnPed('civ', at.x, at.y, { resident: true, keep: true, asleep: a, st: 'post', ri: 0 }); delete k.look.umb; room.host = k;
    } else {
      room.slots = R.slots.map((s, i) => ({ ...s, id: STOCK[q.id][i] }));
      const k = spawnPed('civ', R.clerk.x, R.clerk.y, { clerk: true, keep: true, st: 'post', a: Math.PI, ct: rand(5, 9), route: [] }); delete k.look.umb; k.look.top = q.col; room.host = k;
    }
    Snd.play('click');
  },
  /* 外の街へ戻す。止めておいた人と車をそのまま返す */
  restore() {
    const p = G.player, o = G.out; if (!G.room) return; G.peds = [p, ...o.peds.filter((k) => distTo(k, o) > 26)]; G.cars = o.cars; G.pickups = o.pickups; G.fires = o.fires; G.gibs = o.gibs; G.pools = o.pools; G.bullets = []; G.parts = [];
    p.x = o.x; p.y = o.y; G.cam.x = p.x; G.cam.y = p.y; G.room = null; G.out = null; G.act = null; G.hold = [];
  },
  leave() {
    if (G.room.R.odd) { Occult.leave(G.room); return; }
    const p = G.player, r = G.room, k = r.host, held = G.hold, q = r.poi, up = k && !k.dead && !k.gone; let heat = 0;
    for (const w of G.peds) if (w.report && !w.dead) heat = Math.max(heat, w.report.sev, 1);
    if (held.length) { held.forEach((id) => this.give(id)); if (up && canSee(k, p, 460)) { heat = Math.max(heat, 1); UI.toast('店員「泥棒！　誰か警察を！」', 3500); } else UI.toast('気づかれずに持ち出した', 3000); }
    if (heat || !up || r.robbed) q.mad = G.t + 90; if (r.type === 'house' && r.got) q.next = G.t + 240;
    this.restore(); if (heat) addHeat(heat); Snd.play('click');
  },
  update(dt) {
    const r = G.room; if (!r) return; r.t += dt;
    if (G.heat > 0 && !r.raid) r.raid = 6;
    if (r.raid > 0) { r.raid -= dt; if (r.raid <= 0) { r.raid = 14; for (let i = 0; i < (G.heat >= 3 ? 2 : 1); i++) { const f = freeSpot(r.R.door.x + i * 20, r.R.door.y - 10, 8); spawnPed(G.heat >= 4 ? 'swat' : 'cop', f.x, f.y, { keep: true, spotT: 4, a: -Math.PI / 2 }); } UI.toast('警官が踏み込んできた'); if (G.heat === 0) r.raid = 0; } }
  },

  /* ---------- 目の前でできること ---------- */
  acts(p) {
    const L = [], r = G.room;
    if (G.fish) return L;
    if (r && r.R.odd) return Occult.acts(p, r);
    if (r) {
      let s = null, m = 30; for (const q of r.slots) { const d = distTo(p, q); if (q.id && d < m) { m = d; s = q; } }
      const k = r.host, atC = r.R.counter && distTo(p, r.R.counter) < 34;
      if (atC && !k.dead && k.st !== 'flee' && distTo(k, r.R.clerk) < 40) L.push(['E', G.hold.length ? `店員に渡す ${yen(total())}` : '店員と話す', () => this.counter()]);
      else if (s) { const it = s.id === 'cash' ? { n: '現金' } : itemOf(s.id); L.push(['E', r.type === 'house' ? `${it.n}を盗む` : `${it.n}を取る ${yen(it.p)}`, () => this.grab(s)]); }
      else if (distTo(p, r.R.door) < 34) L.push(['E', G.hold.length ? '払わずに外へ出る' : '外へ出る', () => this.leave()]);
      if (r.R.counter && (k.dead || k.st === 'flee') && !r.robbed && distTo(p, r.R.counter) < 50) L.unshift(['E', 'レジの金を取る', () => this.till()]);
      if (G.hold.length && !atC) L.push(['G', '棚に戻す', () => { const id = G.hold.pop(), e = r.slots.find((q) => !q.id); if (e) e.id = id; Snd.play('click'); }]);
      return L;
    }
    if (p.car || p.train) return L;
    const v = World.vends.find((q) => distTo(p, q) < 27); if (v) L.push(['E', '自動販売機', () => this.vend(v)]);
    let t = null, m = 27; for (const q of G.peds) if (q !== p && q.kind === 'civ' && !q.ally && !q.robbed && !q.crook && canTalk(q) && distTo(p, q) < m && !canSee(q, p, 90)) { m = distTo(p, q); t = q; }
    if (t) L.push(['G', '財布をする', () => this.pocket(t)]); else { const f = Occult.siphon(p); if (f) L.push(f); }
    return L;
  },
  grab(s) {
    const r = G.room;
    if (r.type === 'house') { r.got = true; if (s.id === 'cash') { const n = irand(60, 260); G.money += n; Snd.play('cash'); UI.toast('+' + yen(n), 1200); } else { this.give(s.id); Snd.play('click'); UI.toast(`${ITEMS[s.id].n}を盗んだ`, 1400); } s.id = null; return; }
    if (G.hold.length >= 6) { UI.toast('両手がふさがっている。6 つまで'); return; } G.hold.push(s.id); s.id = null; Snd.play('click');
  },
  counter() {
    const r = G.room, k = r.host, p = G.player; k.route = []; k.ct = 8;
    if (distTo(k, r.R.clerk) > 40) { UI.toast('店員はカウンターを離れている'); return; }
    UI.open(r.poi.name, (b) => {
      const sum = total(); UI.p(b, G.hold.length ? `店員「${G.hold.length} 点で ${yen(sum)} です。」` : r.type === 'pawn' ? '店員「見せてみな。盗品かどうかは聞かない。」' : '店員「いらっしゃい。棚から選んで持ってきて。」'); UI.p(b, `所持金 ${yen(G.money)}`);
      if (G.hold.length) { UI.item(b, '払う', sum, G.hold.map((id) => itemOf(id).n).join('、'), () => { if (!UI.pay(sum)) return; G.hold.forEach((id) => this.give(id)); G.hold = []; UI.close(); UI.toast('買った。食べ物は持ち物から使う'); }, G.money < sum); UI.item(b, '全部やめて棚に戻す', null, '', () => { G.hold.forEach((id) => { const e = r.slots.find((q) => !q.id); if (e) e.id = id; }); G.hold = []; UI.close(); }); }
      const ok = (it) => r.type === 'pawn' ? it.val : r.type === 'gun' ? false : it.fish, rate = r.type === 'pawn' ? 0.6 : G.job === 'fisher' ? 1.5 : 1;
      for (const id of Object.keys(p.bag)) if (ITEMS[id] && ok(ITEMS[id])) { const v = Math.round(ITEMS[id].p * rate * p.bag[id]); UI.item(b, `${ITEMS[id].n}を売る ×${p.bag[id]}`, v, '', () => { delete p.bag[id]; G.money += v; Snd.play('cash'); this.counter(); }); }
      UI.item(b, '店内に戻る', null, '', () => UI.close());
    });
  },
  till() { const r = G.room; r.robbed = true; const n = irand(180, 520); G.money += n; Snd.play('cash'); UI.toast(`レジから ${yen(n)} を取った`); crime(G.player.x, G.player.y, 1); },

  /* 店員と住人の動き。true を返したらここで処理済み */
  ped(p, dt) {
    const r = G.room, pl = G.player, d = distTo(p, pl); if (!r || p.st === 'flee') return false;
    const go = (q, sp) => { if (hyp(q.x - p.x, q.y - p.y) < 12) return true; steerTo(p, q.x, q.y, sp, dt); return false; };
    if (p.resident) {
      if (d < 120 && pl.sp > 150) { p.asleep = false; p.inv = { x: pl.x, y: pl.y, t: 5 }; }
      if (p.asleep) { movePed(p, 0, 0, 0, dt); return true; }
      if (canSee(p, pl, 270)) { UI.toast('住人「誰だ！　警察を呼ぶぞ！」', 3000); Snd.play('scream', p.x, p.y); p.report = { t: 5, sev: 1 }; p.st = 'flee'; p.stT = 20; p.fx = pl.x; p.fy = pl.y; return true; }
      if (p.inv) { p.inv.t -= dt; if (p.inv.t > 0) { if (go(p.inv, 60)) lookAround(p, dt); return true; } p.inv = null; }
      p.lg = (p.lg || 0) + dt; if (go(r.R.path[p.ri], 34) || p.lg > 9) { p.pause = (p.pause || 0) + dt; movePed(p, 0, 0, 0, dt); if (p.pause > 2.2) { p.pause = p.lg = 0; p.ri = (p.ri + 1) % r.R.path.length; } } return true;
    }
    if (G.aiming && canSee(p, pl, 320)) {       // 銃を向けられた店員はレジの金を出す
      p.a = Math.atan2(pl.y - p.y, pl.x - p.x); movePed(p, 0, 0, 0, dt); p.fear = (p.fear || 0) + dt; if (!p.cry) { p.cry = true; UI.toast('店員「う、撃たないで！　金なら出す！」', 2600); }
      if (p.fear > 1.6 && !r.robbed) { r.robbed = true; const n = irand(260, 620); G.money += n; Snd.play('cash'); UI.toast(`店員が ${yen(n)} を差し出した`); p.report = { t: 7, sev: 1.2 }; } return true;
    }
    if (d < 70 && distTo(p, r.R.clerk) < 20 && distTo(pl, r.R.counter) < 40) { p.a += angDiff(p.a, Math.atan2(pl.y - p.y, pl.x - p.x)) * Math.min(1, dt * 8); movePed(p, 0, 0, 0, dt); return true; }
    if (p.route.length) { p.lg = (p.lg || 0) + dt; const q = p.route[0]; if (go(q, 52) || p.lg > 4) { p.lg = 0; if (q.stay > 0 && hyp(q.x - p.x, q.y - p.y) < 30) { q.stay -= dt; p.lg = 0; p.a += angDiff(p.a, q.a) * Math.min(1, dt * 6); movePed(p, 0, 0, 0, dt); } else p.route.shift(); } return true; }
    p.ct -= dt; if (distTo(p, r.R.clerk) > 16) steerTo(p, r.R.clerk.x, r.R.clerk.y, 52, dt); else { p.a += angDiff(p.a, Math.PI + Math.sin(G.t * 0.5 + p.seed) * 0.5) * Math.min(1, dt * 3); movePed(p, 0, 0, 0, dt); }
    if (p.ct <= 0) {                            // ときどき棚を直しに出る。この間は背中を向ける
      p.ct = rand(8, 14); const X = r.R.x, Y = r.R.y, t = pick([[290, 90, Math.PI], [290, 160, Math.PI], [190, 240, -Math.PI / 2]]); p.lg = 0;
      p.route = [{ x: X + 385, y: Y + 215 }, { x: X + 295, y: Y + 235 }, { x: X + t[0], y: Y + t[1], a: t[2], stay: rand(4, 6) }, { x: X + 295, y: Y + 235 }, { x: X + 385, y: Y + 215 }, { x: r.R.clerk.x, y: r.R.clerk.y }];
    }
    return true;
  },

  /* ---------- 路上の稼ぎ ---------- */
  pocket(t) {
    t.robbed = true; const p = G.player; crime(p.x, p.y, 0.4);
    if (chance(0.82)) { const n = irand(20, 130); G.money += n; Snd.play('cash'); UI.toast(`${yen(n)} をすった`, 1500); }
    else { UI.toast(`${who(t)}「財布！　この人、財布を！」`); t.st = 'flee'; t.stT = 8; t.fx = p.x; t.fy = p.y; t.report = { t: 5, sev: 1 }; }
  },
  vend(v) {
    UI.open('自動販売機', (b) => {
      UI.item(b, '缶コーヒー', 20, 'スタミナを戻す', () => { if (!UI.pay(20)) return; this.give('coffee'); this.eat('coffee'); UI.close(); }, G.money < 20);
      UI.item(b, 'こじ開けて小銭を盗む', null, '三秒かかる。人に見られると通報される', () => { UI.close(); if (v.next > G.t) { UI.toast('空っぽだ'); return; } doAct(3, '自販機をこじ開けている', () => { v.next = G.t + 240; const n = irand(50, 160); G.money += n; Snd.play('cash'); UI.toast('+' + yen(n)); crime(G.player.x, G.player.y, 0.6); }); }, v.next > G.t);
      UI.item(b, 'やめる', null, '', () => UI.close());
    });
  },
  wait() { return rand(2.5, 7) * (G.job === 'fisher' ? 0.55 : 1); },
  fishing(p, ax, dt) {
    const f = G.fish; if (hyp(ax.x, ax.y) > 0.2 || p.car) { G.fish = null; return; } f.t -= dt; const E = Input.pressed('KeyE');
    if (f.a === undefined) { f.a = p.a; for (let d = 30; d < 120 && !f.ok; d += 15) for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; if (isWater(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d)) { f.a = a; f.d = d + 34; f.ok = true; break; } } }
    p.a = f.a; movePed(p, 0, 0, 0, dt);
    if (f.st === 0) { G.promptT = [['E', '引くまで待つ（動くとやめる）']]; if (E) { f.t = this.wait(); UI.toast('早すぎた'); } else if (f.t <= 0) { f.st = 1; f.t = 1.1; Snd.play('splash', p.x, p.y); } }
    else { G.promptT = [['E', '引いてる！　今だ']]; if (E) { const q = Math.random(), id = q < 0.1 ? 'boot' : q < 0.42 ? 'aji' : q < 0.68 ? 'saba' : q < 0.84 ? 'suzuki' : q < 0.94 ? 'tako' : 'tai'; this.give(id); Snd.play('cash'); UI.toast(`${ITEMS[id].n}が釣れた。食べ物の店で売れる`); f.st = 0; f.t = this.wait(); } else if (f.t <= 0) { UI.toast('逃げられた'); f.st = 0; f.t = this.wait(); } }
  },
  harvest(q, pay) {
    const b = World.blocks.reduce((a, c) => hyp(c.x + c.w / 2 - q.x, c.y + c.h - q.y) < hyp(a.x + a.w / 2 - q.x, a.y + a.h - q.y) ? c : a), at = [];
    for (let i = 0; i < 8; i++) at.push(freeSpot(clamp(q.x + rand(-420, 420), b.x + 50, b.x + b.w - 50), q.y - rand(70, Math.min(480, b.h - 80)), 10));
    G.mission = { def: { name: '収穫の手伝い', pay, side: true }, steps: [{ t: 'drops', foot: true, r: 28, at, time: 110, text: '作物を集める' }], i: -1, ents: [] }; UI.banner('収穫の手伝い', `報酬 ${yen(pay)}`); Missions.next();
  },

  /* ---------- 車を買う・盗む ---------- */
  dealer(q) {
    if (G.player.car) { UI.toast('車から降りて話す'); return; }
    UI.open(q.name, (b) => {
      UI.p(b, `店長「気に入ったのがあれば言ってくれ。」　所持金 ${yen(G.money)}`); const L = G.cars.filter((c) => c.sale && !c.dead);
      for (const c of L) { const v = c.T.val * 4; UI.item(b, c.T.name, v, `最高 ${Math.round(c.T.max * 0.36)} km/h`, () => { if (!UI.pay(v)) return; c.sale = c.locked = false; c.mine = c.keep = true; G.car = { type: c.type, col: c.col }; UI.close(); UI.toast('鍵を受け取った。隠れ家でも呼び出せる', 4000); }, G.money < v); }
      if (!L.length) UI.p(b, '売り物が残っていない。'); UI.item(b, '店を出る', null, '', () => UI.close());
    });
  },
  breakIn(c) {
    const p = G.player, tool = p.bag.pick > 0;
    doAct(tool ? 2.4 : 1.1, tool ? '解錠具で開けている' : '窓を割っている', () => {
      if (c.gone || c.dead || distTo(c, p) > 80) return; c.locked = false; const sale = c.sale; c.sale = false;
      if (!tool) { c.broken = true; Snd.play('glass', c.x, c.y); const q = toWorld(c, 2, -c.T.w / 2); sparks(q.x, q.y, 8); if (sale || chance(0.55)) { c.alarm = 10; UI.toast('防犯ブザーが鳴りだした'); } }
      crime(p.x, p.y, sale ? 1 : 0.6); enterCar(c); c.hot = 1.3;
    });
  },
  bagMenu() {
    const p = G.player;
    UI.open('持ち物', (b) => {
      const L = Object.keys(p.bag).filter((k) => ITEMS[k]); if (!L.length) UI.p(b, '何も持っていない。店で買うか、盗むか、釣るか。'); Occult.craft(b, () => this.bagMenu());
      const own = WORDER.filter((k) => p.owned[k] && k !== p.weapon && (!WEAPONS[k].pack || p.ammo[k] > 0)); if (own.length) UI.item(b, '武器を持ち替える', WEAPONS[p.weapon].name, '', () => UI.open('武器を持ち替える', (c) => { for (const k of own) UI.item(c, WEAPONS[k].name, WEAPONS[k].pack ? `弾 ${p.ammo[k]}` : WEAPONS[k].magic ? `魔力 ${WEAPONS[k].magic}` : null, '', () => { p.weapon = k; UI.close(); }); UI.item(c, '戻る', null, '', () => this.bagMenu()); }));
      for (const id of L) { const it = ITEMS[id], use = it.hp || it.sta; UI.item(b, `${it.n} ×${p.bag[id]}`, use ? '使う' : null, use ? [it.hp ? `体力 +${it.hp}` : '', it.sta ? `スタミナ +${it.sta}` : ''].filter(Boolean).join('　') : it.tool || (it.val ? '質屋で売れる' : '食べ物の店で売れる'), () => { this.eat(id); this.bagMenu(); }, !use); }
      UI.item(b, '戻る', null, '', () => UI.close());
    });
  },
};
const indoorPed = (p, dt) => Shop.ped(p, dt);
