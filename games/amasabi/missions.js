'use strict';
/* 物語の仕事と、くり返し受けられる仕事 */
const S_ = 'シグレ', K_ = '梶', F_ = '鱶丸';
const poiOf = (id) => World.pois.find((p) => p.id === id);
const midOf = (i, j, dx = 0, dy = 0) => { const b = blockOf(i, j); return freeSpot(b.x + b.w / 2 + dx, b.y + b.h / 2 + dy); };
const curb = (i, j, t = 0.5) => { const b = blockOf(i, j); return { x: b.x + b.w * t, y: b.y + b.h + 27 }; };

const STORY = [
  { name: '濡れた荷物', at: 'tea', pay: 400,
    talk: [[K_, '戻ったのか、シグレ。……その黄色いマフラー、まだ巻いてるんだな。'], [S_, '弟が死んだ夜も巻いてた。外す理由がない。'], [K_, '運び屋の口がある。港のコンテナ置き場に白いバンが停めてある。板金屋まで転がしてくれ。'], [K_, '荷は見るな。見張りが二人いる。話は通じない。']],
    steps: () => { const a = midOf(0, 5); return [{ t: 'steal', car: 'van', at: a, text: '港のコンテナ置き場で白いバンを奪う', guard: 2 }, { t: 'deliver', at: poiOf('garage'), text: 'バンを板金屋へ届ける' }]; },
    end: [[S_, '荷台から血が垂れてたぞ、梶。'], [K_, '……見るなと言ったろう。金だ。']] },
  { name: '取り立て', at: 'tea', pay: 600,
    talk: [[K_, '錆鮫組の連中が、うちの上がりを抜いた。四人。西の公園で飲んでる。'], [S_, '話し合いは？'], [K_, '終わった。鉈と拳銃を渡しておく。目撃者には気をつけろ。電話を耳に当てたら、数秒で警察が来る。']],
    give: (p) => { p.owned.cleaver = true; p.owned.pistol = true; p.ammo.pistol = (p.ammo.pistol || 0) + 36; },
    steps: () => [{ t: 'kill', at: midOf(1, 1, 0, 130), n: 4, text: '公園にいる錆鮫組を始末する' }],
    end: [[K_, '早かったな。……上着が真っ赤だ。銭湯に寄ってから帰れ。血の臭いで警官が振り向くぞ。']] },
  { name: '逃げる会計士', at: 'tea', pay: 900,
    talk: [[K_, '組の会計士が街を出る。弟の口座から金を抜いた男だ。'], [S_, '弟の？'], [K_, 'ああ。赤いスポーツカーに乗ってる。逃がすな。']],
    steps: () => [{ t: 'chase', car: 'sports', node: [3, 3], text: '会計士を逃がすな', vip: '会計士' }],
    end: [[S_, '死ぬ前に言ってた。「帳簿を見ろ」って。'], [K_, '……命乞いだ。忘れろ。']] },
  { name: '雨の夜の配達', at: 'tea', pay: 1000,
    talk: [[K_, '薬を四か所に落としてくれ。診療所の裏の品だ。雨で駄目になる前に終わらせろ。'], [S_, '昔と同じ仕事だ。']],
    steps: () => [{ t: 'drops', at: [curb(4, 1), curb(6, 1, 0.3), curb(7, 4), curb(4, 4, 0.6)], time: 210, text: '荷物を落とす' }],
    end: [[K_, '腕は落ちてないな。お前の弟も、いい運び屋だった。'], [S_, '弟が運び屋だったなんて、誰にも話してない。']] },
  { name: '倉庫の帳簿', at: 'home', pay: 1500,
    talk: [[S_, '会計士は帳簿と言った。錆鮫組の帳簿は、港のコンテナ置き場にあるはずだ。'], [S_, '梶には言わない。まず自分の目で見る。']],
    steps: () => { const a = midOf(0, 5); return [{ t: 'kill', at: a, n: 10, wide: 200, text: 'コンテナ置き場の錆鮫組を片づける' }, { t: 'pickup', at: a, text: '帳簿を拾う' }, { t: 'heat', set: 3, text: '警察を振り切る' }]; },
    end: [[S_, '最後の頁。「運び屋一名、処分代。支払人、梶」。'], [S_, '……引き金を引いたのは鱶丸。払ったのは、梶。']] },
  { name: '鮫の首', at: 'home', pay: 3000,
    talk: [[S_, '順番に行く。まずは組長の鱶丸。毎晩、東の魚市場で帳場を開いてる。'], [S_, '用心棒が八人。鱶丸は散弾銃を手放さない。弾はたっぷり持っていく。']],
    steps: () => [{ t: 'kill', at: midOf(6, 0), n: 8, wide: 170, boss: true, text: '魚市場で鱶丸を殺す', cry: [F_, '黄色いマフラー……ああ、あの小僧の身内か。よく鳴いたぞ、あいつは。'] }],
    end: [[S_, 'あと一人。']] },
  { name: '雨宿り', at: 'home', pay: 5000,
    talk: [[S_, '茶屋の灯りが消えてる。梶は気づいた。'], [S_, '黒い車で街を出る気だ。弟を売った金で。']],
    steps: () => [{ t: 'chase', car: 'sedan', node: [3, 2], col: '#14161a', hp: 260, text: '梶を逃がすな', vip: '梶', heat: 2 }],
    end: [[S_, '弟の仇は、みんな死んだ。'], [S_, '雨の匂いがする。……上着を洗いに行こう。']], last: true },
];

const Missions = {
  avail() { return G.story < STORY.length && !G.mission ? STORY[G.story] : null; },
  giver() { const m = this.avail(); return m ? poiOf(m.at) : null; },
  begin(def) {
    UI.talk(def.talk, () => { if (def.give) def.give(G.player); G.mission = { def, steps: def.steps(), i: -1, ents: [] }; UI.banner(def.name, '仕事開始'); this.next(); });
  },
  job(kind) {
    const steps = []; let def;
    if (kind === 'drop') {
      const from = G.player, b = World.blocks.filter((q) => !['prison', 'base'].includes(q.kind) && hyp(q.x + q.w / 2 - from.x, q.y + q.h / 2 - from.y) > 1100), q = pick(b), at = { x: q.x + q.w * 0.5, y: q.y + q.h + 27 }, d = hyp(at.x - from.x, at.y - from.y);
      def = { name: '急ぎの荷', pay: Math.round(d * 0.13 / 10) * 10, side: true }; steps.push({ t: 'drops', at: [at], time: Math.round(25 + d / 60), text: '荷物を届ける' });
    } else { const type = pick(['taxi', 'sports', 'truck', 'police', 'van', 'tractor']); def = { name: '注文の車', pay: CARS[type].val * 2 + 150, side: true }; steps.push({ t: 'order', car: type, text: `${CARS[type].name}を手に入れる` }, { t: 'deliver', at: poiOf('scrap'), text: '解体屋へ届ける' }); }
    G.mission = { def, steps, i: -1, ents: [] }; UI.banner(def.name, `報酬 ${yen(def.pay)}`); this.next();
  },
  next() {
    const M = G.mission; M.i++; const s = M.steps[M.i]; if (!s) { this.win(); return; }
    UI.toast(s.text);
    if (s.t === 'steal') { M.car = spawnCar(s.car, s.at.x, s.at.y, 0, { keep: true, col: '#ece9e0' }); this.guards(s.at, s.guard, 60); }
    if (s.t === 'kill') { s.left = this.guards(s.at, s.n, s.wide || 80); if (s.boss) s.left.push(this.foe('boss', s.at)); }
    if (s.t === 'pickup') G.pickups.push({ t: 'book', x: s.at.x, y: s.at.y, life: 1e9 });
    if (s.t === 'drops') { s.k = 0; s.left = s.time; }
    if (s.t === 'heat' && G.heat < s.set) setHeat(s.set);
    if (s.t === 'chase') {
      const n = World.nodes[s.node[1] * NX + s.node[0]], to = n.links[0], N = World.nodes[to], v = makePed('civ', 0, 0, { hp: 60, maxHp: 60, foe: true, keep: true, name: s.vip }); if (s.vip === '梶') { v.look.top = '#3d4a3a'; v.look.hair = '#a9a9a4'; delete v.look.umb; }
      s.c = spawnCar(s.car, lerp(n.x, N.x, 0.3), lerp(n.y, N.y, 0.3), Math.atan2(N.y - n.y, N.x - n.x), { ai: 'traffic', driver: true, vip: v, keep: true, from: n.id, to, col: s.col || '#d02f2f' }); if (s.hp) s.c.hp = s.hp; laneStart(s.c); s.v = v; if (s.heat && G.heat < s.heat) setHeat(s.heat);
    }
  },
  foe(kind, at) { const f = freeSpot(at.x, at.y, 10); return spawnPed(kind, f.x, f.y, { foe: true, keep: true, post: f, st: 'post' }); },
  guards(at, n, r) { return Array.from({ length: n }, (_, i) => this.foe('gang', { x: at.x + Math.cos(i / n * TAU + 0.4) * r * (i % 2 ? 1 : 0.55), y: at.y + Math.sin(i / n * TAU + 0.4) * r * (i % 2 ? 1 : 0.55) })); },
  target() {
    if (G.jail || G.room || G.mode === 'escort') return null; const M = G.mission; if (!M) { const j = Way.target() || Jobs.target(); if (j) return j; const q = this.giver(); return q ? { x: q.x, y: q.y, col: '#f2c21a' } : null; }
    const s = M.steps[M.i]; if (!s) return null; const p = G.player;
    if (s.t === 'steal') return M.car; if (s.t === 'deliver') return p.car === M.car ? s.at : M.car;
    if (s.t === 'kill') { const L = s.left.filter((q) => !q.dead); return L.sort((a, b) => distTo(a, p) - distTo(b, p))[0]; }
    if (s.t === 'drops') return s.at[s.k]; if (s.t === 'chase') return s.c.vip ? s.c : s.v; if (s.t === 'pickup') return s.at; return null;
  },
  text() {
    if (G.jail) return null; if (G.room) return { a: G.room.poi.name, b: G.room.type === 'apart' ? (G.odd.baby ? '子供を抱いて外へ出る' : G.odd.friend ? '押し入れを探せる' : '押し入れから宇宙人の子供を探す') : G.room.type === 'ruin' ? (G.odd.magic ? '魔法陣で魔力が満ちる' : G.odd.book ? '奥の魔法陣で本を読む' : '本棚から魔法の本を探す') : G.hold.length ? `手に ${G.hold.length} 点　${yen(total())}` : G.room.type === 'house' ? '見つからないように盗む' : '棚から取って、店員に渡す' }; const M = G.mission; if (!M) { if (G.way) return { a: '行き先', b: G.way.name }; const j = Jobs.text(); if (j) return j; const m = this.avail(); return m ? { a: `次の仕事「${m.name}」`, b: poiOf(m.at).name + 'へ行く' } : null; }
    const s = M.steps[M.i]; if (!s) return null; let b = s.text;
    if (s.t === 'kill') b += `　残り ${s.left.filter((q) => !q.dead).length}`; if (s.t === 'drops') b += `　${s.k}/${s.at.length}　残り ${Math.ceil(s.left)} 秒`; if (s.t === 'deliver' && G.player.car !== M.car) b = 'さっきの車に戻る';
    return { a: M.def.name, b, hot: s.t === 'drops' && s.left < 20 };
  },
  update(dt) {
    const M = G.mission; if (!M || G.mode !== 'play') return; const s = M.steps[M.i], p = G.player; if (!s) return;
    const slow = !p.car || carSpeed(p.car) < 130;
    if (s.t === 'steal' && p.car === M.car) return this.next();
    if (s.t === 'order' && p.car && p.car.type === s.car) { M.car = p.car; M.car.keep = true; return this.next(); }
    if (M.car && (M.car.dead || M.car.gone)) return this.fail('車を失った');
    if (s.t === 'deliver' && p.car === M.car && distTo(p.car, s.at) < 75 && slow) { exitCar(); M.car.gone = true; M.car = null; return this.next(); }
    if (s.t === 'kill') { if (s.cry && !s.said && s.left.some((q) => q.kind === 'boss' && distTo(q, p) < 300)) { s.said = true; s.left.forEach((q) => { q.angry = true; }); UI.toast(`${s.cry[0]}「${s.cry[1]}」`, 5200); } if (s.left.every((q) => q.dead)) return this.next(); }
    if (s.t === 'pickup' && distTo(p, s.at) < 26) { G.pickups = G.pickups.filter((q) => q.t !== 'book'); Snd.play('cash'); return this.next(); }
    if (s.t === 'heat' && G.heat === 0) return this.next();
    if (s.t === 'drops') { s.left -= dt; if (s.left <= 0) return this.fail('間に合わなかった'); if (distTo(p.car || p, s.at[s.k]) < (s.r || 58) && slow && !(s.foot && p.car)) { s.k++; Snd.play('cash'); if (s.k >= s.at.length) return this.next(); UI.toast(`残り ${s.at.length - s.k} か所`); } }
    if (s.t === 'chase') {
      const d = distTo(s.c.vip ? s.c : s.v, p.car || p);
      if (s.v.dead) return this.next(); if (!s.on && (d < 420 || s.c.hp < s.c.T.hp * 0.9)) { s.on = true; s.c.ai = 'flee'; UI.toast(`${s.vip}に気づかれた`); }
      if (s.on && s.c.vip && s.c.ai === 'traffic') s.c.ai = 'flee';
      if (s.c.vip && s.c.ai === 'none') ejectDriver(s.c, false);
      if (!s.c.vip) s.v.stT = 5; if (s.v.st === 'walk') { s.v.st = 'flee'; s.v.fx = p.x; s.v.fy = p.y; }
      s.far = s.on && d > 1900 ? (s.far || 0) + dt : 0; if (s.far > 7) return this.fail('逃げられた');
    }
  },
  clear() { const M = G.mission; if (!M) return; if (M.car) M.car.keep = false; G.peds.forEach((q) => { if (q !== G.player && !q.ally && !q.cuffed) q.keep = false; }); G.cars.forEach((c) => { c.keep = !!c.mine; if (c.vip) { c.vip = null; c.ai = 'traffic'; } }); G.pickups = G.pickups.filter((q) => q.t !== 'book'); G.mission = null; },
  fail(why) { this.clear(); Snd.play('fail'); UI.banner('仕事失敗', why, true); },
  win() {
    const d = G.mission.def; this.clear(); G.money += d.pay; Snd.play('win');
    if (d.side) { G.stats.jobs++; UI.banner('完了', `報酬 ${yen(d.pay)}`); saveGame(); return; }
    G.story++; saveGame(); UI.talk(d.end, () => { UI.banner('仕事完了', `報酬 ${yen(d.pay)}`); if (d.last) setTimeout(() => UI.ending(), 1800); });
  },
  drawGround(g) {
    const t = this.target(); if (!t || G.mode === 'title') return; const M = G.mission, s = M && M.steps[M.i]; if (s && (s.t === 'kill' || s.t === 'chase' || s.t === 'steal')) return;
    const r = s && (s.t === 'drops' || s.t === 'deliver') ? s.r || 46 : 22, k = (G.t * 0.8) % 1; g.strokeStyle = t.col || '#f2c21a'; g.lineWidth = 3; g.globalAlpha = 0.9; g.beginPath(); g.arc(t.x, t.y, r, 0, TAU); g.stroke(); g.globalAlpha = 1 - k; g.beginPath(); g.arc(t.x, t.y, r * (1 + k * 0.5), 0, TAU); g.stroke(); g.globalAlpha = 1;
  },
  drawTop(g) {
    if (G.mode === 'title' || !G.player) return; const t = this.target(); if (!t) return; const v = view(), col = t.col || '#f2c21a', p = G.player.car || G.player;
    if (inV(v, t.x, t.y, -30)) { const y = t.y - 30 - Math.sin(G.t * 5) * 4; g.fillStyle = col; g.strokeStyle = '#0d1016'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(t.x, y + 11); g.lineTo(t.x - 8, y - 2); g.lineTo(t.x + 8, y - 2); g.closePath(); g.stroke(); g.fill(); }
    else { const a = Math.atan2(t.y - p.y, t.x - p.x), r = 58; g.save(); g.translate(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); g.rotate(a); g.fillStyle = col; g.strokeStyle = '#0d1016'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(10, 0); g.lineTo(-6, -8); g.lineTo(-2, 0); g.lineTo(-6, 8); g.closePath(); g.stroke(); g.fill(); g.restore(); }
  },
};
