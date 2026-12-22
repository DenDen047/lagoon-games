'use strict';
/* 画面の表示。会話・店・地図・メニュー */
const UI = {
  toast(t, ms = 2600) { if (G.mode === 'title') return; const b = $('toasts'); if (b.lastChild && b.lastChild.textContent === t) return; const e = document.createElement('div'); e.textContent = t; b.append(e); while (b.children.length > 3) b.firstChild.remove(); setTimeout(() => e.remove(), ms); },
  banner(a, b, bad) { const e = $('banner'); e.children[0].textContent = a; e.children[1].textContent = b || ''; e.className = bad ? 'on bad' : 'on'; clearTimeout(this.bT); this.bT = setTimeout(() => { e.className = bad ? 'bad' : ''; }, 2800); },
  talk(lines, done) { G.mode = 'talk'; this.tk = { lines, i: 0, done }; $('talk').classList.remove('hidden'); document.body.classList.remove('play'); this.showLine(); },
  showLine() { const [n, t] = this.tk.lines[this.tk.i]; $('tkName').textContent = n; $('tkText').textContent = t; },
  advance() { if (G.mode !== 'talk') return; Snd.play('click'); if (++this.tk.i < this.tk.lines.length) { this.showLine(); return; } $('talk').classList.add('hidden'); this.resume(); this.tk.done(); },
  resume() { G.mode = 'play'; Input.hit.clear(); Input.down = false; Input.aimBtn = false; document.body.classList.add('play'); },
  open(title, build, cls) { $('modal').className = cls || ''; G.mode = 'menu'; document.body.classList.remove('play'); $('mdT').textContent = title; const b = $('mdB'); b.replaceChildren(); build(b); $('modal').classList.remove('hidden'); const f = b.querySelector('button:not(:disabled)'); if (f) f.focus({ preventScroll: true }); },
  close() { $('modal').classList.add('hidden'); this.resume(); },
  p(b, t) { const e = document.createElement('p'); e.textContent = t; b.append(e); },
  item(b, name, price, sub, fn, off) { const e = document.createElement('button'); e.className = 'item'; const l = document.createElement('span'); l.textContent = name; if (sub) { const s = document.createElement('small'); s.textContent = sub; l.append(s); } e.append(l); if (price !== null) { const m = document.createElement('em'); m.textContent = typeof price === 'number' ? yen(price) : price; e.append(m); } e.disabled = !!off; e.onclick = fn; b.append(e); return e; },
  pay(n) { if (G.money < n) return false; G.money -= n; Snd.play('cash'); return true; },

  usePoi(q) {
    const p = G.player, m = Missions.avail();
    if (m && poiOf(m.at) === q) { if (p.car) { this.toast('車から降りて話す'); return; } if (G.heat > 0) { this.toast('警察に追われたままでは話せない'); return; } Missions.begin(m); return; }
    if (Shop.poi(q)) return;
    const back = (b) => this.item(b, '店を出る', null, '', () => this.close());
    if (q.id === 'tea') { this.toast(G.story >= STORY.length ? '灯りは消えたままだ' : '梶は留守のようだ'); return; }
    if (q.id === 'jailer') { if (!G.jail) return; const c = 500 + G.record * 250; this.open(q.name, (b) => { this.p(b, `残りの刑期は ${Math.ceil(G.jail.t)} 秒。所持金は ${yen(G.money)}。`); this.item(b, '保釈金を払って出る', c, '捕まるたびに高くなる', () => { if (!this.pay(c)) return; this.close(); leaveJail('保釈'); }, G.money < c); this.item(b, '庭へ戻る', null, '', () => this.close()); }); return; }
    if (q.id === 'home') { this.open('隠れ家', (b) => { this.item(b, '着替える・髪型を変える', null, '', () => Look.menu('これにする', () => { Jobs.dress(); saveGame(); UI.close(); })); this.item(b, '次の季節まで過ごす', SEASONS[(Sky.season + 1) % 4], '数日ぶんの時間を進める', () => { const s = Sky.season; do Sky.skip(24); while (Sky.season === s); Sky.hour = 8; Sky.tick(99); p.hp = p.maxHp; this.close(); saveGame(); this.toast(Sky.label(), 4000); }, G.heat > 0); this.item(b, Sky.n > 0.5 ? '朝まで寝る' : '夜まで休む', null, '体力を戻してセーブする', () => { const h = Sky.hour; Sky.skip(Sky.n > 0.5 ? (h > 12 ? 31 - h : 7 - h) : Math.max(0.5, 20 - h)); p.hp = p.maxHp; const ok = saveGame(); this.close(); this.toast(ok ? '休んだ。セーブした' : '休んだが、セーブできなかった'); }, G.heat > 0); if (G.heat > 0) this.p(b, '警察を振り切るまで休めない。'); if (G.car) this.item(b, `自分の${CARS[G.car.type].name}を呼ぶ`, null, '前の道に用意する', () => { const n = nearLane(p, 0, 420); this.close(); if (!n) return; G.cars = G.cars.filter((c) => c === p.car || c.jobCar || (!c.mine && hyp(c.x - n.x, c.y - n.y) > 70)); spawnCar(G.car.type, n.x, n.y, n.a, { col: G.car.col, mine: true, keep: true }); this.toast('前の道に停めた'); }); this.item(b, '工房', null, '武器と装備の見た目を作る', () => Forge.menu()); back(b); }); return; }
    if (q.id === 'bath') { const seen = G.unseen < 3 && G.heat > 0; this.open(q.name, (b) => { this.p(b, '湯船がすぐ赤くなる。番台は何も言わない。'); this.item(b, 'ひと風呂浴びる', 120, '返り血を落とし、体力を戻し、手配を消す', () => { if (!this.pay(120)) return; p.blood = 0; p.foot = 0; p.hp = p.maxHp; setHeat(0); this.close(); this.toast('さっぱりした。誰も気づかない'); }, G.money < 120 || seen); if (seen) this.p(b, '警官に見られている。先に振り切ること。'); back(b); }); return; }
    if (q.id === 'clinic') { this.open(q.name, (b) => { this.item(b, '手当てを受ける', 80, '体力を戻す', () => { if (!this.pay(80)) return; p.hp = p.maxHp; this.close(); }, G.money < 80 || p.hp >= p.maxHp); back(b); }); return; }
    if (q.id === 'garage') { const c = p.car; if (!c) { this.toast('車に乗って来ると直してもらえる'); return; } this.open(q.name, (b) => { this.item(b, '修理と塗り直し', 200, '車を新品に戻し、血も落とす', () => { if (!this.pay(200)) return; c.hp = c.T.hp; c.fuse = 0; c.blood = 0; c.glassBlood = false; if (c.T.cols.length > 1) c.col = pick(c.T.cols.filter((x) => x !== c.col)); this.close(); }, G.money < 200); back(b); }); return; }
    if (q.id === 'scrap') { const c = p.car; if (!c) { this.toast('盗んだ車を買い取ってくれる'); return; } const v = Math.round(c.T.val * (0.3 + 0.7 * Math.max(0, c.hp) / c.T.hp) / 10) * 10; this.open(q.name, (b) => { this.item(b, `${c.T.name}を売る`, v, '傷が少ないほど高い', () => { exitCar(); c.gone = true; G.money += v; Snd.play('cash'); this.close(); }, G.mission && G.mission.car === c); back(b); }); return; }
    if (q.id === 'depot') { this.open(q.name, (b) => { if (G.mission) this.p(b, 'いまの仕事を終えてから来てくれ。'); this.item(b, '急ぎの荷を運ぶ', '仕事', '時間内に届ける。遠いほど高い', () => { this.close(); Missions.job('drop'); }, G.mission); this.item(b, '注文の車を盗む', '仕事', '指定の車を解体屋へ運ぶ', () => { this.close(); Missions.job('order'); }, G.mission); back(b); }); }
  },
  pause() {
    this.open('メニュー', (b) => {
      const c = document.createElement('canvas'); c.id = 'bigMap'; c.width = 1140; c.height = Math.round(1140 * MV.h / MV.w); b.append(c); this.drawBig(c); c.onclick = (e) => { const r = c.getBoundingClientRect(), x = MV.x + (e.clientX - r.left) / r.width * MV.w, y = MV.y + (e.clientY - r.top) / r.height * MV.h; let n = null, m = 260; for (const q of World.pois) if (hyp(q.x - x, q.y - y) < m) { m = hyp(q.x - x, q.y - y); n = q; } Way.set(n || { x: clamp(x, 0, W), y }, n ? n.name : '地図の印'); };
      this.item(b, '再開する', null, '', () => this.close()); this.item(b, '持ち物', null, '食べる・薬を使う', () => Shop.bagMenu()); this.item(b, '行き先を選ぶ', null, '警察署・店・仕事場などへ矢印を出す', () => Way.menu()); this.item(b, '職業', JOBS[G.job].n, '警官は警察署（警）、ほかは職業紹介所（職）でなれる', () => Way.menu()); if (G.odd.magic || G.odd.friend) this.p(b, [G.odd.friend && '宇宙人：追われて数秒すると円盤が助けに来る', G.odd.magic && '魔法：武器の切り替えで火球・雷・氷を選ぶ'].filter(Boolean).join('　')); this.item(b, '電話', null, '通報・救急車・自首', () => Phone.menu()); this.item(b, '工房', null, '部品と色で、武器と装備の見た目を作る', () => Forge.menu());
      if (G.mission) this.item(b, '仕事をやめる', null, G.mission.def.name, () => { this.close(); Missions.fail('自分から降りた'); });
      this.item(b, '流血と切断', G.gore ? '表示する' : '表示しない', '', () => { G.gore = !G.gore; if (!G.gore) { Decals.map.clear(); G.gibs = []; G.pools = []; G.parts = []; } savePref(); this.pause(); });
      this.item(b, '音', G.sound ? 'あり' : 'なし', '', () => { G.sound = !G.sound; savePref(); this.pause(); });
      this.p(b, 'WASD 移動と運転 / 左クリック 攻撃 / 右クリックを押し続ける 狙う（スローモーション） / F 車と船の乗り降り / E 話す・店・電車・手錠 / G する・戻す / I 持ち物 / P 電話 / Q・ホイール・1〜7 武器 / Shift 走る / Space サイドブレーキ / H クラクション / R ラジオ / M・Esc この画面');
      this.p(b, '仕事を終えたときと、隠れ家で休んだときにセーブされます。'); this.stats(b);
    });
  },
  stats(b) { const d = document.createElement('dl'), s = G.stats; for (const [k, v] of [['殺した数', s.kills], ['壊れた車', s.cars], ['走った距離', (s.dist / 12000).toFixed(1) + ' km'], ['死んだ回数', s.deaths], ['捕まった回数', s.arrests], ['運送屋の仕事', s.jobs], ['逮捕した数', s.busts || 0]]) { const a = document.createElement('dt'), e = document.createElement('dd'); a.textContent = k; e.textContent = v; d.append(a, e); } b.append(d); },
  ending() { if (G.mode !== 'play') return; this.open('雨錆の夜は終わらない', (b) => { this.p(b, '物語はここで終わりです。街には残れます。運送屋の仕事を受けても、ただ走り回ってもかまいません。'); this.stats(b); this.item(b, '街へ戻る', null, '', () => this.close()); }); },
  drawBig(c) {
    const g = c.getContext('2d'), k = c.width / MV.w, X = (x) => (x - MV.x) * k, Y = (y) => (y - MV.y) * k; g.drawImage(mapCv, 0, 0, c.width, c.height); g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const q of [...World.pois, ...World.labels]) { g.fillStyle = '#0d1016'; g.beginPath(); g.arc(X(q.x), Y(q.y), 16, 0, TAU); g.fill(); g.strokeStyle = q.col; g.lineWidth = 3; g.stroke(); g.fillStyle = q.col; g.font = `900 18px ${FONT}`; g.fillText(q.icon, X(q.x), Y(q.y) + 1); }
    const t = Missions.target(); if (t) { g.strokeStyle = '#f2c21a'; g.lineWidth = 6; g.beginPath(); g.arc(X(t.x), Y(t.y), 25, 0, TAU); g.stroke(); }
    const p = G.room ? G.out : G.player.car || G.player; g.save(); g.translate(X(p.x), Y(p.y)); g.rotate(p.a || 0); g.fillStyle = '#fff'; g.strokeStyle = '#0d1016'; g.lineWidth = 3; g.beginPath(); g.moveTo(21, 0); g.lineTo(-13, -13); g.lineTo(-7, 0); g.lineTo(-13, 13); g.closePath(); g.stroke(); g.fill(); g.restore();
  },
  mini() {
    const c = $('mini'), g = c.getContext('2d'), p = G.room ? G.out : G.player.car || G.player, k = 0.15, w = c.width, h = c.height; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#17404e'; g.fillRect(0, 0, w, h); g.setTransform(k, 0, 0, k, w / 2 - p.x * k, h / 2 - p.y * k); g.drawImage(mapCv, MV.x, MV.y, MV.w, MV.h); g.setTransform(1, 0, 0, 1, 0, 0);
    const at = (o) => [(o.x - p.x) * k + w / 2, (o.y - p.y) * k + h / 2], dot = (o, r, col, edge) => { let [x, y] = at(o); if (edge) { x = clamp(x, 12, w - 12); y = clamp(y, 12, h - 12); } g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); return [x, y]; };
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 17px ${FONT}`; for (const q of [...World.pois, ...World.labels]) { const [x, y] = at(q); if (x < -15 || y < -15 || x > w + 15 || y > h + 15) continue; dot(q, 13, '#0d1016'); g.fillStyle = q.col; g.fillText(q.icon, x, y + 1); }
    for (const q of G.peds) if (!q.dead) { if (q.ally) dot(q, 5.5, '#7dff6a'); else if (q.foe) dot(q, 5, '#ff5a4a'); else if (q.wanted && !q.cuffed) dot(q, 5.5, '#ff9a3a'); else if (isLaw(q)) dot(q, 4.5, '#6fa8ff'); } for (const q of G.cars) if (q.cops && !q.dead) dot(q, 7, '#6fa8ff');
    const t = Missions.target(); if (t) { const [x, y] = dot(t, 8, '#f2c21a', true); g.strokeStyle = '#0d1016'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 9, 0, TAU); g.stroke(); }
    g.save(); g.translate(w / 2, h / 2); g.rotate(p.a || 0); g.fillStyle = '#fff'; g.strokeStyle = '#0d1016'; g.lineWidth = 3; g.beginPath(); g.moveTo(14, 0); g.lineTo(-9, -9); g.lineTo(-5, 0); g.lineTo(-9, 9); g.closePath(); g.stroke(); g.fill(); g.restore();
  },
  set(id, v) { const e = $(id); if (e.textContent !== v) e.textContent = v; },
  hud() {
    const p = G.player, c = p.car, w = WEAPONS[p.weapon]; this.set('money', yen(G.money)); this.set('sky', Sky.label()); this.set('wName', w.name); const sk = Forge.img(G.skins[p.weapon]), wi = $('wImg'), key = sk ? G.skins[p.weapon] : ''; wi.classList.toggle('hidden', !sk); if (sk && wi.dataset.k !== key) { wi.dataset.k = key; const g = wi.getContext('2d'); g.clearRect(0, 0, 160, 80); g.drawImage(sk, 0, 0, 160, 80); } const st = p.car || p.train ? '滑る' : '盗む'; if ($('btnG').textContent !== st) $('btnG').textContent = st; this.set('wAmmo', w.pack ? String(p.ammo[p.weapon] || 0) : w.ray ? '∞' : w.magic ? `魔力 ${Math.floor(G.mp)}` : '');
    this.set('hpN', String(Math.max(0, Math.ceil(p.hp)))); this.set('stN', String(Math.round(G.sta))); $('staBar').style.width = G.sta + '%'; $('staBar').style.opacity = G.tired ? 0.45 : 1; $('foBar').style.width = G.focus + '%'; document.body.classList.toggle('slow', G.slow);
    $('hpBar').style.width = clamp(p.hp / p.maxHp * 100, 0, 100) + '%'; $('arBar').style.width = clamp(p.armor, 0, 100) + '%'; $('arRow').classList.toggle('hidden', p.armor <= 0); $('blBar').style.width = p.blood * 100 + '%';
    [...$('heat').children].forEach((e, i) => e.classList.toggle('on', i < G.heat)); const am = G.aimed > 0 && G.heat === 2; $('arrestBox').classList.toggle('hidden', G.arrest < 0.05 && !am); this.set('arrestT', am ? '銃を向けられている。止まれば逮捕、動けば撃たれる' : '捕まりそうだ。離れろ'); $('arrestBar').style.width = clamp(G.arrest / 1.6 * 100, 0, 100) + '%';
    const o = G.jail ? { a: '服役中', b: `出所まで ${Math.floor(Math.max(0, G.jail.t) / 60)}:${String(Math.floor(Math.max(0, G.jail.t) % 60)).padStart(2, '0')}` } : G.mode === 'escort' ? { a: '連行中', b: Input.touch ? '画面を押すと飛ばせる' : 'Space で飛ばす' } : Missions.text(); $('obj').classList.toggle('hidden', !o); if (o) { this.set('objA', o.a); this.set('objB', o.b); $('obj').classList.toggle('hot', !!o.hot); }
    $('speed').classList.toggle('hidden', !c); if (c) this.set('spd', String(Math.round(carSpeed(c) * 0.36)));
    const q = $('prompt'), t = G.mode === 'play' && G.promptT; q.classList.toggle('hidden', !t); if (t && q.dataset.t !== String(t)) { q.dataset.t = String(t); q.replaceChildren(...t.flatMap(([a, b], i) => { const k = document.createElement('kbd'); const s = document.createElement('button'); s.className = 'pr'; k.textContent = Input.touch ? (a === 'F' ? '乗る' : a === 'G' ? '盗む' : a === 'P' ? '電話' : '使う') : a; s.append(k, ' ' + b); s.addEventListener('pointerdown', (e) => { e.preventDefault(); Input.hit.add('Key' + a); }); return [s]; })); }
    this.mini();
  },
};
const PREF = 'amasabi-pref-v1';
function savePref() { try { localStorage.setItem(PREF, JSON.stringify({ gore: G.gore, sound: G.sound })); } catch (e) { /* 保存できない環境では既定値のまま遊ぶ */ } }
