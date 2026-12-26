'use strict';
// 소리: 녹음한 파일 없이 그 자리에서 만든다. 첫 손짓에 켜지고(P.wake), 창을 가리면 멈춘다
{
const NB = new WeakMap(), MAXV = 14;
const noiseOf = c => { let b = NB.get(c); if (!b) { b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; NB.set(c, b); } return b; };
// 소리 하나를 그리는 붓. 두 가지면 된다: n 거르는 잡음, o 떨리는 음. 끝나는 시각을 end 에 남긴다
function brush(c, out, t0) {
  const b = { end: t0 }, env = (g, t, d, v, a) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(1e-4, t + d); g.gain.linearRampToValueAtTime(0, t + d + .01); g.connect(out); b.end = Math.max(b.end, t + d + .02); };
  const sweep = (p, t, d, f) => { f = [].concat(f); p.setValueAtTime(f[0], t); for (let i = 1; i < f.length; i++) p.exponentialRampToValueAtTime(f[i], t + d * i / (f.length - 1)); };
  b.n = (at, d, type, f, v, q = 1, a = .003) => { const t = t0 + at, s = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain(); s.buffer = noiseOf(c); s.loop = true; k.type = type; k.Q.value = q; sweep(k.frequency, t, d, f); s.connect(k).connect(g); env(g, t, d, v, a); s.start(t, Math.random() * 1.9); s.stop(t + d + .02); };
  b.o = (at, d, wave, f, v, a = .004, cut) => { const t = t0 + at, s = c.createOscillator(), g = c.createGain(); s.type = wave; sweep(s.frequency, t, d, f); if (cut) { const k = c.createBiquadFilter(); k.type = 'bandpass'; k.frequency.value = cut; k.Q.value = 1.4; s.connect(k).connect(g); } else s.connect(g); env(g, t, d, v, a); s.start(t); s.stop(t + d + .02); };
  return b;
}
const grains = (b, n, gap, f, v) => { for (let i = 0; i < n; i++) b.n(i * gap * rnd(1.3, .7), rnd(.05, .025), 'bandpass', f * rnd(1.4, .7), v * rnd(1, .5), 1.6); }; // 뽀드득
const tune = (b, l, gap, d, v, wave = 'sine') => l.forEach((f, i) => { b.o(i * gap, d, wave, f, v); b.o(i * gap, d * .4, 'sine', f * 3, v * .2); });
const KIND = { // b: 붓, p: 매번 조금 다른 높이
  step: (b, p) => { grains(b, 4, .022, 1700 * p, 1); b.o(0, .07, 'sine', [120 * p, 70], .3); },
  slide: (b, p) => b.n(0, .24, 'bandpass', [1500 * p, 800], .5, .8, .06),
  roll: (b, p) => { b.n(0, .2, 'lowpass', [420 * p, 200], .7, 1, .04); grains(b, 2, .05, 1200, .4); },
  jump: (b, p) => { b.o(0, .16, 'triangle', [250 * p, 540 * p], .32); b.n(0, .06, 'bandpass', 1500, .25); },
  scoop: (b, p) => { for (let i = 0; i < 6; i++) b.n(i * .032, .055, 'bandpass', (900 + i * 330) * p, .75, 1.5); },
  throw: (b, p) => b.n(0, .2, 'bandpass', [450 * p, 1900 * p, 900], .8, 1.4, .05),
  splat: (b, p) => { b.n(0, .17, 'lowpass', [3200 * p, 320], .6); b.o(0, .11, 'sine', [210 * p, 75], .45); grains(b, 3, .05, 2300, .3); },
  thud: (b, p) => { b.o(0, .26, 'sine', [140 * p, 48], .75); b.n(0, .12, 'lowpass', [500, 120], .5); },
  bonk: (b, p) => { b.o(0, .15, 'sine', [470 * p, 390 * p], .55, .002); b.o(0, .07, 'triangle', 1130 * p, .22, .002); b.o(0, .04, 'sine', 2350 * p, .1, .001); },
  pat: (b, p) => { b.n(0, .075, 'lowpass', [1300 * p, 400], .75); b.o(0, .08, 'sine', [230 * p, 140], .35); },
  poof: (b, p) => { b.n(0, .45, 'bandpass', [1100 * p, 260], .9, .7, .03); b.o(0, .2, 'sine', [160, 70], .25, .02); },
  crack: (b, p) => { for (const t of [0, .035, .085]) b.n(t, .03, 'highpass', 2400 * p, .5, .7, .001); b.o(0, .11, 'triangle', [2100 * p, 700 * p], .3, .001); b.o(.08, .13, 'triangle', [1500 * p, 420], .2, .001); },
  boing: (b, p) => { const f = [150, 400, 260, 450, 300, 430, 330, 410, 350, 390].map(f => f * p); b.o(0, .55, 'triangle', f, .45); b.o(0, .4, 'sine', f.map(v => v * 2.01), .12); },
  whoosh: (b, p) => b.n(0, .6, 'bandpass', [280 * p, 1500 * p, 380], .9, 1.1, .22),
  creak: (b, p) => { for (let i = 0; i < 9; i++) b.o(i * .045 * rnd(1.15, .9), .05, 'sawtooth', [(150 + i * 13) * p, (170 + i * 15) * p], .65, .004, 850 + i * 40); },
  bell: (b, p) => [[.5, 2.6, .2], [1, 3.2, .3], [1.19, 1.8, .14], [1.5, 1.5, .11], [2, 1.6, .13], [2.74, .8, .08], [3.76, .4, .05]].forEach(([k, d, v]) => b.o(0, d, 'sine', 494 * k * (1 + (p - 1) * .1), v, .003)),
  chime: b => tune(b, [1319, 1568, 1976, 2349].sort(() => Math.random() - .5), .09, .9, .15),
  ding: b => { b.o(0, .9, 'sine', 1319, .34, .003); b.o(0, .4, 'sine', 2637, .12, .002); },
  splash: (b, p) => { b.n(0, .55, 'bandpass', [2200 * p, 520], .85, .7, .02); for (let i = 0; i < 4; i++) b.o(.12 + i * .09 * rnd(1.3, .7), .08, 'sine', [rnd(800, 500), rnd(1700, 1100)], .16); },
  slap: (b, p) => { b.n(0, .05, 'highpass', 1300, .55, .7, .001); b.n(0, .1, 'bandpass', 720 * p, .8, 1.2, .001); },
  boom: (b, p) => { b.o(0, .75, 'sine', [125 * p, 34], .9, .005); b.n(0, .55, 'lowpass', [900, 90], .75); },
  cough: (b, p) => { for (const t of [0, .2]) { b.n(t, .13, 'bandpass', [900 * p, 520], .75, 1.6, .012); b.o(t, .12, 'sawtooth', [190 * p, 120], .4, .01, 620); } },
  quack: (b, p) => { for (const [t, d] of [[0, .13], [.17, .19]]) b.o(t, d, 'sawtooth', [350 * p, 385 * p, 250 * p], .85, .012, 1150); },
  squeak: (b, p) => { b.o(0, .1, 'sine', [1150 * p, 1900 * p], .26, .012); b.o(.1, .11, 'sine', [1800 * p, 1350 * p], .22, .012); },
  bark: (b, p) => { b.o(0, .13, 'sawtooth', [330 * p, 470 * p, 230 * p], .9, .008, 900); b.n(0, .08, 'bandpass', 1100, .3); },
  hoho: (b, p) => { for (let i = 0; i < 3; i++) { b.n(i * .27, .07, 'bandpass', 700, .18, 1, .02); b.o(i * .27 + .02, .23, 'sawtooth', [(178 - i * 12) * p, (128 - i * 8) * p], .95, .03, 460); } },
  gift: b => { tune(b, [659, 784, 988, 1319], .075, .5, .26); b.n(.2, .5, 'highpass', 5000, .07, .7, .1); },
  win: b => { tune(b, [523, 659, 784], .12, .3, .3, 'triangle'); for (const f of [523, 659, 784, 1047]) b.o(.38, .9, 'triangle', f, .15, .01); },
  lose: b => [392, 370, 349].forEach((f, i) => b.o(i * .2, .22, 'triangle', f, .34, .015)) || b.o(.6, .7, 'triangle', [311, 330, 300, 318, 280], .34, .015),
  tick: b => { b.o(0, .05, 'sine', 1480, .32, .001); b.n(0, .015, 'highpass', 3000, .2, .7, .001); },
  go: b => { b.o(0, .45, 'triangle', 880, .36); b.o(0, .4, 'sine', 1760, .14); }
};
const GAP = { step: .09, roll: .1, slide: .12, poof: .06, bell: .25, chime: .2, creak: .3, whoosh: .15, hoho: .8, win: .5, lose: .5 };
// 한 번 내기. 시험에서는 녹음용 컨텍스트를 넣는다
function voice(c, dest, kind, vol, pan = 0, t = c.currentTime + .005) {
  const g = c.createGain(), p = c.createStereoPanner(); g.gain.value = vol; p.pan.value = pan; g.connect(p).connect(dest); const b = brush(c, g, t); KIND[kind](b, rnd(1.1, .92)); return { end: b.end, stop() { p.disconnect(); } };
}
function desk(c) { // 끝단: 큰 소리를 눌러 주고, 그래도 넘치면 둥글게 깎는다
  const inp = c.createGain(), k = c.createDynamicsCompressor(), s = c.createWaveShaper(); k.threshold.value = -16; k.knee.value = 12; k.ratio.value = 8; k.attack.value = .003; k.release.value = .18; s.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 1.3) * .92); inp.gain.value = .55; inp.connect(k).connect(s).connect(c.destination); return inp;
}
P.sfx = { kinds: Object.keys(KIND), voice, desk };

let ac = null, bus, wind, windF, song, mute = false, btn; const live = [], lastAt = {};
const label = () => { if (btn) btn.textContent = mute ? '소리 끔' : '소리 켬'; };
const settle = () => { if (!ac) return; if (mute || document.hidden) ac.suspend().catch(() => {}); else if (ac.state !== 'running') ac.resume().catch(() => {}); };
P.wake = () => {
  if (!ac && !mute) try {
    ac = new (window.AudioContext || window.webkitAudioContext)(); bus = desk(ac);
    const s = ac.createBufferSource(); s.buffer = noiseOf(ac); s.loop = true; windF = ac.createBiquadFilter(); windF.type = 'bandpass'; windF.Q.value = .8; windF.frequency.value = 400; wind = ac.createGain(); wind.gain.value = 0; s.connect(windF).connect(wind).connect(bus); s.start();
    song = ac.createGain(); song.gain.value = .5; const e = ac.createDelay(1), f = ac.createGain(); e.delayTime.value = .31; f.gain.value = .28; song.connect(bus); song.connect(e); e.connect(f).connect(e); f.connect(bus);
  } catch { ac = null; }
  settle();
};
for (const k of ['pointerdown', 'keydown']) addEventListener(k, () => P.wake(), { passive: true });
document.addEventListener('visibilitychange', settle);

const side = new V();
P.FX.sound = (kind, x, z, vol = 1) => {
  if (!ac || mute || document.hidden || !Object.hasOwn(KIND, kind)) return; const t = ac.currentTime; if (t - (lastAt[kind] ?? -9) < (GAP[kind] || .045)) return;
  let v = clamp(+vol || 0, 0, 1.2), pan = 0; if (Number.isFinite(x) && Number.isFinite(z)) { const dx = x - P.cam.position.x, dz = z - P.cam.position.z, d = Math.hypot(dx, dz); v *= clamp(1 - (d - 7) / 38, 0, 1) ** 2; side.setFromMatrixColumn(P.cam.matrixWorld, 0); pan = clamp((dx * side.x + dz * side.z) / Math.max(6, d), -1, 1) * .8; }
  if (v < .015) return; for (let i = live.length; i--;) if (live[i].end < t) { live[i].stop(); live.splice(i, 1); }
  if (live.length >= MAXV) { let q = 0; live.forEach((l, i) => { if (l.v < live[q].v) q = i; }); if (live[q].v >= v) return; live[q].stop(); live.splice(q, 1); } // 자리가 없으면 가장 작은 소리를 끈다
  lastAt[kind] = t; live.push(Object.assign(voice(ac, bus, kind, v, pan), { v }));
};

// --- 오르골: 다섯 음으로 짧은 가락을 지어 A A' B A 로 돌린다. 낮에는 밝고 밤에는 느리고 낮다 ---
const PENTA = [0, 2, 4, 7, 9], pitch = (i, root) => root * 2 ** (Math.floor(i / 5) + PENTA[(i % 5 + 5) % 5] / 12);
let notes = [], nextT = 0;
function phrase(from) { let k = from; return Array.from({ length: 8 }, (_, i) => { if (i % 2 && Math.random() < .45) return null; k = clamp(k + pick([-2, -1, -1, 1, 1, 2]), 0, 9); return k; }); }
function compose() { const a = phrase(4), a2 = [...a.slice(0, 6), pick([2, 4]), null], b = phrase(7), end = [...a.slice(0, 5), 2, null, 0]; notes = [a, a2, b, end].flat().map((n, i) => ({ n, bass: i % 8 === 0 ? [0, 3, 4, 0][i / 8] - 5 : i % 8 === 4 ? -2 : null })); }
function box(f, t, v, d) { const b = brush(ac, song, t); b.o(0, d, 'sine', f, v, .002); b.o(0, d * .35, 'sine', f * 3.01, v * .22, .001); b.o(0, .05, 'triangle', f * 6.2, v * .1, .001); }
function music() {
  const t = ac.currentTime; if (nextT < t - 1) { nextT = t + 2; if (!notes.length) compose(); } // 처음이거나 오래 멈췄다
  while (nextT < t + .25) { const night = P.isNight(), beat = night ? .5 : .31, root = night ? 349.2 : 523.3; if (!notes.length) { compose(); nextT += rnd(16, 7); return; } // 곡 사이에는 쉰다
    const e = notes.shift(), at = nextT + rnd(.012); if (e.n !== null) box(pitch(e.n, root), at, night ? .1 : .12, night ? 1.7 : 1.1); if (e.bass !== null) box(pitch(e.bass, root), at, .07, 1.6); nextT += beat; }
}
P.mod({ id: 'sound',
  init() { mute = !!P.load('mute', false); btn = P.menu('', () => { mute = !mute; P.save('mute', mute); label(); P.wake(); }); label(); },
  draw() { if (!ac || ac.state !== 'running') return; const k = P.me, sp = k.ride || k.form === 'ball' || k.form === 'flop' ? k.vel.length() : Math.max(0, k.vel.length() - 6), blow = clamp(P.gust, 0, 1.5), t = ac.currentTime;
    wind.gain.setTargetAtTime(.02 + blow * .3 + clamp(sp / 20, 0, 1) ** 1.5 * .45, t, .15); windF.frequency.setTargetAtTime(320 + blow * 350 + sp * 45 + Math.sin(P.T * .7) * 90, t, .2); music(); }
});
}
