'use strict';
/* 画面の表示。会話・店・地図・メニュー */
const UI = {
  toast(t, ms = 2600) { if (G.mode === 'title') return; const b = $('toasts'); if (b.lastChild && b.lastChild.textContent === t) return; const e = document.createElement('div'); e.textContent = t; b.append(e); while (b.children.length > 3) b.firstChild.remove(); setTimeout(() => e.remove(), ms); },
  banner(a, b, bad) { const e = $('banner'); e.children[0].textContent = a; e.children[1].textContent = b || ''; e.className = bad ? 'on bad' : 'on'; clearTimeout(this.bT); this.bT = setTimeout(() => { e.className = bad ? 'bad' : ''; }, 2800); },
  talk(lines, done) { G.mode = 'talk'; this.tk = { lines, i: 0, done }; $('talk').classList.remove('hidden'); document.body.classList.remove('play'); this.showLine(); },
  showLine() { const [n, t] = this.tk.lines[this.tk.i]; $('tkName').textContent = n; $('tkText').textContent = t; },
  advance() { if (G.mode !== 'talk') return; Snd.play('click'); if (++this.tk.i < this.tk.lines.length) { this.showLine(); return; } $('talk').classList.add('hidden'); this.resume(); this.tk.done(); },
  resume() { G.mode = 'play'; Input.hit.clear(); Input.down = false; document.body.classList.add('play'); },
  open(title, build) { G.mode = 'menu'; document.body.classList.remove('play'); $('mdT').textContent = title; const b = $('mdB'); b.replaceChildren(); build(b); $('modal').classList.remove('hidden'); const f = b.querySelector('button:not(:disabled)'); if (f) f.focus({ preventScroll: true }); },
  close() { $('modal').classList.add('hidden'); this.resume(); },
  p(b, t) { const e = document.createElement('p'); e.textContent = t; b.append(e); },
  item(b, name, price, sub, fn, off) { const e = document.createElement('button'); e.className = 'item'; const l = document.createElement('span'); l.textContent = name; if (sub) { const s = document.createElement('small'); s.textContent = sub; l.append(s); } e.append(l); if (price !== null) { const m = document.createElement('em'); m.textContent = typeof price === 'number' ? yen(price) : price; e.append(m); } e.disabled = !!off; e.onclick = fn; b.append(e); return e; },
  pay(n) { if (G.money < n) return false; G.money -= n; Snd.play('cash'); return true; },

  usePoi(q) {
    const p = G.player, m = Missions.avail();
    if (m && poiOf(m.at) === q) { if (p.car) { this.toast('車から降りて話す'); return; } if (G.heat > 0) { this.toast('警察に追われたままでは話せない'); return; } Missions.begin(m); return; }
    const back = (b) => this.item(b, '店を出る', null, '', () => this.close());
    if (q.id === 'tea') { this.toast(G.story >= STORY.length ? '灯りは消えたままだ' : '梶は留守のようだ'); return; }
    if (q.id === 'home') { this.open('隠れ家', (b) => { this.item(b, '休む', null, '体力を戻してセーブする', () => { p.hp = p.maxHp; const ok = saveGame(); this.close(); this.toast(ok ? '休んだ。セーブした' : '休んだが、セーブできなかった'); }, G.heat > 0); if (G.heat > 0) this.p(b, '警察を振り切るまで休めない。'); back(b); }); return; }
    if (q.id === 'gun') { this.open(q.name, (b) => { this.p(b, `所持金 ${yen(G.money)}`); for (const k of WORDER.slice(1)) { const w = WEAPONS[k], own = p.owned[k]; if (own && !w.pack) { this.item(b, w.name, '所持', '', null, true); continue; } const c = own ? w.ammoPrice : w.price; this.item(b, own ? `${w.name}の${w.thrown ? '追加' : '弾'} ${w.pack}` : w.name, c, own ? `手持ち ${p.ammo[k] || 0}` : w.pack ? `${w.pack} 発つき` : '近づいて切る。弾がいらない', () => { if (!this.pay(c)) return; p.owned[k] = true; if (w.pack) p.ammo[k] = (p.ammo[k] || 0) + w.pack; p.weapon = k; this.usePoi(q); }, G.money < c); } this.item(b, '防弾着', 400, '弾の傷を減らす', () => { if (!this.pay(400)) return; p.armor = 100; this.usePoi(q); }, G.money < 400 || p.armor >= 100); back(b); }); return; }
    if (q.id === 'bath') { const seen = G.unseen < 3 && G.heat > 0; this.open(q.name, (b) => { this.p(b, '湯船がすぐ赤くなる。番台は何も言わない。'); this.item(b, 'ひと風呂浴びる', 120, '返り血を落とし、体力を戻し、手配を消す', () => { if (!this.pay(120)) return; p.blood = 0; p.foot = 0; p.hp = p.maxHp; setHeat(0); this.close(); this.toast('さっぱりした。誰も気づかない'); }, G.money < 120 || seen); if (seen) this.p(b, '警官に見られている。先に振り切ること。'); back(b); }); return; }
    if (q.id === 'clinic') { this.open(q.name, (b) => { this.item(b, '手当てを受ける', 80, '体力を戻す', () => { if (!this.pay(80)) return; p.hp = p.maxHp; this.close(); }, G.money < 80 || p.hp >= p.maxHp); back(b); }); return; }
    if (q.id === 'garage') { const c = p.car; if (!c) { this.toast('車に乗って来ると直してもらえる'); return; } this.open(q.name, (b) => { this.item(b, '修理と塗り直し', 200, '車を新品に戻し、血も落とす', () => { if (!this.pay(200)) return; c.hp = c.T.hp; c.fuse = 0; c.blood = 0; c.glassBlood = false; if (c.T.cols.length > 1) c.col = pick(c.T.cols.filter((x) => x !== c.col)); this.close(); }, G.money < 200); back(b); }); return; }
    if (q.id === 'scrap') { const c = p.car; if (!c) { this.toast('盗んだ車を買い取ってくれる'); return; } const v = Math.round(c.T.val * (0.3 + 0.7 * Math.max(0, c.hp) / c.T.hp) / 10) * 10; this.open(q.name, (b) => { this.item(b, `${c.T.name}を売る`, v, '傷が少ないほど高い', () => { exitCar(); c.gone = true; G.money += v; Snd.play('cash'); this.close(); }, G.mission && G.mission.car === c); back(b); }); return; }
    if (q.id === 'depot') { this.open(q.name, (b) => { if (G.mission) this.p(b, 'いまの仕事を終えてから来てくれ。'); this.item(b, '急ぎの荷を運ぶ', '仕事', '時間内に届ける。遠いほど高い', () => { this.close(); Missions.job('drop'); }, G.mission); this.item(b, '注文の車を盗む', '仕事', '指定の車を解体屋へ運ぶ', () => { this.close(); Missions.job('order'); }, G.mission); back(b); }); }
  },
  pause() {
    this.open('メニュー', (b) => {
      const c = document.createElement('canvas'); c.id = 'bigMap'; c.width = 1140; c.height = 1140 * H / W; b.append(c); this.drawBig(c);
      this.item(b, '再開する', null, '', () => this.close());
      if (G.mission) this.item(b, '仕事をやめる', null, G.mission.def.name, () => { this.close(); Missions.fail('自分から降りた'); });
      this.item(b, '流血と切断', G.gore ? '表示する' : '表示しない', '', () => { G.gore = !G.gore; if (!G.gore) { Decals.map.clear(); G.gibs = []; G.pools = []; G.parts = []; } savePref(); this.pause(); });
      this.item(b, '音', G.sound ? 'あり' : 'なし', '', () => { G.sound = !G.sound; savePref(); this.pause(); });
      this.p(b, 'WASD 移動と運転 / マウス 狙う・撃つ / F 乗り降り / E 話す・店 / Q・ホイール・1〜6 武器 / Shift 走る / Space サイドブレーキ / H クラクション / R ラジオ / M・Esc この画面');
      this.p(b, '仕事を終えたときと、隠れ家で休んだときにセーブされます。'); this.stats(b);
    });
  },
  stats(b) { const d = document.createElement('dl'), s = G.stats; for (const [k, v] of [['殺した数', s.kills], ['壊れた車', s.cars], ['走った距離', (s.dist / 12000).toFixed(1) + ' km'], ['死んだ回数', s.deaths], ['捕まった回数', s.arrests], ['運送屋の仕事', s.jobs]]) { const a = document.createElement('dt'), e = document.createElement('dd'); a.textContent = k; e.textContent = v; d.append(a, e); } b.append(d); },
  ending() { if (G.mode !== 'play') return; this.open('雨錆の夜は終わらない', (b) => { this.p(b, '物語はここで終わりです。街には残れます。運送屋の仕事を受けても、ただ走り回ってもかまいません。'); this.stats(b); this.item(b, '街へ戻る', null, '', () => this.close()); }); },
  drawBig(c) {
    const g = c.getContext('2d'), k = c.width / W; g.drawImage(mapCv, 0, 0, c.width, c.height); g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const q of World.pois) { g.fillStyle = '#0d1016'; g.beginPath(); g.arc(q.x * k, q.y * k, 19, 0, TAU); g.fill(); g.strokeStyle = q.col; g.lineWidth = 3; g.stroke(); g.fillStyle = q.col; g.font = `900 21px ${FONT}`; g.fillText(q.icon, q.x * k, q.y * k + 1); }
    const t = Missions.target(); if (t) { g.strokeStyle = '#f2c21a'; g.lineWidth = 6; g.beginPath(); g.arc(t.x * k, t.y * k, 29, 0, TAU); g.stroke(); }
    const p = G.player.car || G.player; g.save(); g.translate(p.x * k, p.y * k); g.rotate(p.a); g.fillStyle = '#fff'; g.strokeStyle = '#0d1016'; g.lineWidth = 3; g.beginPath(); g.moveTo(21, 0); g.lineTo(-13, -13); g.lineTo(-7, 0); g.lineTo(-13, 13); g.closePath(); g.stroke(); g.fill(); g.restore();
  },
  mini() {
    const c = $('mini'), g = c.getContext('2d'), p = G.player.car || G.player, k = 0.15, w = c.width, h = c.height; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#17404e'; g.fillRect(0, 0, w, h); g.setTransform(k, 0, 0, k, w / 2 - p.x * k, h / 2 - p.y * k); g.drawImage(mapCv, 0, 0, W, H); g.setTransform(1, 0, 0, 1, 0, 0);
    const at = (o) => [(o.x - p.x) * k + w / 2, (o.y - p.y) * k + h / 2], dot = (o, r, col, edge) => { let [x, y] = at(o); if (edge) { x = clamp(x, 12, w - 12); y = clamp(y, 12, h - 12); } g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); return [x, y]; };
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 17px ${FONT}`; for (const q of World.pois) { const [x, y] = at(q); if (x < -15 || y < -15 || x > w + 15 || y > h + 15) continue; dot(q, 13, '#0d1016'); g.fillStyle = q.col; g.fillText(q.icon, x, y + 1); }
    for (const q of G.peds) if (!q.dead) { if (q.foe) dot(q, 5, '#ff5a4a'); else if (q.kind === 'cop' || q.kind === 'swat') dot(q, 4.5, '#6fa8ff'); } for (const q of G.cars) if (q.cops && !q.dead) dot(q, 7, '#6fa8ff');
    const t = Missions.target(); if (t) { const [x, y] = dot(t, 8, '#f2c21a', true); g.strokeStyle = '#0d1016'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 9, 0, TAU); g.stroke(); }
    g.save(); g.translate(w / 2, h / 2); g.rotate(p.a); g.fillStyle = '#fff'; g.strokeStyle = '#0d1016'; g.lineWidth = 3; g.beginPath(); g.moveTo(14, 0); g.lineTo(-9, -9); g.lineTo(-5, 0); g.lineTo(-9, 9); g.closePath(); g.stroke(); g.fill(); g.restore();
  },
  set(id, v) { const e = $(id); if (e.textContent !== v) e.textContent = v; },
  hud() {
    const p = G.player, c = p.car, w = WEAPONS[p.weapon]; this.set('money', yen(G.money)); this.set('wName', w.name); this.set('wAmmo', w.pack ? String(p.ammo[p.weapon] || 0) : '');
    $('hpBar').style.width = clamp(p.hp / p.maxHp * 100, 0, 100) + '%'; $('arBar').style.width = clamp(p.armor, 0, 100) + '%'; $('arRow').classList.toggle('hidden', p.armor <= 0); $('blBar').style.width = p.blood * 100 + '%';
    [...$('heat').children].forEach((e, i) => e.classList.toggle('on', i < G.heat)); $('arrestBox').classList.toggle('hidden', G.arrest < 0.05); $('arrestBar').style.width = clamp(G.arrest / 1.6 * 100, 0, 100) + '%';
    const o = Missions.text(); $('obj').classList.toggle('hidden', !o); if (o) { this.set('objA', o.a); this.set('objB', o.b); $('obj').classList.toggle('hot', !!o.hot); }
    $('speed').classList.toggle('hidden', !c); if (c) this.set('spd', String(Math.round(carSpeed(c) * 0.36)));
    const q = $('prompt'), t = G.promptT; q.classList.toggle('hidden', !t); if (t && q.dataset.t !== t[0] + t[1]) { q.dataset.t = t[0] + t[1]; const k = document.createElement('kbd'); k.textContent = Input.touch ? (t[0] === 'F' ? '乗る' : '使う') : t[0]; q.replaceChildren(k, ' ' + t[1]); }
    this.mini();
  },
};
const PREF = 'amasabi-pref-v1';
function savePref() { try { localStorage.setItem(PREF, JSON.stringify({ gore: G.gore, sound: G.sound })); } catch (e) { /* 保存できない環境では既定値のまま遊ぶ */ } }
