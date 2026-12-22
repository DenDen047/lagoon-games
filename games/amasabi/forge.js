'use strict';
/* 工房。部品を組み合わせ、色を塗って、武器と装備の見た目を作る（強さは変わらない） */
const FORGE_KEY = 'amasabi-forge-v1';
const PARTS = {
  body1: ['胴 角', 'gun', 'M-46-14H46V8H-26L-34 15H-46Z'], body2: ['胴 丸', 'gun', 'M-40-13H36Q48-13 48 0Q48 12 34 12H-40Q-50 0-40-13Z'], body3: ['胴 太', 'gun', 'M-42-20H40L50-8V16H-50V-8Z'], body4: ['胴 細', 'gun', 'M-56-8H56V7H-56Z'], body5: ['胴 斜め', 'gun', 'M-48-16H30L52 4V12H-36Z'],
  brl1: ['銃身 短', 'gun', 'M-24-5H24V5H-24Z'], brl2: ['銃身 長', 'gun', 'M-58-4H58V4H-58Z'], brl3: ['銃身 太', 'gun', 'M-36-9H36V9H-36Z'], brl4: ['銃身 二連', 'gun', 'M-46-9H46V-1H-46ZM-46 1H46V9H-46Z'], brl5: ['銃口 ラッパ', 'gun', 'M-20-5L20-16V16L-20 5Z'], sil: ['消音器', 'gun', 'M-30-8H24Q31-8 31 0Q31 8 24 8H-30Z'],
  grp1: ['握り 斜め', 'gun', 'M-8-18H12L4 20H-18Z'], grp2: ['握り 丸', 'gun', 'M-10-18H10Q14 4 4 20Q-12 24-16 12Z'], grp3: ['握り まっすぐ', 'gun', 'M-7-20H8V20H-7Z'], stk1: ['銃床 木', 'gun', 'M40-9V6L-6 10L-40 20V-12Z'], stk2: ['銃床 骨組み', 'gun', 'M40-9V-3H-26V10L40 2V8L-34 18V-9Z'],
  mag1: ['弾倉 短', 'gun', 'M-8-16H8V16H-8Z'], mag2: ['弾倉 湾曲', 'gun', 'M-10-24H8Q8 4 20 22L4 28Q-10 6-10-24Z'], drum: ['弾倉 円盤', 'gun', 'M0-21A21 21 0 1 0 .1-21ZM0-7A7 7 0 1 1-.1-7Z'], scp: ['照準器', 'gun', 'M-30-7H-18L-14-4H14L18-8H30V8H18L14 4H-14L-18 7H-30Z'], sgt: ['照星', 'gun', 'M-5 6L0-9L5 6Z'], trg: ['引き金', 'gun', 'M-14-10H14V2Q14 12 0 12Q-14 12-14 2ZM-9-6V2Q-9 7 0 7Q9 7 9 2V-6Z'], pmp: ['先台', 'gun', 'M-26-8H26V8H-26ZM-18-8V8H-14V-8ZM-6-8V8H-2V-8ZM6-8V8H10V-8Z'],
  bld1: ['刃 鉈', 'cut', 'M-50-20H44L52-12V20H-50Z'], bld2: ['刃 剣', 'cut', 'M-70-9H46L72 0L46 9H-70Z'], bld3: ['刃 曲刀', 'cut', 'M-60 8Q0-24 66-20Q30 14-60 22Z'], bld4: ['刃 のこぎり', 'cut', 'M-60-14H56V6L48 14L40 6L32 14L24 6L16 14L8 6L0 14L-8 6L-16 14L-24 6L-32 14L-40 6L-48 14L-60 6Z'], bld5: ['刃 斧', 'cut', 'M-14-14Q10-20 26-42Q44 0 26 42Q10 20-14 14Z'], hdl1: ['柄 短', 'cut', 'M-28-7H28V7H-28Q-34 0-28-7Z'], hdl2: ['柄 長', 'cut', 'M-70-5H70V5H-70Z'], grd: ['鍔', 'cut', 'M-6-24H6V24H-6Z'], ball: ['鉄球', 'cut', 'M0-18A18 18 0 1 0 .1-18ZM-24-4L-15 0L-24 4ZM24-4L15 0L24 4ZM-4-26L0-17L4-26ZM-4 26L0 17L4 26Z'], btl: ['瓶', 'cut', 'M-40-18H14Q26-18 34-8H52V8H34Q26 18 14 18H-40Q-46 0-40-18Z'], rag: ['布', 'cut', 'M-20-6Q0-16 22-4L16 2L24 8Q0 4-20 8Z'],
  sh1: ['肩当て 丸', 'wear', 'M-16 0A16 13 0 0 1 16 0A16 13 0 0 1-16 0Z'], sh2: ['肩当て とげ', 'wear', 'M-18 8L-20-8L-8 0L0-20L8 0L20-8L18 8Z'], cst: ['胸当て', 'wear', 'M-10-34H8Q20 0 8 34H-10Q0 0-10-34Z'], bck: ['背負い袋', 'wear', 'M-22-24H12Q18 0 12 24H-22Q-30 0-22-24Z'], cpe: ['マント', 'wear', 'M20-34Q6 0 20 34L-40 46Q-28 0-40-46Z'], hlm: ['兜', 'wear', 'M-24 0A25 25 0 0 1 18-18L10 0L18 18A25 25 0 0 1-24 0Z'], cap: ['帽子', 'wear', 'M-22 0A22 22 0 0 1 14-18Q36-14 36 0Q36 14 14 18A22 22 0 0 1-22 0Z'], crw: ['冠', 'wear', 'M-22-14L-10-10L0-24L10-10L22-14V14L10 10L0 24L-10 10L-22 14Z'], gog: ['ゴーグル', 'wear', 'M-7-18H7V-2H-7ZM-7 2H7V18H-7Z'], blt: ['たすき', 'wear', 'M-34-28L-26-34L34 28L26 34Z'], tal: ['しっぽ', 'wear', 'M34-6Q0-10-14-24Q-34-34-40-16Q-26-20-20-8Q-4 8 34 6Z'], ear: ['耳', 'wear', 'M-12 12L0-20L14 12Z'], hal: ['光の輪', 'wear', 'M0-30A30 30 0 1 0 .1-30ZM0-23A23 23 0 1 1-.1-23Z'],
  dot: ['丸', 'deco', 'M0-14A14 14 0 1 0 .1-14Z'], sq: ['四角', 'deco', 'M-14-14H14V14H-14Z'], tri: ['三角', 'deco', 'M-16 13L0-16L16 13Z'], bar: ['帯', 'deco', 'M-30-3H30V3H-30Z'], star: ['星', 'deco', 'M0-19L5-6L19-6L8 3L12 17L0 9L-12 17L-8 3L-19-6L-5-6Z'], hrt: ['ハート', 'deco', 'M0 17C-34-6-14-24 0-9C14-24 34-6 0 17Z'], skl: ['どくろ', 'deco', 'M-15-2A15 14 0 1 1 15-2L10 7V15H-10V7ZM-9-4V3H-3V-4ZM3-4V3H9V-4Z'], wng: ['羽', 'deco', 'M-26 14Q-20-20 30-22Q22-12 14-10Q20-6 6-2Q10 4-4 6Q-8 14-26 14Z'], hrn: ['角', 'deco', 'M-16 12Q-10-18 22-22Q2-6 8 12Z'], fng: ['牙', 'deco', 'M-7-14H7Q6 6 0 18Q-6 6-7-14Z'], gem: ['宝石', 'deco', 'M-10-12H10L18-2L0 17L-18-2Z'], blt2: ['稲妻', 'deco', 'M6-22L-14 3H-2L-7 22L15-5H3Z'], flm: ['炎', 'deco', 'M0 20C-24 12-14-6-4-22C0-8 6-12 7-18C22 2 20 16 0 20Z'], gear: ['歯車', 'deco', 'M-4-20H4L6-13L13-16L16-13L13-6L20-4V4L13 6L16 13L13 16L6 13L4 20H-4L-6 13L-13 16L-16 13L-13 6L-20 4V-4L-13-6L-16-13L-13-16L-6-13ZM0-6A6 6 0 1 1-.1-6Z'], eye: ['目', 'deco', 'M-22 0Q0-20 22 0Q0 20-22 0ZM0-7A7 7 0 1 1-.1-7Z'], chn: ['鎖', 'deco', 'M-28-6H-8V6H-28ZM-24-2V2H-12V-2ZM-10-3H10V3H-10ZM8-6H28V6H8ZM12-2V2H24V-2Z'],
};
const PPATH = {}; for (const k of Object.keys(PARTS)) PPATH[k] = new Path2D(PARTS[k][2]);
const PCOLS = ['#14171b', '#4a525c', '#9aa4ae', '#ece6d6', '#6e4527', '#b07a3e', '#e0353b', '#ff7a2f', '#f2c21a', '#5faf4c', '#1f8a83', '#35a7e0', '#3c4fb8', '#8a4fc9', '#e86aa6'];
const T_ = (k, x, y, c, r = 0, s = 1, f = 0) => ({ k, x, y, r, s, f, c });
const FBASE = {
  pistol: [T_('body1', 150, 62, '#4a525c', 0, 1.1), T_('brl1', 220, 58, '#14171b'), T_('grp1', 116, 98, '#6e4527', 0, 1.1), T_('trg', 148, 86, '#14171b')],
  shotgun: [T_('stk1', 60, 80, '#6e4527'), T_('body4', 140, 70, '#4a525c'), T_('brl2', 236, 68, '#14171b'), T_('pmp', 220, 80, '#6e4527'), T_('trg', 126, 88, '#14171b', 0, 0.8)],
  smg: [T_('body3', 150, 66, '#4a525c'), T_('brl1', 220, 62, '#14171b'), T_('grp3', 122, 102, '#14171b', 0, 0.9), T_('mag1', 170, 106, '#14171b', 0, 1.3)],
  rifle: [T_('stk1', 54, 80, '#4f5d35'), T_('body1', 130, 72, '#4a525c'), T_('brl2', 236, 66, '#14171b'), T_('mag2', 160, 104, '#14171b'), T_('grp1', 104, 100, '#4f5d35', 0, 0.8), T_('scp', 136, 48, '#14171b')],
  cleaver: [T_('hdl1', 66, 80, '#6e4527', 0, 1.3), T_('bld1', 186, 80, '#9aa4ae', 0, 1.5), T_('grd', 106, 80, '#14171b')],
  molotov: [T_('btl', 150, 80, '#5faf4c', 0, 1.4), T_('rag', 238, 78, '#ece6d6', 0, 1.2)],
  wear: [T_('sh1', 96, 52, '#4a525c'), T_('sh1', 96, 148, '#4a525c'), T_('cap', 104, 100, '#14171b', 0, 1.1)],
};
const Forge = {
  list: [], cv: new Map(),
  load() { try { const s = JSON.parse(localStorage.getItem(FORGE_KEY)); if (s) { this.list = s.list || []; G.skins = s.skins || {}; } } catch (e) { /* 読めなければ空で始める */ } },
  save() { try { localStorage.setItem(FORGE_KEY, JSON.stringify({ list: this.list, skins: G.skins })); return true; } catch (e) { return false; } },
  size: (b) => b === 'wear' ? [200, 200] : [320, 160],
  baseName: (b) => b === 'wear' ? '装備' : WEAPONS[b].name,
  paint(g, d) {
    for (const q of d.parts) { const P = PPATH[q.k]; if (!P) continue; g.save(); g.translate(q.x, q.y); g.rotate(q.r); g.scale(q.f ? -q.s : q.s, q.s); g.fillStyle = q.c; g.fill(P, 'evenodd'); g.save(); g.clip(P, 'evenodd'); g.fillStyle = 'rgba(255,255,255,0.16)'; g.fillRect(-90, -60, 180, 54); g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(-90, 6, 180, 60); g.restore(); g.strokeStyle = 'rgba(8,10,14,0.85)'; g.lineWidth = 2.4 / q.s; g.lineJoin = 'round'; g.stroke(P); g.restore(); }
    // 筆の跡は、部品の上にだけのる
    g.save(); g.globalCompositeOperation = 'source-atop'; g.lineCap = g.lineJoin = 'round'; for (const k of d.ink) { g.strokeStyle = k.c; g.lineWidth = k.w; g.beginPath(); for (let i = 0; i < k.p.length; i += 2) i ? g.lineTo(k.p[i], k.p[i + 1]) : g.moveTo(k.p[0], k.p[1]); if (k.p.length === 2) g.lineTo(k.p[0] + 0.1, k.p[1]); g.stroke(); } g.restore();
  },
  img(id) {
    if (!id) return null; let c = this.cv.get(id); if (c) return c; const d = this.list.find((q) => q.id === id); if (!d) return null;
    const [w, h] = this.size(d.base); c = document.createElement('canvas'); c.width = w; c.height = h; this.paint(c.getContext('2d'), d); this.cv.set(id, c); return c;
  },
  menu() {
    UI.open('工房', (b) => {
      UI.p(b, '部品を組み合わせて、武器と装備の見た目を作る。強さは元の武器と同じ。');
      for (const d of this.list) {
        const row = document.createElement('div'); row.className = 'fgrow'; const c = document.createElement('canvas'), im = this.img(d.id); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); row.append(c); const s = document.createElement('div'); row.append(s); b.append(row); const on = G.skins[d.base] === d.id;
        UI.item(s, on ? `使用中の${this.baseName(d.base)}` : `${this.baseName(d.base)}に使う`, on ? '外す' : null, '', () => { if (on) delete G.skins[d.base]; else G.skins[d.base] = d.id; this.save(); this.menu(); }); UI.item(s, '直す', null, '', () => this.edit(JSON.parse(JSON.stringify(d)))); UI.item(s, '捨てる', null, '', () => { this.list = this.list.filter((q) => q !== d); if (on) delete G.skins[d.base]; this.cv.delete(d.id); this.save(); this.menu(); });
      }
      if (this.list.length < 14) for (const k of Object.keys(FBASE)) UI.item(b, `新しい${this.baseName(k)}を作る`, null, k === 'wear' ? '肩当て・兜・マントなど。上から見た姿に重なる' : G.player.owned[k] ? '' : 'この武器を手に入れると使える', () => this.edit({ id: 'd' + Date.now().toString(36) + irand(0, 999), base: k, parts: JSON.parse(JSON.stringify(FBASE[k])), ink: [] })); else UI.p(b, '14 個まで作れます。新しく作るには、どれかを捨ててください。');
      UI.item(b, '戻る', null, '', () => UI.close());
    });
  },
  edit(d) {
    const [W0, H0] = this.size(d.base); let sel = d.parts.length - 1, mode = 'part', col = PCOLS[6], bw = 8, group = d.base === 'wear' ? 'wear' : d.base === 'cleaver' || d.base === 'molotov' ? 'cut' : 'gun'; const undo = []; const snap = () => { undo.push(JSON.stringify([d.parts, d.ink])); if (undo.length > 40) undo.shift(); };
    UI.open(`${this.baseName(d.base)}を作る`, (b) => {
      const el = (t, c, p = b) => { const e = document.createElement(t); if (c) e.className = c; p.append(e); return e; };
      const c = el('canvas', 'fgcv' + (d.base === 'wear' ? ' sq' : '')), K = 2; c.width = W0 * K; c.height = H0 * K; const g = c.getContext('2d'), tmp = document.createElement('canvas'); tmp.width = c.width; tmp.height = c.height; const tg = tmp.getContext('2d');
      const draw = () => {
        g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#39424f'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#424c5a'; for (let x = 0; x < W0; x += 20) for (let y = (x / 20 % 2) * 20; y < H0; y += 40) g.fillRect(x * K, y * K, 20 * K, 20 * K); g.setTransform(K, 0, 0, K, 0, 0);
        if (d.base === 'wear') { g.save(); g.translate(100, 100); g.scale(7.4, 7.4); const o = G.player; drawPerson(g, { ...o, x: 0, y: 0, a: 0, sp: 0, swing: 0, blood: 0, scale: 1, weapon: 'fist', bare: true }); g.restore(); }
        tg.setTransform(1, 0, 0, 1, 0, 0); tg.clearRect(0, 0, tmp.width, tmp.height); tg.setTransform(K, 0, 0, K, 0, 0); this.paint(tg, d); g.drawImage(tmp, 0, 0, W0, H0);
        const q = mode === 'part' && d.parts[sel]; if (q) { g.save(); g.translate(q.x, q.y); g.rotate(q.r); g.scale(q.f ? -q.s : q.s, q.s); g.setLineDash([5, 4]); g.strokeStyle = '#fff'; g.lineWidth = 2 / q.s; g.stroke(PPATH[q.k]); g.restore(); }
      };
      const pos = (e) => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W0, (e.clientY - r.top) / r.height * H0]; };
      const hit = (x, y) => { for (let i = d.parts.length - 1; i >= 0; i--) { const q = d.parts[i], dx = x - q.x, dy = y - q.y, k = Math.cos(-q.r), s = Math.sin(-q.r); let lx = (dx * k - dy * s) / q.s; const ly = (dx * s + dy * k) / q.s; if (q.f) lx = -lx; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.lineWidth = 12 / q.s; const h = g.isPointInPath(PPATH[q.k], lx, ly) || g.isPointInStroke(PPATH[q.k], lx, ly); g.restore(); if (h) return i; } return -1; };
      let drag = null; c.addEventListener('pointerdown', (e) => { e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch (x) { /* 指が離れたあと */ } const [x, y] = pos(e); snap(); if (mode === 'ink') { if (d.ink.reduce((n, k) => n + k.p.length, 0) > 6000) { UI.toast('これ以上は塗れない'); return; } drag = { c: col, w: bw, p: [Math.round(x), Math.round(y)] }; d.ink.push(drag); } else { sel = hit(x, y); if (sel >= 0) drag = { dx: d.parts[sel].x - x, dy: d.parts[sel].y - y }; } draw(); });
      c.addEventListener('pointermove', (e) => { if (!drag) return; const [x, y] = pos(e); if (mode === 'ink') { const p = drag.p, n = p.length; if (hyp(x - p[n - 2], y - p[n - 1]) > 2.5) p.push(Math.round(x), Math.round(y)); } else { d.parts[sel].x = clamp(x + drag.dx, 0, W0); d.parts[sel].y = clamp(y + drag.dy, 0, H0); } draw(); });
      const end = () => { drag = null; }; c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
      const btns = (cls, L) => { const w = el('div', cls); return L.map(([t, f]) => { const e = el('button', '', w); e.textContent = t; e.onclick = () => { f(); draw(); }; return e; }); }, cur = (f) => () => { const q = d.parts[sel]; if (!q) { UI.toast('部品を選んでから'); return; } snap(); f(q); };
      const M = btns('fgbar tabs', [['部品を組む', () => { mode = 'part'; sync(); }], ['筆で塗る', () => { mode = 'ink'; sync(); }], ['ひとつ戻す', () => { const u = undo.pop(); if (u) { [d.parts, d.ink] = JSON.parse(u); sel = Math.min(sel, d.parts.length - 1); } }]]);
      const cols = el('div', 'fgcol'); const setC = (v) => { col = v; if (mode === 'part' && d.parts[sel]) { snap(); d.parts[sel].c = v; } sync(); draw(); }; const sw = PCOLS.map((v) => { const e = el('button', '', cols); e.style.background = v; e.setAttribute('aria-label', '色 ' + v); e.onclick = () => setC(v); return [e, v]; }); const free = el('input', '', cols); free.type = 'color'; free.value = col; free.setAttribute('aria-label', '好きな色'); free.onchange = () => setC(free.value);
      btns('fgbar', [['左へ回す', cur((q) => { q.r -= Math.PI / 12; })], ['右へ回す', cur((q) => { q.r += Math.PI / 12; })], ['大きく', cur((q) => { q.s = Math.min(3, q.s * 1.15); })], ['小さく', cur((q) => { q.s = Math.max(0.3, q.s / 1.15); })], ['裏返す', cur((q) => { q.f = q.f ? 0 : 1; })], ['前へ', cur((q) => { if (sel < d.parts.length - 1) { d.parts.splice(sel, 1); d.parts.splice(++sel, 0, q); } })], ['後ろへ', cur((q) => { if (sel > 0) { d.parts.splice(sel, 1); d.parts.splice(--sel, 0, q); } })], ['複製', cur((q) => { if (d.parts.length < 40) { d.parts.push({ ...q, x: q.x + 12, y: q.y + 12 }); sel = d.parts.length - 1; } })], ['消す', cur(() => { d.parts.splice(sel, 1); sel = d.parts.length - 1; })]])[0].parentElement.id = 'fgPart';
      btns('fgbar', [['細い筆', () => { bw = 3; sync(); }], ['中くらい', () => { bw = 8; sync(); }], ['太い筆', () => { bw = 18; sync(); }], ['塗りを全部消す', () => { snap(); d.ink = []; }]])[0].parentElement.id = 'fgInk';
      const GN = { gun: '銃の部品', cut: '刃物と瓶', wear: '装備', deco: '飾り' }, tabs = btns('fgbar tabs', Object.keys(GN).map((k) => [GN[k], () => { group = k; sync(); }])), pal = el('div', 'fgpal');
      const sync = () => {
        M[0].classList.toggle('on', mode === 'part'); M[1].classList.toggle('on', mode === 'ink'); $('fgPart').classList.toggle('hidden', mode !== 'part'); $('fgInk').classList.toggle('hidden', mode !== 'ink'); pal.classList.toggle('hidden', mode !== 'part'); tabs[0].parentElement.classList.toggle('hidden', mode !== 'part'); [3, 8, 18].forEach((w, i) => $('fgInk').children[i].classList.toggle('on', bw === w));
        sw.forEach(([e, v]) => e.classList.toggle('on', v === col)); Object.keys(GN).forEach((k, i) => tabs[i].classList.toggle('on', k === group));
        pal.replaceChildren(); for (const k of Object.keys(PARTS)) if (PARTS[k][1] === group) { const e = el('button', '', pal), m = el('canvas', '', e); m.width = 104; m.height = 64; const q = m.getContext('2d'); q.translate(52, 32); q.scale(0.66, 0.66); q.fillStyle = '#ece6d6'; q.fill(PPATH[k], 'evenodd'); el('span', '', e).textContent = PARTS[k][0]; e.onclick = () => { if (d.parts.length >= 40) { UI.toast('部品は 40 個まで'); return; } snap(); d.parts.push(T_(k, W0 / 2, H0 / 2, col)); sel = d.parts.length - 1; draw(); }; }
      };
      sync(); draw();
      UI.item(b, '完成', null, 'すぐに身につける。その武器を持っていれば手元の見た目も変わる', () => { if (!d.parts.length) { UI.toast('部品がひとつもない'); return; } this.cv.delete(d.id); const i = this.list.findIndex((q) => q.id === d.id); if (i >= 0) this.list[i] = d; else this.list.push(d); G.skins[d.base] = d.id; if (!this.save()) UI.toast('この端末には保存できなかった'); this.menu(); });
      UI.item(b, '作らずに戻る', null, '', () => this.menu());
    }, 'forge');
  },
};
