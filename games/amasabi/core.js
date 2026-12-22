'use strict';
/* 共通の道具・ゲームの状態・入力 */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const irand = (a, b) => Math.floor(rand(a, b + 1));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const chance = (p) => Math.random() < p;
const hyp = (x, y) => Math.sqrt(x * x + y * y);
const distTo = (a, b) => hyp(a.x - b.x, a.y - b.y);
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
function makeRng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const yen = (n) => '¥' + Math.floor(n).toLocaleString('ja-JP');
const $ = (id) => document.getElementById(id);

const G = {
  mode: 'title',            // title / play / talk / menu / dead
  t: 0, gore: true, sound: true,
  peds: [], cars: [], bullets: [], gibs: [], parts: [], fires: [], pools: [], pickups: [], marks: [],
  player: null, cam: { x: 0, y: 0, z: 1.4 }, shake: 0, hurt: 0,
  money: 300, story: 0, heat: 0, heatPts: 0, unseen: 0, arrest: 0,
  stats: { kills: 0, cars: 0, dist: 0, deaths: 0, arrests: 0, jobs: 0 },
  mission: null, deadT: 0,
  sta: 100, focus: 100, ts: 1, slow: false, aimed: 0, defy: 0, lastSeen: null, room: null, out: null, act: null, fish: null, car: null, hold: [], crew: [], job: 'none', skins: {}, way: null, surrender: false, odd: { baby: false, friend: false, book: false, magic: false }, mp: 100, movie: null, ufo: null, abd: [], bolts: [], jail: null, esc: null, record: 0, since: 0, baseT: 0,
};

const Input = {
  keys: new Set(), hit: new Set(), mx: 0, my: 0, down: false, aimBtn: false, wheel: 0,
  touch: false, move: { x: 0, y: 0 }, aim: { x: 0, y: 0, on: false }, brake: false,
  pressed(c) { return this.hit.has(c); },
  axis() {
    const k = this.keys;
    let x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    let y = (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0);
    if (this.touch && hyp(this.move.x, this.move.y) > 0.15) { x = this.move.x; y = this.move.y; }
    const l = hyp(x, y);
    return l > 1 ? { x: x / l, y: y / l } : { x, y };
  },
};
addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
  if (!e.repeat) Input.hit.add(e.code);
  Input.keys.add(e.code);
});
addEventListener('keyup', (e) => Input.keys.delete(e.code));
addEventListener('blur', () => { Input.keys.clear(); Input.down = false; Input.aimBtn = false; });

const SAVE_KEY = 'amasabi-save-v1';
function saveGame() {
  const p = G.player;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ money: G.money, story: G.story, stats: G.stats, ammo: p.ammo, owned: p.owned, armor: p.armor, record: G.record, since: G.since, bag: p.bag, car: G.car, job: G.job, crew: Crew.pack(), sky: Sky.save(), me: Look.me, odd: G.odd }));
  } catch (e) { return false; }
  return true;
}
function loadGame() { try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { return null; } }
