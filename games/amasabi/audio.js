'use strict';
/* 音はすべてその場で合成する */
const Snd = (() => {
  let ac = null, master, noise, eng, engG, sir, sirG, rainG, music, station = 0, step = 0, nextT = 0;
  const STN = ['ラジオ切', '港FM 深夜便', '千鳥足ラジオ'];
  function init() {
    if (ac) { ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC(); master = ac.createGain(); master.gain.value = 0.5;
    const comp = ac.createDynamicsCompressor(); master.connect(comp).connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const loop = (type, f, g) => { const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; const gn = ac.createGain(); gn.gain.value = g; s.connect(fl).connect(gn).connect(master); s.start(); return gn; };
    rainG = loop('highpass', 2600, 0.03); loop('lowpass', 220, 0.05);
    const osc = (type, f, cut) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = cut; const g = ac.createGain(); g.gain.value = 0; o.connect(fl).connect(g).connect(master); o.start(); return [o, g]; };
    [eng, engG] = osc('sawtooth', 50, 420); [sir, sirG] = osc('triangle', 700, 1800);
    music = ac.createGain(); music.gain.value = 0.35; music.connect(master);
  }
  const env = (g, t, v, d) => { g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0005, t + d); };
  function nz(v, d, type, f0, f1, t = ac.currentTime, out = master) {
    const s = ac.createBufferSource(); s.buffer = noise; const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + d);
    const g = ac.createGain(); env(g, t, v, d); s.connect(fl).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + d);
  }
  function tone(v, d, type, f0, f1, t = ac.currentTime, out = master) {
    const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d);
    const g = ac.createGain(); env(g, t, v, d); o.connect(g).connect(out); o.start(t); o.stop(t + d);
  }
  const FX = {
    pistol: (v) => { nz(0.7 * v, 0.16, 'lowpass', 5200, 300); tone(0.4 * v, 0.09, 'square', 190, 50); },
    shotgun: (v) => { nz(1.1 * v, 0.34, 'lowpass', 3800, 160); tone(0.7 * v, 0.18, 'sine', 130, 35); },
    smg: (v) => { nz(0.5 * v, 0.09, 'lowpass', 6000, 600); tone(0.25 * v, 0.05, 'square', 240, 80); },
    ray: (v) => { tone(0.3 * v, 0.16, 'sawtooth', 1700, 240); tone(0.2 * v, 0.12, 'sine', 2600, 700); }, magic: (v) => { [392, 523, 659, 988].forEach((f, i) => tone(0.14 * v, 0.4, 'sine', f, f * 1.5, ac.currentTime + i * 0.05)); nz(0.2 * v, 0.4, 'bandpass', 700, 3400); }, ufo: (v) => { for (let i = 0; i < 6; i++) tone(0.16 * v, 0.2, 'sine', i % 2 ? 880 : 520, i % 2 ? 520 : 880, ac.currentTime + i * 0.17); },
    swing: (v) => nz(0.25 * v, 0.14, 'bandpass', 900, 2600),
    thud: (v) => { tone(0.6 * v, 0.12, 'sine', 130, 45); nz(0.2 * v, 0.07, 'lowpass', 900, 200); },
    splat: (v) => { nz(0.65 * v, 0.2, 'lowpass', 1500, 170); nz(0.3 * v, 0.1, 'bandpass', 500, 1500); tone(0.4 * v, 0.14, 'sine', 95, 40); },
    crash: (v) => { nz(0.8 * v, 0.3, 'bandpass', 2400, 300); tone(0.5 * v, 0.2, 'square', 110, 40); },
    boom: (v) => { nz(1.5 * v, 1.1, 'lowpass', 1900, 45); tone(1.2 * v, 0.7, 'sine', 85, 24); },
    glass: (v) => { nz(0.4 * v, 0.22, 'highpass', 5000, 7000); },
    scream: (v) => { const f = rand(420, 760); tone(0.16 * v, 0.45, 'sawtooth', f, f * 0.5); },
    cash: (v) => { tone(0.18 * v, 0.08, 'square', 880, 890); tone(0.18 * v, 0.2, 'square', 1320, 1330, ac.currentTime + 0.07); },
    click: (v) => tone(0.15 * v, 0.04, 'square', 500, 300),
    horn: (v) => { tone(0.2 * v, 0.4, 'square', 392, 390); tone(0.2 * v, 0.4, 'square', 494, 492); },
    alert: (v) => { tone(0.25 * v, 0.2, 'sawtooth', 300, 620); },
    splash: (v) => nz(0.9 * v, 0.7, 'lowpass', 1300, 200),
    win: (v) => [262, 311, 392, 523].forEach((f, i) => tone(0.2 * v, 0.5, 'triangle', f, f, ac.currentTime + i * 0.13)),
    fail: (v) => [220, 185, 147].forEach((f, i) => tone(0.25 * v, 0.7, 'sawtooth', f, f * 0.97, ac.currentTime + i * 0.25)),
  };
  function play(n, x, y) {
    if (!ac || !G.sound) return; let v = 1;
    if (x !== undefined) { v = 1 - hyp(x - G.cam.x, y - G.cam.y) / 900; if (v <= 0.02) return; }
    FX[n](v * v);
  }
  /* ラジオの曲。短調の五音から小節ごとに組み立てる */
  const SC = [0, 3, 5, 7, 10], hz = (n) => 55 * Math.pow(2, n / 12);
  let bass = [], lead = [];
  function musicTick() {
    const slow = station === 1, dt = slow ? 0.19 : 0.105;
    if (nextT < ac.currentTime) nextT = ac.currentTime + 0.05;
    while (nextT < ac.currentTime + 0.25) {
      const s = step % 16;
      if (step % 64 === 0) { bass = Array.from({ length: 16 }, (_, i) => i % (slow ? 4 : 2) === 0 || chance(0.2) ? pick(SC) : null); lead = Array.from({ length: 16 }, () => chance(slow ? 0.22 : 0.4) ? pick(SC) + 24 : null); }
      const sh = [0, 0, -4, -2][Math.floor(step / 16) % 4];
      if (slow ? s === 0 || s === 7 || s === 10 : s % 4 === 0) tone(0.9, 0.2, 'sine', 120, 38, nextT, music);
      if (s % 8 === 4) nz(0.5, 0.15, 'highpass', 1500, 3000, nextT, music);
      if (s % 2 === 0) nz(0.14, 0.04, 'highpass', 8000, 9000, nextT, music);
      if (bass[s] !== null) tone(0.5, dt * 1.8, slow ? 'triangle' : 'sawtooth', hz(bass[s] + sh), hz(bass[s] + sh), nextT, music);
      if (lead[s] !== null) tone(0.16, dt * (slow ? 5 : 1.5), slow ? 'sine' : 'square', hz(lead[s] + sh), hz(lead[s] + sh), nextT, music);
      nextT += dt; step++;
    }
  }
  function update() {
    if (!ac) return;
    const on = G.sound && G.mode !== 'menu', p = G.player, c = p && p.car, t = ac.currentTime;
    master.gain.setTargetAtTime(G.sound ? 0.5 : 0, t, 0.05);
    const sp = c ? hyp(c.vx, c.vy) : 0;
    engG.gain.setTargetAtTime(on && c && !c.dead ? 0.09 : 0, t, 0.08); eng.frequency.setTargetAtTime(42 + (sp % 170) * 0.42 + sp * 0.1, t, 0.05);
    let near = 1e9; for (const k of G.cars) if (k.siren && !k.dead) near = Math.min(near, distTo(k, G.cam));
    sirG.gain.setTargetAtTime(on && near < 900 ? 0.1 * (1 - near / 900) : 0, t, 0.1); sir.frequency.setTargetAtTime(Math.floor(G.t * 1.7) % 2 ? 610 : 820, t, 0.03);
    rainG.gain.setTargetAtTime((c || G.room ? 0.015 : 0.035) * Math.min(1.5, Sky.rain), t, 0.2);
    if (station && on && c) musicTick();
  }
  return { init, play, update, nextStation() { station = (station + 1) % 3; step = 0; return STN[station]; } };
})();
