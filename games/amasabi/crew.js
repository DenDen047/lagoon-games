'use strict';
/* 仲間。誘って、装備を渡して、一緒に動く */
const MAXCREW = 3;
const Crew = {
  ask(p) {
    p.asked = (p.asked || 0) + 1; const pl = G.player;
    if (G.crew.length >= MAXCREW) return UI.chat(p, 'もう仲間がいっぱいみたいだね。');
    const odds = 0.5 + (p.trust || 0) * 0.25 - (pl.blood > 0.35 && G.gore ? 0.3 : 0) - (p.robbed ? 0.5 : 0);
    if (p.asked <= 2 && Math.random() < odds) { this.join(p); UI.close(); UI.talk([[S_, '仲間になろうぜ。'], [p.name, pick(['いいよ。退屈してたんだ。', 'いいよ。どこへ行く？', 'いいよ。……ちょっと面白そうだ。'])]], () => UI.toast('話しかけると装備を渡せる', 4500)); return null; }
    return UI.chat(p, p.asked > 2 ? 'しつこいなあ。今日はもうやめてくれ。' : pick(['うーん、まだ君のことをよく知らないし。', 'いきなり言われてもなあ。もう少し話そうよ。', '仕事があるんだ。ごめんね。']));
  },
  join(p) { p.name = who(p); Object.assign(p, { ally: true, keep: true, st: 'ally', post: null, report: null, weapon: 'fist', armor: 0, maxHp: 120, hp: 120 }); delete p.look.umb; p.look.band = '#f2c21a'; G.crew.push(p); saveGame(); },
  drop(p) { G.crew = G.crew.filter((k) => k !== p); Object.assign(p, { ally: false, keep: false, st: 'walk', wn: undefined }); p.look.band = null; },
  pack() { return G.crew.map((p) => ({ name: p.name, look: p.look, weapon: p.weapon, armor: p.armor, seed: p.seed, skin: p.skin })); },
  load(L) { G.crew = (L || []).map((o) => makePed('civ', 0, 0, { ...o, ally: true, keep: true, st: 'ally', maxHp: 120, hp: 120 })); },
  /* 車や電車に乗っている間は街から外しておき、降りたらそばに出す */
  update() {
    const pl = G.player; if (G.mode !== 'play' || G.jail) return; G.crew = G.crew.filter((p) => !p.dead);
    if (pl.car || pl.train) { for (const p of G.crew) if (G.peds.includes(p) && !p.stay && (distTo(p, pl) < 150 || distTo(p, pl) > 600)) G.peds = G.peds.filter((k) => k !== p); return; }
    G.crew.forEach((p, i) => { const inn = G.peds.includes(p); if (inn && (p.stay || distTo(p, pl) < 700)) return; if (!inn && p.stay && !G.room && distTo(p, pl) > 1200) return; const f = freeSpot(pl.x + Math.cos(i * 2 + 2) * 24, pl.y + Math.sin(i * 2 + 2) * 24, 8); p.x = f.x; p.y = f.y; p.stay = false; p.av = 0; if (!inn) G.peds.push(p); });
  },
  ai(p, dt) {
    const pl = G.player, d = distTo(p, pl), w = WEAPONS[p.weapon]; let t = null, m = 290;
    for (const q of G.peds) if (!q.dead && !q.ally && q !== pl && ((q.foe && q.angry) || (isLaw(q) && G.heat >= 3) || (q.kind === 'army' && q.angry)) && distTo(p, q) < m && los(p.x, p.y, q.x, q.y)) { m = distTo(p, q); t = q; }
    p.tgt = t;
    if (t) { const a = Math.atan2(t.y - p.y, t.x - p.x), r = w.melee ? 22 : 220; p.a += angDiff(p.a, a) * Math.min(1, dt * 10); if (m > r) steerTo(p, t.x, t.y, 130, dt); else { const s = a + Math.PI / 2 * (p.seed % 2 ? 1 : -1); movePed(p, w.melee ? 0 : Math.cos(s), w.melee ? 0 : Math.sin(s), 26, dt); if (p.cd <= 0 && p.weapon !== 'molotov') fire(p, a); } return; }
    if (!p.stay && dodgeCar(p, dt)) return; const i = G.crew.indexOf(p), gap = 34 + i * 15;
    if (!p.stay && d > gap) steerTo(p, pl.x, pl.y, d > 170 ? 215 : d > 75 ? Math.max(112, pl.sp * 0.98) : 96, dt); else { p.a += angDiff(p.a, d < 60 && pl.sp < 5 ? Math.atan2(pl.y - p.y, pl.x - p.x) : p.a) * Math.min(1, dt * 3); movePed(p, 0, 0, 0, dt); }
  },
  menu(p) {
    const pl = G.player; p.a = Math.atan2(pl.y - p.y, pl.x - p.x);
    UI.open(p.name, (b) => {
      UI.p(b, `「${pick(['どうした？', '次はどこへ行く？', '背中は任せて。'])}」`); UI.p(b, `体力 ${Math.ceil(p.hp)}/${p.maxHp}　武器 ${WEAPONS[p.weapon].name}　防弾 ${Math.ceil(p.armor || 0)}`);
      UI.item(b, '装備を渡す', null, '武器・防弾着・薬や食べ物', () => this.gear(p)); UI.item(b, p.stay ? '「ついて来てくれ」' : '「ここで待っていてくれ」', null, '', () => { p.stay = !p.stay; UI.close(); });
      UI.item(b, '「ここで別れよう」', null, '渡した武器は返してもらう', () => { this.back(p); this.drop(p); UI.close(); UI.toast(`${p.name}と別れた`); }); UI.item(b, '立ち去る', null, '', () => UI.close());
    }, 'chat');
  },
  back(p) { if (p.weapon === 'fist') return; G.player.owned[p.weapon] = true; p.weapon = 'fist'; p.skin = null; },
  gear(p) {
    const pl = G.player;
    UI.open(`${p.name}に渡す`, (b) => {
      for (const k of WORDER.slice(1)) if (pl.owned[k] && k !== 'molotov' && !WEAPONS[k].magic) UI.item(b, WEAPONS[k].name, '渡す', WEAPONS[k].pack ? '仲間が使う弾は減らない。自分の弾は手元に残る' : '', () => { this.back(p); pl.owned[k] = false; p.weapon = k; p.skin = G.skins[k] || null; if (pl.weapon === k) pl.weapon = 'fist'; Snd.play('click'); this.gear(p); });
      if (p.weapon !== 'fist') UI.item(b, `${WEAPONS[p.weapon].name}を返してもらう`, null, '', () => { this.back(p); this.gear(p); });
      if (pl.armor > 0) UI.item(b, '防弾着', '渡す', `残り ${Math.ceil(pl.armor)}`, () => { p.armor = Math.max(p.armor || 0, pl.armor); pl.armor = 0; this.gear(p); });
      for (const id of Object.keys(pl.bag)) if (ITEMS[id] && ITEMS[id].hp) UI.item(b, `${ITEMS[id].n} ×${pl.bag[id]}`, '渡す', `体力 +${ITEMS[id].hp}`, () => { Shop.eat(id, p); this.gear(p); }, p.hp >= p.maxHp);
      if (!b.children.length) UI.p(b, '渡せる物がない。武器や防弾着は「銃」の店にある。'); UI.item(b, '戻る', null, '', () => this.menu(p));
    }, 'chat');
  },
};
