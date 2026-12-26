'use strict';
// 2D 붓으로 그리는 것들: 얼굴·소품·오두막·트리·산타. 눈덩이 몸통·눈밭·하늘은 gfx.js 의 셰이더가 그린다
const circ = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const poly = (p, c) => { g.fillStyle = c; g.beginPath(); p.forEach(q => g.lineTo(...q)); g.closePath(); g.fill(); };
const grad = (q, x0, y0, x1, y1, ...c) => { const l = q.createLinearGradient(x0, y0, x1, y1); c.forEach((v, i) => l.addColorStop(i / (c.length - 1), v)); return l; };
const inView = (x, m = 160) => x > cam - m && x < cam + VW + m;
const star = (x, y, r, c, rot = 0) => poly(Array.from({ length: 10 }, (_, i) => { const q = i % 2 ? r * .45 : r, a = i * Math.PI / 5 - Math.PI / 2 + rot; return [x + q * Math.cos(a), y + q * Math.sin(a)]; }), c);
// 늘 같은 모양이 나오는 난수
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

function drawHat(q, r) {
  const f = grad(q, -r * .5, 0, r * .5, 0, '#17142a', '#4a4266', '#1d1830');
  q.fillStyle = f; q.beginPath(); q.moveTo(-r * .46, 0); q.quadraticCurveTo(-r * .42, -r * .4, -r * .52, -r * .78); q.lineTo(r * .52, -r * .78); q.quadraticCurveTo(r * .42, -r * .4, r * .46, 0); q.fill();
  q.fillStyle = '#5a5178'; q.beginPath(); q.ellipse(0, -r * .78, r * .52, r * .09, 0, 0, TAU); q.fill();
  q.fillStyle = grad(q, -r * .5, 0, r * .5, 0, '#8d1822', '#e8474f', '#96202b'); q.fillRect(-r * .455, -r * .25, r * .91, r * .18);
  q.fillStyle = grad(q, -r * .8, 0, r * .8, 0, '#1d1830', '#544b70', '#1d1830'); q.beginPath(); q.ellipse(0, 0, r * .8, r * .14, 0, 0, TAU); q.fill();
}
function button(q, x, y, r, c) {
  q.fillStyle = '#0003'; q.beginPath(); q.arc(x + r * .15, y + r * .25, r * 1.05, 0, TAU); q.fill();
  const l = q.createRadialGradient(x - r * .3, y - r * .4, 0, x, y, r); l.addColorStop(0, '#fff8'); l.addColorStop(.5, '#fff0');
  q.fillStyle = c; q.beginPath(); q.arc(x, y, r, 0, TAU); q.fill(); q.fillStyle = l; q.fill();
  q.fillStyle = '#fffa'; for (const a of [-1, 1]) for (const b of [-1, 1]) { q.beginPath(); q.arc(x + a * r * .3, y + b * r * .3, r * .13, 0, TAU); q.fill(); }
}
const ACC = { // 모두 반지름 r 기준의 눈덩이 좌표계에서 그린다
  arms(q, r) {
    q.lineCap = 'round';
    for (const [w, c, o] of [[.11, '#4a2917', 0], [.05, '#a3683f', -.02]]) {
      q.strokeStyle = c; q.lineWidth = Math.max(1, r * w);
      for (const d of [-1, 1]) { q.beginPath(); q.moveTo(d * r * .8, r * (o - .1)); q.quadraticCurveTo(d * r * 1.2, r * (o - .24), d * r * 1.65, r * (o - .64)); q.moveTo(d * r * 1.32, r * (o - .35)); q.lineTo(d * r * 1.4, r * (o - .8)); q.moveTo(d * r * 1.36, r * (o - .38)); q.lineTo(d * r * 1.76, r * (o - .34)); q.stroke(); }
    }
  },
  scarf(q, r, w) {
    const f = w * r * .6, z = Math.sin(T * 9) * w * r * .14;
    q.fillStyle = grad(q, 0, r * .6, 0, r * 1.4, '#8d1822', '#c9303b'); q.beginPath(); q.moveTo(r * .28, r * .66); q.quadraticCurveTo(r * .5 + f * .5, r * 1.1 + z, r * .34 + f, r * 1.42 - Math.abs(f) * .5 + z);
    q.lineTo(r * .64 + f, r * 1.34 - Math.abs(f) * .6 + z); q.quadraticCurveTo(r * .72 + f * .5, r + z, r * .58, r * .6); q.fill();
    const band = (lw, c, o) => { q.strokeStyle = c; q.lineWidth = r * lw; q.beginPath(); q.moveTo(-r * .74, r * (.56 + o)); q.quadraticCurveTo(0, r * (.98 + o), r * .74, r * (.56 + o)); q.stroke(); };
    q.lineCap = 'round'; band(.31, '#0002', .04); band(.27, '#b8242f', 0); band(.13, '#e8545c', -.05);
    q.strokeStyle = '#ffe9c9'; q.lineCap = 'butt'; q.lineWidth = r * .06;
    for (const x of [-.55, -.2, .16, .5]) { q.beginPath(); q.moveTo(r * x - r * .03, r * (.65 - x * x * .38)); q.lineTo(r * x + r * .03, r * (.89 - x * x * .38)); q.stroke(); }
  },
  buttons(q, r) { for (const y of [-.42, 0, .42]) button(q, 0, y * r, r * .1, '#c9303b'); },
  mouth(q, r) { for (let a = -2; a <= 2; a++) button(q, a * r * .16, r * (.43 - a * a * .035), r * .052, '#231c30'); },
  eyes(q, r) {
    const blink = Math.sin(T * .9 + r) > .985; // 가끔 눈을 깜빡인다
    for (const d of [-1, 1]) if (blink) { q.fillStyle = '#231c30'; q.fillRect(d * r * .32 - r * .13, -r * .23, r * .26, r * .045); } else button(q, d * r * .32, -r * .22, r * .125, '#231c30');
  },
  nose(q, r) {
    q.fillStyle = '#0002'; q.beginPath(); q.moveTo(-r * .04, r * .05); q.lineTo(r * .66, r * .24); q.lineTo(-r * .02, r * .24); q.fill();
    q.fillStyle = grad(q, 0, -r * .13, 0, r * .16, '#ffb04d', '#f07f1f', '#b84d08'); q.beginPath(); q.moveTo(-r * .02, -r * .13); q.quadraticCurveTo(-r * .17, r * .02, -r * .02, r * .16); q.quadraticCurveTo(r * .4, r * .14, r * .8, r * .13); q.quadraticCurveTo(r * .4, -r * .06, -r * .02, -r * .13); q.fill();
    q.strokeStyle = '#a8480a99'; q.lineWidth = Math.max(.7, r * .02); q.beginPath(); for (const x of [.12, .28, .45]) { q.moveTo(r * x, -r * (.09 - x * .13)); q.lineTo(r * x + r * .02, r * .03); } q.stroke();
  },
  hat(q, r) { q.save(); q.translate(0, -r * .82); q.rotate(-.1); drawHat(q, r); q.restore(); }
};
function ballBody(q, x, y, r) { // GPU 를 못 쓸 때와 단추 그림용 몸통
  const l = q.createRadialGradient(x - r * .3, y - r * .4, r * .1, x, y, r * 1.05); l.addColorStop(0, '#fff'); l.addColorStop(.55, '#eaf0fd'); l.addColorStop(1, '#a9b6e2');
  q.fillStyle = l; q.beginPath(); q.arc(x, y, r, 0, TAU); q.fill();
}
function ballFront(q, x, y, b, w = 0, tilt = 0, dir = 1, goggles = false) {
  const r = b.r;
  q.save(); q.translate(x, y); q.rotate(tilt);
  if (b.cap > 1) { const c = Math.min(b.cap, 12) * Math.min(1, r / 60); q.fillStyle = grad(q, 0, -r - c, 0, -r * .4, '#ffffff', '#dfe8ff'); q.beginPath(); q.moveTo(-r * .88, -r * .46); q.quadraticCurveTo(-r * .6, -r - c * .9, 0, -r - c); q.quadraticCurveTo(r * .6, -r - c * .9, r * .88, -r * .46); q.quadraticCurveTo(r * .6, -r * .62, r * .3, -r * .8); q.quadraticCurveTo(0, -r * .72, -r * .34, -r * .8); q.quadraticCurveTo(-r * .6, -r * .6, -r * .88, -r * .46); q.fill(); }
  q.rotate(b.rot); q.scale(dir, 1);
  for (const k in ACC) if (k !== 'arms' && k !== 'hat' && b.acc[k]) ACC[k](q, r, w * dir);
  if (goggles) { q.fillStyle = '#231c30'; q.fillRect(-r * .95, -r * .33, r * 1.9, r * .12); q.fillStyle = grad(q, -r * .5, -r * .4, r * .5, 0, '#ffd34e', '#ff7a3d', '#c22a6a'); q.strokeStyle = '#231c30'; q.lineWidth = r * .09; q.beginPath(); q.roundRect(-r * .6, -r * .46, r * 1.2, r * .42, r * .18); q.fill(); q.stroke(); q.fillStyle = '#fffa'; q.beginPath(); q.ellipse(-r * .28, -r * .33, r * .17, r * .05, -.2, 0, TAU); q.fill(); }
  if (b.acc.hat) ACC.hat(q, r);
  q.restore();
}
function planks(q, L) { // 스키 한 켤레. 앞코가 휘어 있다
  for (const [y, c, d] of [[-5, '#8d1822', '#c9303b'], [0, '#c9303b', '#ff8a8f']]) for (const [w, col] of [[6, c], [2, d]]) { q.strokeStyle = col; q.lineWidth = w; q.lineCap = 'round'; q.beginPath(); q.moveTo(-L, y); q.lineTo(L * .8, y); q.quadraticCurveTo(L * 1.05, y, L * 1.12, y - 13); q.stroke(); }
}

// --- 눈사람 한 묶음: 뒤쪽(팔·짊어진 스키)과 앞쪽(얼굴·소품) ---
function paintBack(s) {
  if (s.hide) return;
  const c = centers(s), a = s.tilt + s.flip;
  if (s.ski && s.auto?.carry) { g.save(); g.translate(c[0].x - s.dir * s.balls[0].r * .2, c.at(-1).y + c.at(-1).r * .4); g.scale(s.dir, 1); g.rotate(-1.05); planks(g, s.balls[0].r * 1.35); g.restore(); }
  c.forEach((p, i) => { const b = s.balls[i]; if (b.acc.arms) { g.save(); g.translate(p.x, p.y); g.rotate(b.rot + a); ACC.arms(g, b.r); g.restore(); } });
}
function paintFront(s) {
  if (s.hide) return;
  const c = centers(s), a = s.tilt + s.flip, w = clamp(wind - s.vx / 330, -1.5, 1.5), ride = s.ski && !s.auto?.carry, r0 = s.balls[0].r;
  c.forEach((p, i) => {
    // 셰이더 몸통이 뒤에 깔리므로, 가려져야 할 앞선 그림을 몸통 모양으로 지운다
    if (GPU) { g.globalCompositeOperation = 'destination-out'; circ(p.x, p.y, p.r * .985, '#000'); g.globalCompositeOperation = 'source-over'; } else ballBody(g, p.x, p.y, p.r);
    ballFront(g, p.x, p.y, s.balls[i], w, a, s.dir, ride && i === c.length - 1);
  });
  if (!ride) return;
  const m = c[Math.max(0, c.length - 2)], push = s.auto?.st === 'top' ? -1.9 : s.air ? -.5 : -.25 + Math.sin(T * 7) * .12;
  g.save(); g.translate(c[0].x - Math.sin(a) * r0, c[0].y + Math.cos(a) * r0); g.rotate(a); g.scale(s.dir, 1); planks(g, r0 * 1.35); g.restore();
  g.save(); g.translate(m.x, m.y); g.rotate(a); g.scale(s.dir, 1); // 폴
  for (const [d, col] of [[.75, '#ffd34e'], [.35, '#c99a1e']]) { g.save(); g.translate(m.r * d, 0); g.rotate(push * -1.6); g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -8); g.lineTo(0, r0 * 1.7); g.stroke(); circ(0, r0 * 1.55, 5, '#2a2236'); circ(0, -6, 5, '#c9303b'); g.restore(); }
  g.restore();
}
function paintBubble(s) {
  if (s.hide) return;
  const t = centers(s).reduce((a, c) => c.y < a.y ? c : a); // 뒤집혀도 가장 높은 단 위에
  if (s === sel && doll(s) && !s.auto && !(s.bubT > T)) { const y = t.y - t.r * 1.75 - 14 + 3 * Math.sin(T * 4); poly([[t.x - 8, y], [t.x + 8, y], [t.x, y + 10]], '#ffd97a'); }
  if (!(s.bubT > T) || !inView(s.x, 60)) return;
  g.font = '19px Jua, "Apple SD Gothic Neo", sans-serif'; g.textAlign = 'center';
  const bw = g.measureText(s.bub).width + 26, x = clamp(t.x, cam + bw / 2 + 4, cam + VW - bw / 2 - 4), y = Math.max(20, t.y - t.r * 1.75 - 38);
  g.fillStyle = '#fff8ec'; g.beginPath(); g.roundRect(x - bw / 2, y - 18, bw, 34, 15); g.fill(); poly([[x - 7, y + 14], [x + 7, y + 14], [clamp(t.x, x - bw / 2, x + bw / 2), y + 25]], '#fff8ec');
  g.fillStyle = '#3a1f1b'; g.fillText(s.bub, x, y + 6);
}

// --- 오두막과 트리: 세밀한 그림은 한 번만 그려 두고 다시 쓴다 ---
const cache = {};
function cached(key, w, hh, paint) { // 화면 배율이 바뀌면 다시 그린다
  const k = Math.ceil(pxScale * 2) / 2; let c = cache[key];
  if (!c || c.k !== k) { const e = document.createElement('canvas'); e.width = w * k; e.height = hh * k; const q = e.getContext('2d'); q.scale(k, k); paint(q); c = cache[key] = { e, k, w, hh }; }
  return c;
}
const stamp = (c, x, y) => g.drawImage(c.e, x, y, c.w, c.hh);

function cabinArt(q) { // 왼쪽 위가 (CX-120, 처마-110)
  const rnd = seeded(7), L = 28, w = 184, eave = 110;
  q.save(); q.beginPath(); q.moveTo(L, eave - 8); q.lineTo(120, eave - 84); q.lineTo(L + w, eave - 8); q.lineTo(L + w, 260); q.lineTo(L, 260); q.clip();
  for (let y = 20; y < 260; y += 15) { // 통나무
    q.fillStyle = grad(q, 0, y, 0, y + 15, '#3f1f17', '#9c5a3d', '#7a412d', '#2f1510'); q.fillRect(L, y, w, 15);
    q.strokeStyle = '#0002'; q.lineWidth = 1; for (let i = 0; i < 9; i++) { const x = L + rnd() * w; q.beginPath(); q.moveTo(x, y + 4 + rnd() * 7); q.lineTo(x + 14 + rnd() * 34, y + 4 + rnd() * 7); q.stroke(); }
  }
  q.fillStyle = grad(q, 0, eave - 10, 0, eave + 46, '#0009', '#0000'); q.fillRect(L, eave - 90, w, 136); q.restore();
  for (const x of [L, L + w]) for (let y = 110; y < 260; y += 15) { const l = q.createRadialGradient(x, y + 7, 0, x, y + 7, 8); l.addColorStop(0, '#c98a5e'); l.addColorStop(.7, '#8a5236'); l.addColorStop(1, '#3f1f17'); q.fillStyle = l; q.beginPath(); q.arc(x, y + 7, 7.5, 0, TAU); q.fill(); }
  const X = L + 22, Y = eave + 14; // 창문
  q.fillStyle = '#2f1510'; q.fillRect(X - 7, Y - 7, 64, 57);
  const l = q.createRadialGradient(X + 26, Y + 26, 2, X + 25, Y + 21, 40); l.addColorStop(0, '#fff3c4'); l.addColorStop(.5, '#ffc65a'); l.addColorStop(1, '#e8862e'); q.fillStyle = l; q.fillRect(X, Y, 50, 42);
  q.fillStyle = '#b3422e88'; for (const d of [0, 1]) { q.beginPath(); q.moveTo(X + d * 50, Y); q.quadraticCurveTo(X + 25, Y + 6, X + (d ? 42 : 8), Y + 42); q.lineTo(X + d * 50, Y + 42); q.fill(); }
  q.fillStyle = '#5d3122'; q.fillRect(X + 23, Y, 4, 42); q.fillRect(X, Y + 19, 50, 4); q.fillStyle = '#f4f8ff'; q.beginPath(); q.ellipse(X + 25, Y + 45, 34, 5, 0, 0, TAU); q.fill();
  const D = L + 110; // 문
  q.fillStyle = '#2f1510'; q.fillRect(D - 5, eave + 6, 54, 150); q.fillStyle = grad(q, D, 0, D + 44, 0, '#8d1822', '#cf3b44', '#7a141d'); q.fillRect(D, eave + 11, 44, 150);
  q.strokeStyle = '#0003'; q.lineWidth = 2; for (const x of [11, 22, 33]) { q.beginPath(); q.moveTo(D + x, eave + 11); q.lineTo(D + x, 260); q.stroke(); }
  for (let i = 0; i < 70; i++) { const a = rnd() * TAU, r = 10 + rnd() * 5; q.strokeStyle = ['#1c5a38', '#2f8a56', '#46a86c'][i % 3]; q.lineWidth = 2; q.beginPath(); q.moveTo(D + 22 + r * Math.cos(a), eave + 34 + r * Math.sin(a)); q.lineTo(D + 22 + (r + 5) * Math.cos(a + .5), eave + 34 + (r + 5) * Math.sin(a + .5)); q.stroke(); }
  for (let i = 0; i < 6; i++) { q.fillStyle = '#ff5964'; q.beginPath(); q.arc(D + 22 + 12 * Math.cos(i * 1.05), eave + 34 + 12 * Math.sin(i * 1.05), 2.2, 0, TAU); q.fill(); }
  for (let y = 12; y < 80; y += 9) for (let x = 0; x < 3; x++) { q.fillStyle = ['#7d6a72', '#94808a', '#655560'][(x + y) % 3]; q.fillRect(163 + x * 9 - (y % 2) * 3, y, 8, 8); } // 굴뚝
  q.fillStyle = '#f4f8ff'; q.beginPath(); q.ellipse(174, 11, 19, 7, 0, 0, TAU); q.fill();
}
function drawCabin() {
  const c = cabin(); if (!inView(c.x, 260)) return;
  for (let i = 0; i < 9; i++) { const a = (T * .13 + i / 9) % 1; circ(c.x + 54 + wind * 190 * a * a + Math.sin(a * 9 + i) * 5, c.y - 112 - a * 130, 7 + a * 26, `rgba(214,220,255,${.17 * (1 - a) * Math.min(1, a * 6)})`); }
  stamp(cached('cabin', 240, 260, cabinArt), c.x - 120, c.y - 110);
  if (stacks.some(s => s.hide)) { g.fillStyle = grad(g, 0, c.y + 11, 0, c.y + 120, '#fff0b8', '#ffb347'); g.fillRect(c.x + 18, c.y + 11, 44, 110); }
  const e = roof.n - 1, X = i => c.x - c.w / 2 + i / e * c.w;
  g.lineJoin = 'round'; for (const [w, col, o] of [[13, '#2f1510', 0], [6, '#8a5236', -2]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(X(0), c.y + o); g.lineTo(c.x, c.y - c.p + o); g.lineTo(X(e), c.y + o); g.stroke(); }
  const p = []; for (let i = 0; i <= e; i++) p.push([X(i), roofY(c, i) - roof.d[i] - 4]); for (let i = e; i >= 0; i--) p.push([X(i) + (i - e / 2) * .1, roofY(c, i) + 2 + 2.5 * Math.sin(i * .9)]);
  poly(p, grad(g, 0, c.y - 110, 0, c.y + 6, '#ffffff', '#e3ebff', '#9fb0e0'));
}
function treeArt(q) { // 가운데가 x=180, 꼭대기가 y=20
  const rnd = seeded(42);
  q.fillStyle = grad(q, 165, 0, 195, 0, '#2c170f', '#6b4029', '#2c170f'); q.fillRect(165, 300, 30, 130);
  for (let k = TIERS - 1; k >= 0; k--) {
    const y0 = 20 + k * 60, w = 44 + k * 23, hh = 96;
    q.fillStyle = '#0a2c22'; q.beginPath(); q.moveTo(180, y0); q.lineTo(180 + w * .93, y0 + hh * .95); q.quadraticCurveTo(180, y0 + hh * 1.12, 180 - w * .93, y0 + hh * .95); q.fill();
    q.lineCap = 'round';
    for (let i = 0; i < 520 + k * 190; i++) { // 바늘잎을 위에서 아래로, 달빛 받는 쪽은 밝게
      const f = Math.sqrt((i + rnd()) / (520 + k * 190)), u = rnd() * 2 - 1, x = 180 + u * w * f * .97, y = y0 + f * hh + 7 * (1 - u * u) * f, len = 6 + rnd() * 9, a = Math.PI / 2 - u * .95 + (rnd() - .5) * .7;
      const lit = clamp(.2 + rnd() * .55 + u * .15 + (rnd() < .12 ? .3 : 0) - (1 - f) * .1, 0, 1);
      q.strokeStyle = `rgb(${14 + lit * 62},${58 + lit * 104},${50 + lit * 62})`; q.lineWidth = .9 + rnd();
      q.beginPath(); q.moveTo(x, y - 5); q.lineTo(x + Math.cos(a) * len, y - 5 + Math.sin(a) * len); q.stroke();
    }
  }
}
const LIGHTS = ['#ffd34e', '#ff5964', '#58d3ff', '#ff9ff0'];
const treeSway = () => Math.sin(T * 40) * tree.shake * 5 + wind * 2 + Math.sin(T * 2.1) * wind * 2;
const bulbs = () => { // 전구 위치·색·밝기 (그림과 빛 번짐이 함께 쓴다)
  const o = [], sx = treeSway();
  for (let k = 0; k < TIERS; k++) { const t = tier(k); for (let i = 0; i < 3 + k; i++) { const f = (i + .5) / (3 + k) * 2 - 1; o.push({ x: t.x + f * t.w * .76 + sx, y: t.y + t.h - 11 + (1 - f * f) * 9, c: LIGHTS[(i + k + (tree.mode === 1 ? Math.floor(T * 3) : 0)) % 4], a: tree.mode === 2 ? 1 : .4 + .6 * Math.abs(Math.sin(T * 1.8 + i * 2 + k)) }); } }
  return o;
};
function drawTree() {
  if (!inView(TX, 220)) return;
  const sx = treeSway(); g.save(); g.translate(sx, 0);
  stamp(cached('tree', 360, 430, treeArt), TX - 180, GY - 392);
  for (let k = TIERS - 1; k >= 0; k--) { // 가지 위에 얹힌 눈: 쌓인 만큼 도톰해진다
    const t = tier(k);
    for (const d of [-1, 1]) {
      const l = Math.min(1, tree.load[k * 2 + (d > 0)]);
      for (let i = 1; i <= 7; i++) { const f = i / 7, x = t.x + d * t.w * f * .93, y = t.y + t.h * f * .93 - 4, r = (3 + 9 * l) * (.55 + .5 * Math.sin(f * 2.6)); g.fillStyle = '#8ea3da'; g.beginPath(); g.ellipse(x, y + 2, r * 1.5, r * .8, d * .75, 0, TAU); g.fill(); g.fillStyle = '#f4f8ff'; g.beginPath(); g.ellipse(x, y - r * .2, r * 1.45, r * .7, d * .75, 0, TAU); g.fill(); }
    }
  }
  for (const o of ornaments) { const x = TX + o.x, y = GY + o.y, l = g.createRadialGradient(x - 3, y - 4, 0, x, y, 10); l.addColorStop(0, '#fff'); l.addColorStop(.3, o.c); l.addColorStop(1, '#4a1030'); g.fillStyle = l; g.beginPath(); g.arc(x, y, 9.5, 0, TAU); g.fill(); g.fillStyle = '#ffd97a'; g.fillRect(x - 3, y - 13, 6, 4); }
  star(TX, GY - 380, 22, '#ffb52e'); star(TX, GY - 381, 16, '#fff0a8'); g.restore();
  for (const b of bulbs()) { circ(b.x, b.y, 4.5, b.c); circ(b.x - 1, b.y - 1.5, 1.6, '#fffc'); }
}

// --- 산타와 루돌프 ---
function santaMan(x, y, dir, walk, work) { // (x, y) = 발밑
  g.save(); g.translate(x, y - Math.abs(Math.sin(walk)) * 5); g.scale(dir, 1); g.lineCap = 'round';
  g.strokeStyle = '#231c30'; g.lineWidth = 11; g.beginPath(); g.moveTo(-8, -18); g.lineTo(-8 + Math.sin(walk) * 8, -4); g.moveTo(8, -18); g.lineTo(8 - Math.sin(walk) * 8, -4); g.stroke();
  g.fillStyle = grad(g, -24, 0, 24, 0, '#8d1822', '#e0444d', '#8d1822'); g.beginPath(); g.ellipse(0, -38, 24, 27, 0, 0, TAU); g.fill();
  g.fillStyle = '#231c30'; g.fillRect(-24, -34, 48, 7); g.fillStyle = '#ffd34e'; g.fillRect(-5, -36, 11, 11); g.fillStyle = '#fff'; g.fillRect(-19, -17, 38, 7);
  const a = work ? -1.1 + Math.sin(T * 13) * .7 : .5 + Math.sin(walk) * .4; // 망치질하는 팔
  g.save(); g.translate(14, -48); g.rotate(a); g.strokeStyle = '#c9303b'; g.lineWidth = 11; g.beginPath(); g.moveTo(0, 0); g.lineTo(24, 0); g.stroke(); circ(27, 0, 6, '#2f7a4d'); if (work) { g.strokeStyle = '#8a5236'; g.lineWidth = 4; g.beginPath(); g.moveTo(27, 8); g.lineTo(27, -20); g.stroke(); g.fillStyle = '#aab4cc'; g.fillRect(18, -29, 20, 11); } g.restore();
  circ(3, -71, 14, '#ffd9bd'); circ(14, -70, 4, '#f2a08a'); circ(9, -75, 2, '#231c30');
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(4, -60, 15, 12, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(12, -66, 7, 4, .2, 0, TAU); g.fill();
  poly([[-13, -77], [17, -79], [-14, -103]], '#c9303b'); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-15, -82, 34, 8, 4); g.fill(); circ(-15, -102, 5.5, '#fff'); g.restore();
}
const noseAt = (x, y, rot = 0) => { const u = 190, v = -30; return [x + u * Math.cos(rot) - v * Math.sin(rot), y + u * Math.sin(rot) + v * Math.cos(rot)]; };
function drawSleigh(x, y, rot, rider, run) {
  g.save(); g.translate(x, y); g.rotate(rot); g.lineCap = 'round';
  g.strokeStyle = '#ffd97a'; g.lineWidth = 2; g.beginPath(); g.moveTo(20, 0); g.quadraticCurveTo(80, 6, 150, -14); g.stroke();
  for (let i = 0; i < 2; i++) { // 순록. 앞이 루돌프
    const a = 78 + i * 74, b = -9 - i * 5, l = run ? Math.sin(T * 14 + i) * 9 : 0;
    g.strokeStyle = '#5d3a24'; g.lineWidth = 4; g.beginPath(); for (const [q, d] of [[14, 1], [9, -1], [-14, -1], [-10, 1]]) { g.moveTo(a + q, b + 5); g.lineTo(a + q + l * d, b + 25); } g.stroke();
    g.fillStyle = grad(g, 0, b - 12, 0, b + 12, '#c28a5c', '#7d4e30'); g.beginPath(); g.ellipse(a, b, 23, 11, -.1, 0, TAU); g.fill();
    g.lineWidth = 9; g.strokeStyle = '#a66d45'; g.beginPath(); g.moveTo(a + 17, b - 3); g.lineTo(a + 25, b - 17); g.stroke();
    g.fillStyle = '#b57b50'; g.beginPath(); g.ellipse(a + 30, b - 19, 11, 7, .25, 0, TAU); g.fill(); circ(a + 29, b - 21, 1.7, '#231c30');
    g.strokeStyle = '#e0c49a'; g.lineWidth = 2.6; g.beginPath(); for (const d of [-3, 4]) { g.moveTo(a + 23 + d, b - 24); g.quadraticCurveTo(a + 18 + d, b - 36, a + 22 + d * 2, b - 44); g.moveTo(a + 20 + d, b - 33); g.lineTo(a + 13 + d, b - 39); } g.stroke();
    circ(a + 40, b - 17, i ? 5 : 3, i ? '#ff3b46' : '#231c30'); g.strokeStyle = '#c9303b'; g.lineWidth = 4; g.beginPath(); g.moveTo(a + 15, b - 10); g.lineTo(a + 24, b - 5); g.stroke(); circ(a + 20, b - 6, 3, '#ffd34e');
  }
  const sack = g.createRadialGradient(-42, -26, 2, -36, -16, 24); sack.addColorStop(0, '#b98256'); sack.addColorStop(1, '#5d3a24'); g.fillStyle = sack; g.beginPath(); g.arc(-36, -16, 20, 0, TAU); g.fill();
  g.fillStyle = '#26795a'; g.fillRect(-46, -43, 17, 15); g.fillStyle = '#ffd34e'; g.fillRect(-39, -43, 3, 15);
  if (rider) { g.save(); g.translate(0, 20); g.scale(.82, .82); santaMan(0, 0, 1, 0, false); g.restore(); }
  g.fillStyle = grad(g, 0, -22, 0, 14, '#e0444d', '#8d1822', '#5c0d14'); g.beginPath(); g.moveTo(-62, -26); g.quadraticCurveTo(-52, -4, -20, -5); g.lineTo(12, -5); g.quadraticCurveTo(30, -6, 36, -24); g.quadraticCurveTo(42, 8, 20, 13); g.lineTo(-44, 13); g.quadraticCurveTo(-62, 8, -62, -26); g.fill();
  g.strokeStyle = '#ffd34e'; g.lineWidth = 2; g.beginPath(); g.moveTo(-60, -20); g.quadraticCurveTo(-50, 0, -20, 0); g.lineTo(12, 0); g.quadraticCurveTo(28, 0, 35, -18); g.stroke();
  g.lineWidth = 4; g.beginPath(); g.moveTo(-60, 21); g.lineTo(30, 21); g.quadraticCurveTo(52, 21, 48, 4); g.moveTo(-38, 13); g.lineTo(-38, 21); g.moveTo(14, 13); g.lineTo(14, 21); g.stroke();
  g.restore();
}
function giftBox(x, y, z = 1, c = '#26795a', ribbon = '#ffd34e') {
  g.save(); g.translate(x, y); g.scale(z, z); g.fillStyle = c; g.fillRect(-17, -14, 34, 28); g.fillStyle = '#fff3'; g.fillRect(-17, -14, 34, 7); g.fillStyle = '#0003'; g.fillRect(9, -14, 8, 28);
  g.fillStyle = ribbon; g.fillRect(-3, -14, 6, 28); g.fillRect(-17, -3, 34, 5); g.strokeStyle = ribbon; g.lineWidth = 4; g.beginPath(); g.ellipse(-7, -18, 7, 4, .5, 0, TAU); g.ellipse(7, -18, 7, 4, -.5, 0, TAU); g.stroke(); g.restore();
}
function chute(x, y, c = '#e0444d') {
  g.strokeStyle = '#fff8ecaa'; g.lineWidth = 1.5; g.beginPath(); for (const d of [-28, -10, 10, 28]) { g.moveTo(x + d, y - 54); g.lineTo(x, y - 16); } g.stroke();
  g.fillStyle = grad(g, x - 32, 0, x + 32, 0, '#fff', c, '#fff', c, '#fff'); g.beginPath(); g.moveTo(x - 32, y - 52); g.bezierCurveTo(x - 32, y - 96, x + 32, y - 96, x + 32, y - 52); g.quadraticCurveTo(x, y - 62, x - 32, y - 52); g.fill();
}

// --- 눈밭 장면 ---
const mapW = () => Math.min(240, VW * .36);
function drawMap() { // 오른쪽 위 작은 지도: 누르면 그쪽으로 이동
  const w = mapW(), x = VW - w - 14, k = w / W, y = 66;
  g.fillStyle = '#0c1033cc'; g.beginPath(); g.roundRect(x - 5, 9, w + 10, 64, 10); g.fill();
  const p = [[x, y]]; for (let i = 0; i < N; i += 9) p.push([x + i * COL * k, y - 4 - (hill[i] + h[i]) * k]); p.push([x + w, y]); poly(p, '#dfe8ff');
  poly([[x + TX * k - 5, y - 6], [x + TX * k + 5, y - 6], [x + TX * k, y - 26]], '#3fae7c'); g.fillStyle = '#d8343f'; g.fillRect(x + CX * k - 6, y - 15, 12, 9);
  for (const s of stacks) if (!s.hide) circ(x + s.x * k, y - 7 - (GY - s.y) * k, doll(s) ? 3.5 : 2, doll(s) ? '#ff8a3d' : '#8fa0dd');
  g.strokeStyle = '#ffd97a'; g.lineWidth = 2; g.strokeRect(x + cam * k, 13, VW * k, 56);
}
const order = () => (held ? [...stacks.filter(q => q !== held), held] : stacks).filter(s => !s.hide && inView(s.x, 260));
const WHITE = [1, 1, 1];
const hex = c => cache[c] ||= [1, 3, 5].map(i => (parseInt(c.slice(i, i + 2), 16) / 255) ** 1.6);
function playScene() {
  const os = order(), cb = cabin(), glow = [], lights = [{ x: cb.x - 45, y: cb.y + 40, r: 330, c: [1.5, .72, .22] }];
  if (inView(TX, 400)) {
    for (const b of bulbs()) glow.push([b.x, b.y, 0, 0, 24, ...hex(b.c).map(v => v * b.a * 1.5), 0]);
    glow.push([TX, GY - 380, 0, 0, 80, .5, .32, .1, 0]);
    lights.push({ x: TX - 60, y: GY - 80, r: 240, c: [.75, .32, .3] }, { x: TX + 70, y: GY - 90, r: 240, c: [.25, .5, .65] });
  }
  glow.push([cb.x - 45, cb.y + 35, 0, 0, 120, .4, .19, .05, 0]);
  const red = (x, y) => { glow.push([x, y, 0, 0, 38, 1.6, .16, .12, 0]); lights.push({ x, y, r: 170, c: [1.2, .12, .1] }); };
  if (rescue) red(...noseAt(rescue.px, rescue.py, rescue.rot)); if (santa) red(...noseAt(santa.x, santa.y));
  if (gift) glow.push([gift.x, gift.y, 0, 0, 70, .7, .5, .15, 0]);
  const bits = [], far = [];
  for (const f of flakes) if (inView(f.x, 10)) (f.k === 1 ? far : bits).push(f.c ? [f.x, f.y, f.vx, f.vy, f.s * 3, 1.8, 1.15, .35, 0] : [f.x, f.y, f.vx, f.vy, f.s * (f.k === 2 ? 1.5 : 1.25), ...WHITE, f.k === 2 ? .8 : .92]);
  return {
    cam, cy: 0, top: surf, amt: $('snow').value / 100 + (blz > 0 ? 1.1 : 0), lights, glow, far, bits,
    balls: os.flatMap(s => { const c = centers(s), a = s.tilt + s.flip; return c.map((p, i) => [p.x, p.y, p.r, s.balls[i].rot + a, i < c.length - 1 ? 1 : 0, i ? 1 : 0]); }),
    shades: os.map(s => [s.x, surf(s.x) + 5, s.balls[0].r, clamp(1 - (surf(s.x) - s.y) / 260, .1, 1), Math.atan(slopeAt(s.x))]),
    back() {
      if (santa) drawSleigh(santa.x, santa.y + Math.sin(T * 5) * 5, 0, true, true);
      drawCabin(); drawTree(); os.forEach(paintBack);
    },
    front() {
      os.forEach(paintFront);
      if (rescue) { const r = rescue, out = r.st === 'out' || r.st === 'fix' || r.st === 'back'; drawSleigh(r.px, r.py, r.rot, !out, r.st === 'fly' || r.st === 'leave'); if (out) santaMan(r.mx, surf(r.mx) + 5, r.st === 'fix' ? -r.side : r.st === 'out' ? -r.side : r.side, r.st === 'fix' ? 0 : T * 10, r.st === 'fix'); }
      if (gift) { chute(gift.x, gift.y); giftBox(gift.x, gift.y); }
      for (const o of items) { g.save(); g.translate(o.x, o.y); g.rotate(o.rot); drawHat(g, o.r); g.restore(); }
      os.forEach(paintBubble);
    },
    ui: drawMap
  };
}
