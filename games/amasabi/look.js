'use strict';
/* 主人公の見た目を決める画面。髪型・体格・服装 */
const BUILDS = [['ほっそり', 0.86, 0.95], ['ふつう', 1, 1], ['がっしり', 1.14, 1.03], ['大柄', 1.24, 1.12]];
const HSTY = { short: '短髪', buzz: '刈り上げ', bob: 'ボブ', long: 'ロング', pony: 'ひとつ結び', bun: 'おだんご', twin: 'ふたつ結び', mohawk: 'モヒカン', afro: 'アフロ', bald: 'スキンヘッド' };
const HCOL = ['#17141a', '#3a261a', '#6b4426', '#b07a3e', '#e2c26a', '#8f9094', '#ece8e0', '#a32c36', '#3457a8', '#8a4fc9', '#e86aa6', '#3f8f6a'];
const FITS = {
  jacket: { n: '黒いジャケットと白シャツ', top: '#23262d', c2: '#f0ede4', scarf: '#f2c21a', pants: '#1c1f26' }, suit: { n: '紺のスーツ', top: '#2b3a5c', c2: '#e8e4da', scarf: '#a32c36', pants: '#24304c' }, rain: { n: '黄色い合羽', top: '#f2c21a', c2: '#d9a90f', hood: '#ffd43a', pants: '#20242b' },
  hoodie: { n: '灰色のパーカー', top: '#8b929a', c2: '#777e86', pants: '#34506f' }, leather: { n: '赤い革ジャン', top: '#8f2a2f', c2: '#1a1a1e', pants: '#1d2027' }, work: { n: '作業着', top: '#5c7a6a', c2: '#4b6658', scarf: '#ece6d6', pants: '#4b6658' }, kimono: { n: '藍の着流し', top: '#33507a', c2: '#ece6d6', pants: '#33507a' }, coat: { n: 'ベージュのコート', top: '#c4a67c', c2: '#ab8d64', scarf: '#5a6a3c', pants: '#2b2e36' },
};
const ME0 = { sex: 0, build: 1, skin: 0, hair: 0, hs: 'short', fit: 'jacket' };
const Look = {
  me: { ...ME0 },
  apply(p) { const m = this.me, f = FITS[m.fit] || FITS.jacket, b = BUILDS[m.build] || BUILDS[1]; Object.assign(p.look, { skin: SKINS[m.skin], hair: HCOL[m.hair], hs: m.hs, top: f.top, c2: f.c2, hood: f.hood || null, scarf: f.scarf || null, pants: f.pants, bw: b[1] * (m.sex === 1 ? 0.94 : 1), badge: 0 }); p.scale = b[2]; },
  /* 上から見た頭 */
  head(g, L) {
    const s = L.hs || 'short', C = L.hair; if (s === 'long') { g.fillStyle = C; g.beginPath(); g.ellipse(-4.4, 0, 5, 4.6, 0, 0, TAU); g.fill(); } if (s === 'pony') { g.fillStyle = C; g.beginPath(); g.ellipse(-6.4, 0, 4.4, 1.9, 0, 0, TAU); g.fill(); } if (s === 'twin') { g.fillStyle = C; g.beginPath(); g.ellipse(-2.4, 5.6, 3.4, 1.8, 0.7, 0, TAU); g.ellipse(-2.4, -5.6, 3.4, 1.8, -0.7, 0, TAU); g.fill(); } if (s === 'afro') { g.fillStyle = C; g.beginPath(); g.arc(-0.4, 0, 6.3, 0, TAU); g.fill(); g.fillStyle = L.skin; g.beginPath(); g.arc(3.2, 0, 2.6, -1.2, 1.2); g.fill(); return; }
    g.fillStyle = L.skin; g.beginPath(); g.arc(0.8, 0, 4.3, 0, TAU); g.fill(); if (s === 'bald') { g.fillStyle = 'rgba(255,255,255,0.3)'; g.beginPath(); g.arc(-0.4, -1.2, 1.3, 0, TAU); g.fill(); return; }
    g.fillStyle = C; g.beginPath(); if (s === 'mohawk') g.ellipse(-0.4, 0, 5, 1.5, 0, 0, TAU); else if (s === 'buzz') g.arc(0, 0, 3.7, 1.1, TAU - 1.1); else g.arc(0, 0, s === 'bob' ? 5 : 4.4, 0.95, TAU - 0.95); g.fill(); if (s === 'bun') { g.beginPath(); g.arc(-4.8, 0, 2.5, 0, TAU); g.fill(); }
  },
  /* 正面からの立ち姿 */
  front(g, w, h) {
    const m = this.me, f = FITS[m.fit], b = BUILDS[m.build], fem = m.sex === 1, sk = SKINS[m.skin], hc = HCOL[m.hair], S = h / 250; g.clearRect(0, 0, w, h); g.save(); g.translate(w / 2, h * 0.97); g.scale(S * (0.55 + b[1] * 0.45), S * b[2] * 0.92);
    const R = (x, y, a, c, r, col) => { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, a, c, r); g.fill(); }, sh = fem ? 27 : 33, wa = fem ? 21 : 27;
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(0, 0, 44, 8, 0, 0, TAU); g.fill();
    if (m.hs === 'long') R(-24, -232, 48, 84, 20, hc); if (m.hs === 'twin') { R(-36, -206, 14, 52, 7, hc); R(22, -206, 14, 52, 7, hc); } if (m.hs === 'pony') R(12, -214, 13, 62, 7, hc);
    R(-20, -92, 18, 86, 5, f.pants); R(2, -92, 18, 86, 5, f.pants); R(-23, -11, 22, 11, 4, '#121417'); R(1, -11, 22, 11, 4, '#121417'); if (m.fit === 'kimono') R(-23, -100, 46, 92, 4, f.top); if (m.fit === 'coat' || m.fit === 'rain') R(-wa - 3, -104, (wa + 3) * 2, 56, 6, f.top);
    R(-sh - 12, -164, 15, 74, 7, f.top); R(sh - 3, -164, 15, 74, 7, f.top); g.fillStyle = sk; g.beginPath(); g.arc(-sh - 4.5, -87, 7, 0, TAU); g.arc(sh + 4.5, -87, 7, 0, TAU); g.fill();
    g.fillStyle = f.top; g.beginPath(); g.moveTo(-sh, -160); g.quadraticCurveTo(0, -176, sh, -160); g.lineTo(wa, -118); g.lineTo(wa + (fem ? 3 : 0), -84); g.lineTo(-wa - (fem ? 3 : 0), -84); g.lineTo(-wa, -118); g.fill();
    if (['jacket', 'suit', 'leather', 'kimono'].includes(m.fit)) { g.fillStyle = f.c2; g.beginPath(); g.moveTo(-11, -168); g.lineTo(11, -168); g.lineTo(0, m.fit === 'jacket' ? -96 : -126); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, m.fit === 'jacket' ? -96 : -126); g.lineTo(0, -86); g.stroke(); if (m.fit === 'kimono') R(-wa, -112, wa * 2, 11, 2, '#8f2a2f'); } else { g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -160); g.lineTo(0, -86); g.stroke(); }
    R(-7, -180, 14, 16, 4, sk); if (f.scarf) { if (m.fit === 'suit') { g.fillStyle = f.scarf; g.beginPath(); g.moveTo(-4, -166); g.lineTo(4, -166); g.lineTo(5, -136); g.lineTo(0, -129); g.lineTo(-5, -136); g.fill(); } else { R(-17, -174, 34, 12, 6, f.scarf); R(5, -168, 11, 40, 4, f.scarf); } }
    if (f.hood) { g.fillStyle = f.hood; g.beginPath(); g.arc(0, -202, 29, 0, TAU); g.fill(); }
    if (m.hs === 'afro' && !f.hood) { g.fillStyle = hc; g.beginPath(); g.arc(0, -212, 35, 0, TAU); g.fill(); }
    g.fillStyle = sk; g.beginPath(); g.ellipse(0, -201, 20, 23, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(-20, -200, 4.5, 0, TAU); g.arc(20, -200, 4.5, 0, TAU); g.fill();
    g.fillStyle = '#1a171c'; g.beginPath(); g.ellipse(-8, -199, 2.6, 3.4, 0, 0, TAU); g.ellipse(8, -199, 2.6, 3.4, 0, 0, TAU); g.fill(); g.strokeStyle = '#1a171c'; g.lineWidth = fem ? 1.5 : 2.4; g.beginPath(); g.moveTo(-13, -207); g.lineTo(-4, -208); g.moveTo(13, -207); g.lineTo(4, -208); g.stroke(); g.lineWidth = 1.7; g.beginPath(); g.moveTo(-5, -187); g.quadraticCurveTo(1, -185, 6, -188); g.stroke();
    g.fillStyle = hc; const top = (low) => { g.beginPath(); g.moveTo(-22, low); g.quadraticCurveTo(-25, -230, 0, -230); g.quadraticCurveTo(25, -230, 22, low); g.quadraticCurveTo(17, -216, 6, -214); g.quadraticCurveTo(-8, -210, -15, -214); g.closePath(); g.fill(); };
    if (f.hood) { g.beginPath(); g.ellipse(0, -218, 17, 6, 0, 0, TAU); g.fill(); } else if (m.hs === 'buzz') { g.globalAlpha = 0.8; g.beginPath(); g.ellipse(0, -213, 20, 12, 0, Math.PI, TAU); g.fill(); g.globalAlpha = 1; } else if (m.hs === 'mohawk') R(-5, -243, 10, 32, 5, hc); else if (m.hs === 'bob') { top(-196); R(-25, -214, 10, 38, 5, hc); R(15, -214, 10, 38, 5, hc); } else if (m.hs === 'long') { top(-196); R(-25, -214, 8, 60, 4, hc); R(17, -214, 8, 60, 4, hc); } else if (m.hs !== 'bald' && m.hs !== 'afro') { top(-202); if (m.hs === 'bun') { g.beginPath(); g.arc(0, -237, 11, 0, TAU); g.fill(); } } else if (m.hs === 'afro') { g.beginPath(); g.ellipse(0, -217, 21, 9, 0, 0, TAU); g.fill(); }
    g.restore();
  },
  menu(label, done) {
    UI.open('キャラクターを作る', (b) => {
      const el = (t, c, p = b) => { const e = document.createElement(t); if (c) e.className = c; p.append(e); return e; }, wrap = el('div', 'mk'), pv = el('div', 'mkv', wrap), a = el('canvas', '', pv), c = el('canvas', '', pv), R = el('div', 'mko', wrap), m = this.me, rows = []; a.width = 360; a.height = 520; c.width = c.height = 200;
      const draw = () => { this.front(a.getContext('2d'), 360, 520); const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#4d5866'; g.fillRect(0, 0, 200, 200); const q = makePed('player', 0, 0, { a: 0, weapon: 'fist', bare: true }); this.apply(q); g.translate(100, 100); g.scale(7, 7); q.x = q.y = 0; q.a = -Math.PI / 2; drawPerson(g, q); rows.forEach((f) => f()); };
      const row = (n, L, key, col) => { el('b', '', R).textContent = n; const w = el('div', col ? 'fgcol' : 'fgbar', R); const E = L.map(([v, t]) => { const e = el('button', '', w); if (col) { e.style.background = t; e.setAttribute('aria-label', `${n} ${t}`); } else e.textContent = t; e.onclick = () => { m[key] = v; draw(); }; return [e, v]; }); rows.push(() => E.forEach(([e, v]) => e.classList.toggle('on', m[key] === v))); };
      row('性別', [[0, '男性'], [1, '女性'], [2, '決めない']], 'sex'); row('体格', BUILDS.map((q, i) => [i, q[0]]), 'build'); row('髪型', Object.entries(HSTY), 'hs'); row('髪の色', HCOL.map((q, i) => [i, q]), 'hair', true); row('肌の色', SKINS.map((q, i) => [i, q]), 'skin', true); row('服装', Object.entries(FITS).map(([k, q]) => [k, q.n]), 'fit');
      UI.item(b, 'おまかせ', null, '', () => { Object.assign(m, { sex: irand(0, 2), build: irand(0, 3), hs: pick(Object.keys(HSTY)), hair: irand(0, HCOL.length - 1), skin: irand(0, SKINS.length - 1), fit: pick(Object.keys(FITS)) }); draw(); }); const go = UI.item(b, label, null, '', done); go.id = 'mkGo'; draw();
    }, 'forge');
  },
};
/* 電話。通報・救急・自首 */
const Phone = {
  prank: 0,
  crook() { const p = G.player; let k = null, m = 720; for (const q of G.peds) if (!q.dead && !q.cuffed && !q.gone && (q.wanted || (q.crook && q.crook.n)) && distTo(q, p) < m) { m = distTo(q, p); k = q; } return k; },
  report(k) { k.wanted = true; k.duty = false; k.tip = true; k.wt = Math.max(5, k.wt || 0); k.dsT = 0; Crims.dispatch(k); Snd.play('click'); UI.toast('警察「通報ありがとうございます。すぐ向かいます」', 4000); },
  menu() {
    if (G.jail || G.room) { UI.toast('ここでは電話できない'); if (G.mode === 'menu') UI.close(); return; } const p = G.player, k = this.crook(), hurt = G.peds.filter((q) => q.st === 'crawl' && !q.dead && !q.patient && distTo(q, p) < 500);
    UI.open('電話', (b) => {
      UI.item(b, '警察に通報する', null, k ? '近くで事件を起こした人物を知らせる。捕まれば謝礼 ¥60' : '近くに犯人は見当たらない', () => { UI.close(); this.report(k); }, !k);
      UI.item(b, '救急車を呼ぶ', null, hurt.length ? `近くにけが人が ${hurt.length} 人いる` : '近くにけが人はいない', () => { UI.close(); hurt.forEach((q) => { q.patient = true; q.help = G.t + rand(6, 10); }); UI.toast('救急「けが人を動かさずに待っていてください」', 4000); }, !hurt.length);
      UI.item(b, 'いたずら電話をかける', null, '', () => { UI.close(); this.prank++; if (this.prank < 2) UI.toast('警察「いたずらですか？　次は罪になりますよ」', 4000); else { this.prank = 0; UI.toast('警察「そこを動かないでください」'); addHeat(1); } });
      UI.item(b, '自首する', null, 'その場で迎えのパトカーを呼ぶ。刑期は半分になる', () => { UI.close(); if (p.train) { UI.toast('電車を降りてから'); return; } G.surrender = true; startEscort(); }); UI.item(b, '切る', null, '', () => UI.close());
    });
  },
  update() { for (const q of G.peds) if (q.help && G.t > q.help && !q.dead) { q.help = 0; q.patient = false; q.hp = q.maxHp; q.wound = 0; q.st = 'walk'; q.wn = undefined; UI.toast('救急隊の手当てで助かった'); } },
};
/* 地図で行き先を決める */
const HINT = { apart: '宇宙人の子供が隠れているらしい', ruin: '魔法陣とゾンビ。火炎瓶があると楽', police: '警官になれる。自首もできる', work: 'タクシー運転手・救急隊員・漁師・農家になれる', gun: '武器と弾と防弾着', mart: '食べ物・薬・解錠具', food: '食べ物。魚も買い取る', pawn: '盗品と貴重品を買い取る', dealer: '車を買う', garage: '車の修理', scrap: '車を売る', bath: '血と手配を落とす', clinic: '手当て', depot: '運ぶ仕事', farm: '収穫の仕事', fish: '釣り', house: '忍び込める', home: '休む・着替える・工房', tea: '梶のいる茶屋' };
const Way = {
  menu() { const p = G.room ? G.out : G.player.car || G.player, seen = new Set(), L = World.pois.filter((q) => HINT[q.id]).sort((a, b) => distTo(a, p) - distTo(b, p)).filter((q) => !seen.has(q.id) && seen.add(q.id)); L.sort((a, b) => (b.id === 'police') - (a.id === 'police') || (b.id === 'work') - (a.id === 'work')); UI.open('行き先を選ぶ', (b) => { UI.p(b, 'いちばん近い場所へ矢印を出す。地図を押して好きな場所を選ぶこともできる。'); if (G.way) UI.item(b, '行き先を消す', null, '', () => { G.way = null; UI.close(); }); for (const q of L) UI.item(b, `${q.icon}　${q.name}`, `${Math.round(distTo(q, p) / 12)} m`, HINT[q.id], () => this.set(q, q.name)); UI.item(b, '戻る', null, '', () => UI.pause()); }); },
  set(q, name) { G.way = { x: q.x, y: q.y, name }; UI.close(); UI.toast(`水色の矢印が「${name}」を指す`, 3500); },
  target() { const w = G.way, p = G.player.car || G.player; if (!w) return null; if (distTo(w, p) < 60) { G.way = null; UI.toast(`「${w.name}」に着いた`); return null; } return { x: w.x, y: w.y, col: '#6fd0ff' }; },
};
