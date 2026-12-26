'use strict';
// 2D 붓으로 그리는 것들: 얼굴·소품·오두막·트리·산타. 눈덩이 몸통·눈밭·하늘은 gfx.js 의 셰이더가 그린다
const circ = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const poly = (p, c, w = 0) => { g.fillStyle = c; g.beginPath(); p.forEach(q => g.lineTo(...q)); g.closePath(); g.fill(); if (w) ink(g, w); };
const grad = (q, x0, y0, x1, y1, ...c) => { const l = q.createLinearGradient(x0, y0, x1, y1); c.forEach((v, i) => l.addColorStop(i / (c.length - 1), v)); return l; };
const inView = (x, m = 160) => x > cam - m && x < cam + VW + m;
const star = (x, y, r, c, rot = 0, w = r > 14 ? 3.5 : 0) => poly(Array.from({ length: 10 }, (_, i) => { const q = i % 2 ? r * .45 : r, a = i * Math.PI / 5 - Math.PI / 2 + rot; return [x + q * Math.cos(a), y + q * Math.sin(a)]; }), c, w);
// 늘 같은 모양이 나오는 난수
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

// --- 그림체: 연필 같은 테두리에 민무늬 색, 멍하고 어딘가 허술한 얼굴 ---
const INK = '#5d5885', wob = (n = 0) => Math.sin(Math.floor(T * 5) * 2.4 + n * 1.7); // 낙서처럼 조금씩 꿈틀거리는 선
function ink(q, w = 3.5, c = INK) { q.strokeStyle = c; q.lineWidth = Math.max(1, w * .72); q.lineJoin = q.lineCap = 'round'; q.stroke(); }
const fill = (q, c, w) => { q.fillStyle = c; q.fill(); ink(q, w); };
const oval = (q, x, y, a, b, c, w, rot = 0) => { q.beginPath(); q.ellipse(x, y, a, b, rot, 0, TAU); fill(q, c, w); };
let mood = '', seed = 0, tint = '#ee8f93'; // 지금 그리는 눈사람의 기분('' | 'scared' | 'dizzy')과 생김새
function eye(q, x, y, r) { // 아무 생각 없는 점눈
  if (mood === 'dizzy') { q.beginPath(); for (const d of [-1, 1]) { q.moveTo(x - r, y - r * d); q.lineTo(x + r, y + r * d); } return ink(q, r * .8, '#4a4570'); }
  if (mood === 'hot') { q.beginPath(); q.moveTo(x - r * 1.2, y); q.lineTo(x + r * 1.2, y); ink(q, r * .7, '#4a4570'); q.beginPath(); q.arc(x, y, r * .75, 0, Math.PI); q.fillStyle = '#4a4570'; return q.fill(); } // 게슴츠레
  if (mood === 'scared') return oval(q, x, y, r * 1.25, r * 1.35, '#fff', r * .7);
  q.fillStyle = '#4a4570'; q.beginPath(); q.ellipse(x, y, r * .85, r, 0, 0, TAU); q.fill();
}
function drawHat(q, r) { // 찌그러진 모자
  const w = Math.max(1.5, r * .08);
  q.beginPath(); q.moveTo(-r * .42, 0); q.lineTo(-r * .5, -r * .5); q.quadraticCurveTo(-r * .1, -r * .95, r * .44, -r * .74); q.lineTo(r * .42, 0); q.closePath(); fill(q, '#8d86bf', w);
  q.beginPath(); q.moveTo(-r * .43, -r * .05); q.lineTo(-r * .45, -r * .26); q.lineTo(r * .43, -r * .26); q.lineTo(r * .42, -r * .05); q.closePath(); fill(q, '#f6d684', w);
  oval(q, 0, 0, r * .74, r * .13, '#8d86bf', w);
}
const ACC = { // 모두 반지름 r 기준의 눈덩이 좌표계에서 그린다
  arms(q, r) {
    const up = mood === 'scared' ? -.9 : 0, f = wob(seed) * .05;
    for (const [w, c] of [[.17, INK], [.08, '#cda17f']]) for (const d of [-1, 1]) {
      const e = -.45 + up * .7 + f * d + (d > 0 ? -.2 : .12), X = d * r * 1.6, Y = r * e;
      q.beginPath(); q.moveTo(d * r * .85, -r * .1); q.quadraticCurveTo(d * r * 1.2, r * .1, X, Y); for (const z of [-.24, .02, .26]) { q.moveTo(X, Y); q.lineTo(X + d * r * .2, Y - r * .22 + r * z * 1.1); } ink(q, Math.max(1, r * w), c);
    }
  },
  scarf(q, r, w) {
    const f = w * r * .6, z = Math.sin(T * 9) * w * r * .14, l = Math.max(1.5, r * .08);
    q.beginPath(); q.moveTo(r * .22, r * .7); q.quadraticCurveTo(r * .4 + f * .5, r * 1.1 + z, r * .26 + f, r * 1.5 - Math.abs(f) * .5 + z); q.lineTo(r * .68 + f, r * 1.42 - Math.abs(f) * .6 + z); q.quadraticCurveTo(r * .76 + f * .5, r + z, r * .6, r * .62); q.closePath(); fill(q, tint, l);
    const band = (lw, c) => { q.beginPath(); q.moveTo(-r * .76, r * .54); q.quadraticCurveTo(0, r * 1.02, r * .76, r * .54); ink(q, r * lw, c); }; band(.42, INK); band(.28, tint);
    for (const x of [-.42, 0, .42]) { q.beginPath(); q.arc(x * r, r * (.775 - x * x * .35), r * .07, 0, TAU); q.fillStyle = '#fff3d6'; q.fill(); }
  },
  buttons(q, r) { ['#ff9f43', '#4fc3c8', '#ee8f93'].forEach((c, i) => oval(q, r * .07 * Math.sin(i * 2 + seed), (i - 1) * r * .42, r * .12, r * .12, c, Math.max(1, r * .05))); },
  mouth(q, r) { // 작고 살짝 비뚤어진 입
    const x = r * (.05 * Math.sin(seed * 5) - .06), y = r * .4, l = r * .085, k = Math.floor(seed) % 3;
    for (const d of [-1, 1]) { q.fillStyle = '#ffc9d3'; q.beginPath(); q.ellipse(d * r * .56, r * .14, r * .12, r * .075, 0, 0, TAU); q.fill(); } // 볼터치
    q.beginPath();
    if (mood === 'scared') { q.ellipse(x, y + r * .03, r * .07, r * .09, 0, 0, TAU); return fill(q, '#b9718a', l * .8); }
    if (mood === 'dizzy') { for (let i = -2; i <= 2; i++) q.lineTo(x + i * r * .08, y + (i % 2 ? r * .04 : -r * .03)); return ink(q, l); }
    if (mood === 'hot') { q.moveTo(x - r * .13, y + r * .06); q.quadraticCurveTo(x, y - r * .05, x + r * .14, y + r * .08); return ink(q, l); }
    if (k === 0) { q.moveTo(x - r * .14, y - r * .01); q.quadraticCurveTo(x, y + r * .1, x + r * .15, y - r * .04); } // 어설픈 미소
    else if (k === 1) { q.moveTo(x - r * .11, y + r * .02); q.lineTo(x + r * .12, y); } // 무표정
    else { q.ellipse(x, y + r * .02, r * .06, r * .05, 0, 0, TAU); return fill(q, '#b9718a', l * .8); } // 헤…
    ink(q, l);
  },
  eyes(q, r) {
    if (!mood && Math.sin(T * .8 + seed) > .985) { q.beginPath(); for (const d of [-1, 1]) { q.moveTo(d * r * .34 - r * .09, -r * .14); q.lineTo(d * r * .34 + r * .09, -r * .14); } return ink(q, r * .08, '#4a4570'); } // 느리게 깜빡
    const o = .035 * Math.sin(seed * 4); eye(q, -r * .36, -r * (.15 + o), r * .1); eye(q, r * .33, -r * (.15 - o), r * .088); // 멀찍하고 짝짝이
  },
  nose(q, r) { // 짧고 뭉툭한 당근
    const b = .06 * Math.sin(seed * 3); q.beginPath(); q.moveTo(-r * .03, -r * .05); q.quadraticCurveTo(-r * .14, r * .05, -r * .03, r * .15); q.quadraticCurveTo(r * .24, r * (.17 + b), r * .44, r * (.08 + b)); q.quadraticCurveTo(r * .46, r * (.02 + b), r * .4, r * (.01 + b)); q.quadraticCurveTo(r * .2, -r * .03, -r * .03, -r * .05); q.closePath(); fill(q, '#f7a964', r * .07);
  },
  hat(q, r) { q.save(); q.translate(r * .14, -r * .88); q.scale(.8, .8); q.rotate(.1 + .1 * Math.sin(seed)); drawHat(q, r); q.restore(); }
};
function ballBody(q, x, y, r) { // GPU 를 못 쓸 때와 단추 그림용 몸통
  q.beginPath(); q.arc(x, y, r - 1.5, 0, TAU); fill(q, '#fff', Math.max(2, Math.min(3.5, r * .1)));
}
function cracks(q, r, d) { // 다친 만큼 금이 간다
  q.beginPath();
  for (let i = 0; i < (d > .65 ? 4 : d > .4 ? 2 : 1); i++) { const a = -2.4 + i * 1.75, X = Math.cos(a), Y = Math.sin(a); q.moveTo(X * r * .94, Y * r * .94); for (let k = 1; k <= 4; k++) { const u = .94 - k * .12, z = (k % 2 ? .11 : -.09); q.lineTo(r * (X * u - Y * z), r * (Y * u + X * z)); } }
  ink(q, Math.max(1.2, r * .055));
}
function ballFront(q, x, y, b, w = 0, tilt = 0, dir = 1, goggles = false) {
  const r = b.r; seed = b.k || 0;
  q.save(); q.translate(x, y); q.rotate(tilt);
  if (b.cap > 1.5 && !b.acc.hat) { const c = Math.min(b.cap, 12) * Math.min(1, r / 40); q.beginPath(); q.moveTo(-r * .72, -r * .66); q.quadraticCurveTo(-r * .5, -r - c, 0, -r - c); q.quadraticCurveTo(r * .5, -r - c, r * .72, -r * .66); q.quadraticCurveTo(r * .4, -r * .62, r * .25, -r * .78); q.quadraticCurveTo(0, -r * .62, -r * .3, -r * .78); q.quadraticCurveTo(-r * .45, -r * .6, -r * .72, -r * .66); fill(q, '#e4f1ff', 2.5); }
  q.rotate(b.rot); if (b.dmg > .15) cracks(q, r, b.dmg); q.scale(dir, 1);
  const sag = b.full ? Math.min(.3, (1 - r / b.full) * .7) : 0; // 녹을수록 얼굴이 흘러내린다
  q.save(); q.translate(0, r * sag);
  for (const k in ACC) if (k !== 'arms' && k !== 'hat' && b.acc[k]) ACC[k](q, r, w * dir);
  q.restore();
  if (mood === 'hot' && b.acc.eyes) { const u = (T * .5 + seed) % 1, y = r * (-.5 + u * .7); q.beginPath(); q.moveTo(r * .68, y - r * .14); q.quadraticCurveTo(r * .82, y + r * .08, r * .68, y + r * .09); q.quadraticCurveTo(r * .54, y + r * .08, r * .68, y - r * .14); fill(q, '#a9dcf5', r * .05); } // 땀
  if (goggles) { q.beginPath(); q.roundRect(-r * .66, -r * .52, r * 1.32, r * .5, r * .2); fill(q, '#f6d684', r * .1); q.beginPath(); q.moveTo(-r * .4, -r * .16); q.lineTo(-r * .16, -r * .4); ink(q, r * .08, '#fff'); }
  if (b.acc.hat) { q.translate(0, r * sag * .5); q.rotate(sag * .6); ACC.hat(q, r); }
  q.restore();
  if (mood === 'dizzy' && b.acc.eyes) for (let i = 0; i < 3; i++) { const a = T * 5 + i * TAU / 3; star(x + Math.cos(a) * r * 1.1, y - r * 1.35 + Math.sin(a) * r * .28, Math.max(5, r * .2), '#f6d684', a, 1.5); } // 머리 위를 도는 별
}
function planks(q, L) { // 스키 한 켤레. 앞코가 휘어 있다
  for (const [y, , d] of [[-6, 0, '#3fb0b5'], [0, 0, '#5fd6d3']]) for (const [w, col] of [[9, INK], [4.5, d]]) { q.strokeStyle = col; q.lineWidth = w; q.lineCap = 'round'; q.beginPath(); q.moveTo(-L, y); q.lineTo(L * .8, y); q.quadraticCurveTo(L * 1.05, y, L * 1.12, y - 13); q.stroke(); }
}

// --- 눈사람 한 묶음: 뒤쪽(팔·짊어진 스키)과 앞쪽(얼굴·소품) ---
const setMood = s => { mood = s.dz > 0 ? 'dizzy' : !s.ski && (s === held || Math.abs(s.lean) > .07 || (s.air && Math.abs(s.vy) > 260)) ? 'scared' : heat > .3 && !mini ? 'hot' : ''; };
function paintBack(s) {
  if (s.hide) return;
  setMood(s); const c = centers(s), a = s.tilt + s.flip;
  if (s.ski && s.auto?.carry) { g.save(); g.translate(c[0].x - s.dir * s.balls[0].r * .2, c.at(-1).y + c.at(-1).r * .4); g.scale(s.dir, 1); g.rotate(-1.05); planks(g, s.balls[0].r * 1.35); g.restore(); }
  c.forEach((p, i) => { const b = s.balls[i]; if (b.acc.arms) { g.save(); g.translate(p.x, p.y); g.rotate(b.rot + a); ACC.arms(g, b.r); g.restore(); } });
}
function paintFront(s) {
  if (s.hide) return;
  tint = net?.tint(s) || '#ee8f93'; setMood(s); const c = centers(s), a = s.tilt + s.flip, w = clamp(wind - s.vx / 330, -1.5, 1.5), ride = s.ski && !s.auto?.carry, r0 = s.balls[0].r;
  c.forEach((p, i) => {
    // 셰이더 몸통이 뒤에 깔리므로, 가려져야 할 앞선 그림을 몸통 모양으로 지운다
    if (GPU) { g.globalCompositeOperation = 'destination-out'; circ(p.x, p.y, p.r * .985, '#000'); g.globalCompositeOperation = 'source-over'; } else ballBody(g, p.x, p.y, p.r);
    ballFront(g, p.x, p.y, s.balls[i], w, a, s.dir, ride && i === c.length - 1);
  });
  tint = '#ee8f93'; if (!ride) return;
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

function cabinArt(q) { // 삐딱한 오두막. 왼쪽 위가 (CX-120, 처마-110)
  q.beginPath(); q.moveTo(34, 104); q.lineTo(120, 26); q.lineTo(206, 104); q.lineTo(210, 258); q.lineTo(26, 258); q.closePath(); fill(q, '#cda17f', 4);
  q.beginPath(); for (let y = 128; y < 250; y += 26) { q.moveTo(36, y); q.quadraticCurveTo(80, y + 4, 128, y); } ink(q, 3, '#a3683f');
  q.beginPath(); q.moveTo(48, 126); q.lineTo(104, 122); q.lineTo(102, 168); q.lineTo(52, 170); q.closePath(); fill(q, '#ffe07a', 4); q.beginPath(); q.moveTo(77, 125); q.lineTo(77, 168); q.moveTo(51, 147); q.lineTo(102, 145); ink(q, 3.5);
  q.beginPath(); q.roundRect(136, 118, 48, 150, [20, 20, 0, 0]); fill(q, '#ee8f93', 4); oval(q, 174, 190, 4, 4, '#f6d684', 2.5); oval(q, 160, 146, 12, 12, '#6cc38a', 7); 
  q.beginPath(); q.moveTo(162, 70); q.lineTo(160, 16); q.lineTo(188, 14); q.lineTo(188, 92); q.closePath(); fill(q, '#b9a3c9', 4); oval(q, 174, 13, 20, 7, '#fff', 3.5);
}
function drawCabin() {
  const c = cabin(); if (!inView(c.x, 260)) return;
  for (let i = 0; i < 9; i++) { const a = (T * .13 + i / 9) % 1; circ(c.x + 54 + wind * 190 * a * a + Math.sin(a * 9 + i) * 5, c.y - 112 - a * 130, 7 + a * 26, `rgba(255,255,255,${.6 * (1 - a) * Math.min(1, a * 6)})`); }
  stamp(cached('cabin', 240, 260, cabinArt), c.x - 120, c.y - 110);
  if (stacks.some(s => s.hide)) { g.fillStyle = '#ffe07a'; g.fillRect(c.x + 18, c.y + 11, 44, 110); }
  const e = roof.n - 1, X = i => c.x - c.w / 2 + i / e * c.w;
  g.lineJoin = 'round'; for (const [w, col, o] of [[15, INK, 0], [8, '#a3683f', 0]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(X(0), c.y + o); g.lineTo(c.x, c.y - c.p + o); g.lineTo(X(e), c.y + o); g.stroke(); }
  const p = []; for (let i = 0; i <= e; i++) p.push([X(i), roofY(c, i) - roof.d[i] - 4]); for (let i = e; i >= 0; i--) p.push([X(i) + (i - e / 2) * .1, roofY(c, i) + 2 + 2.5 * Math.sin(i * .9)]);
  poly(p, '#fff', 3.5);
}
function treeArt(q) { // 가운데가 x=180, 꼭대기가 y=20
  q.beginPath(); q.rect(163, 380, 34, 50); fill(q, '#b97a50', 4);
  for (let k = TIERS - 1; k >= 0; k--) {
    const y = 20 + k * 60, w = 44 + k * 23, b = y + 92, n = 3 + k;
    q.beginPath(); q.moveTo(180, y - 4); q.quadraticCurveTo(180 + w * .4, y + 60, 180 + w, b); for (let i = 0; i < n; i++) { const x = 180 + w - 2 * w * (i + 1) / n; q.quadraticCurveTo(x + w / n, b + 20, x, b); } q.quadraticCurveTo(180 - w * .4, y + 60, 180, y - 4); q.closePath(); fill(q, k % 2 ? '#8cc4a4' : '#7cb797', 4);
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
      if (l > .12) { const f = .72, x = t.x + d * t.w * f * .8, y = t.y + t.h * f * .86, r = 6 + 13 * l; g.beginPath(); g.ellipse(x, y, r * 1.35, r * .6, d * .75, 0, TAU); fill(g, '#fff', 3); }
    }
  }
  for (const o of ornaments) oval(g, TX + o.x, GY + o.y, 9, 9, o.c, 3);
  star(TX, GY - 380, 25, '#f6d684', Math.sin(T * 2) * .15);
  g.restore();
  for (const b of bulbs()) oval(g, b.x, b.y, 5, 5, b.a > .6 ? b.c : '#fff3d6', 2.5);
}

// --- 산타와 루돌프 ---
function santaMan(x, y, dir, walk, work) { // (x, y) = 발밑
  g.save(); g.translate(x, y - Math.abs(Math.sin(walk)) * 8); g.rotate(Math.sin(walk) * .12); g.scale(dir, 1); mood = ''; seed = 1;
  for (const d of [-1, 1]) oval(g, d * 10 + Math.sin(walk) * d * 6, -5, 10, 6, '#5a5178', 3);
  oval(g, 0, -34, 29, 28, '#ee8f93', 3.5); g.beginPath(); g.moveTo(-28, -30); g.quadraticCurveTo(0, -20, 28, -30); ink(g, 6); circ(2, -25, 5, '#f6d684');
  const a = work ? -1.1 + Math.sin(T * 13) * .8 : .5 + Math.sin(walk) * .6;
  g.save(); g.translate(18, -44); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.lineTo(22, 0); ink(g, 15); ink(g, 9, '#ee8f93'); if (work) { g.beginPath(); g.moveTo(27, 10); g.lineTo(27, -20); ink(g, 8); ink(g, 4, '#cda17f'); g.beginPath(); g.rect(15, -34, 25, 15); fill(g, '#c3cbe6', 3); } oval(g, 27, 0, 7, 7, '#6cc38a', 3); g.restore();
  oval(g, 3, -68, 18, 16, '#ffdcc2', 3.5);
  g.beginPath(); g.moveTo(-15, -66); g.quadraticCurveTo(-20, -40, 2, -36); g.quadraticCurveTo(26, -38, 21, -64); g.quadraticCurveTo(4, -54, -15, -66); fill(g, '#fff', 3.5);
  eye(g, -4, -72, 2.6); eye(g, 11, -73, 2.3); oval(g, 4, -65, 4.5, 3.8, '#ffb9a8', 2.5);
  g.beginPath(); g.moveTo(-17, -80); g.quadraticCurveTo(-8, -112, -30, -98 + 3 * wob()); g.quadraticCurveTo(2, -122, 20, -81); g.closePath(); fill(g, '#ee8f93', 3.5); g.beginPath(); g.roundRect(-19, -87, 42, 10, 5); fill(g, '#fff', 3); oval(g, -30, -97 + 3 * wob(), 6, 6, '#fff', 3); g.restore();
}
const noseAt = (x, y, rot = 0) => { const u = 194, v = -31; return [x + u * Math.cos(rot) - v * Math.sin(rot), y + u * Math.sin(rot) + v * Math.cos(rot)]; };
function drawSleigh(x, y, rot, rider, run) {
  g.save(); g.translate(x, y); g.rotate(rot); mood = '';
  g.beginPath(); g.moveTo(20, 0); g.quadraticCurveTo(80, 10, 150, -14); ink(g, 3);
  for (let i = 0; i < 2; i++) { // 순록. 앞이 루돌프
    const a = 78 + i * 74, b = -9 - i * 5, l = run ? Math.sin(T * 14 + i) * 9 : 0; seed = i * 2;
    for (const [w, c] of [[9, INK], [4.5, '#cda17f']]) { g.beginPath(); for (const [q, d] of [[14, 1], [6, -1], [-14, -1], [-7, 1]]) { g.moveTo(a + q, b + 6); g.lineTo(a + q + l * d, b + 24); } ink(g, w, c); }
    g.beginPath(); for (const d of [-5, 6]) { g.moveTo(a + 24 + d, b - 28); g.lineTo(a + 20 + d * 2.2, b - 46); g.moveTo(a + 22 + d * 1.6, b - 38); g.lineTo(a + 22 + d * 3, b - 40); } ink(g, 3.5, '#8a5a8f');
    oval(g, a, b, 24, 14, '#d99a68', 3.5); oval(g, a + 25, b - 19, 17, 13, '#d99a68', 3.5, .15); eye(g, a + 18, b - 22, 2.4); eye(g, a + 31, b - 23, 2.1);
    oval(g, a + 42, b - 17, i ? 7 : 4, i ? 6.5 : 4, i ? '#ff4d5e' : '#5a5178', 2.5); g.beginPath(); g.arc(a + 32, b - 13, 5, .3, 2.2); ink(g, 2.5);
  }
  oval(g, -38, -20, 22, 21, '#cda17f', 3.5); giftBox(-40, -40, .55);
  if (rider) { g.save(); g.translate(0, 20); g.scale(.82, .82); santaMan(0, 0, 1, 0, false); g.restore(); }
  g.beginPath(); g.moveTo(-62, -26); g.quadraticCurveTo(-52, -4, -20, -5); g.lineTo(12, -5); g.quadraticCurveTo(30, -6, 36, -24); g.quadraticCurveTo(44, 10, 20, 13); g.lineTo(-44, 13); g.quadraticCurveTo(-66, 8, -62, -26); fill(g, '#ee8f93', 3.5);
  for (const [w, c] of [[8, INK], [4, '#f6d684']]) { g.beginPath(); g.moveTo(-60, 22); g.lineTo(30, 22); g.quadraticCurveTo(54, 22, 48, 4); ink(g, w, c); }
  g.restore();
}
function giftBox(x, y, z = 1, c = '#6cc38a', ribbon = '#f6d684') {
  g.save(); g.translate(x, y); g.scale(z, z); g.rotate(.06 * wob(x)); g.beginPath(); g.rect(-17, -14, 34, 28); fill(g, c, 3.5); g.fillStyle = ribbon; g.fillRect(-3.5, -12, 7, 24);
  oval(g, -8, -19, 8, 5, ribbon, 3, .5); oval(g, 8, -19, 8, 5, ribbon, 3, -.5); g.restore();
}
function chute(x, y, c = '#ee8f93') {
  g.beginPath(); for (const d of [-28, 0, 28]) { g.moveTo(x + d, y - 54); g.lineTo(x, y - 16); } ink(g, 2);
  g.beginPath(); g.moveTo(x - 32, y - 52); g.bezierCurveTo(x - 32, y - 98, x + 32, y - 98, x + 32, y - 52); g.quadraticCurveTo(x + 21, y - 62, x + 11, y - 52); g.quadraticCurveTo(x, y - 62, x - 11, y - 52); g.quadraticCurveTo(x - 21, y - 62, x - 32, y - 52); fill(g, c, 3.5);
}

// --- 뒷배경: 색종이를 오려 붙인 듯한 하늘과 언덕 ---
const rgb = c => cache[c] ||= [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, u) => { const p = rgb(a), q = rgb(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * u).toString(16).padStart(2, '0')).join(''); };
const SKY = { night: ['#525c9e', '#676fb2', '#8785c0', '#ab9aca', '#cdb5d2'], dawn: ['#8d97cf', '#b5a9d6', '#dcb4d0', '#f4c3b8', '#fbdcb2'], day: ['#94cbec', '#abd7f0', '#c4e3f3', '#dbeef4', '#f4f1e4'] };
const daylight = () => ease((sunAt(tod) + .12) / .5);
function backdrop(C) {
  const e = sunAt(tod), L = daylight(), dawn = Math.exp(-((e / .3) ** 2)), tone = (n, d) => mix(n, d, L);
  SKY.night.forEach((c, k) => { g.fillStyle = mix(tone(c, SKY.day[k]), SKY.dawn[k], dawn * .85); g.beginPath(); g.moveTo(0, H); g.lineTo(0, 0); for (let x = 0; x <= VW + 40; x += 40) g.lineTo(x, k ? GY * (.12 + k * .17) + 9 * Math.sin(x * .011 + k * 2 + C * .0004) : 0); g.lineTo(VW, H); g.fill(); });
  g.globalAlpha = 1 - L; if (L < 1) for (let i = 0; i < 26; i++) { const x = ((i * 197.3 - C * .02) % (VW + 40) + VW + 40) % (VW + 40) - 20, y = 20 + (i * 83.7) % (GY * .42); star(x, y, 3 + i % 3 + Math.sin(T * 2 + i), '#fff3b8', i, 0); } g.globalAlpha = 1;
  // 해와 달이 번갈아 왼쪽에서 떠서 오른쪽으로 진다
  const sun = tod < .5, u = tod * 2 % 1, mx = VW * (.1 + .8 * u), my = GY * .8 - Math.sin(u * Math.PI) * (GY * .8 - 125); seed = sun ? 6 : 7; mood = '';
  g.save(); g.translate(mx, my);
  if (sun) { g.save(); g.rotate(T * .15); for (let i = 0; i < 10; i++) { g.rotate(TAU / 10); poly([[-8, -52], [8, -52], [0, -70 - 4 * wob(i)]], '#ffd98a', 3); } g.restore(); }
  oval(g, 0, 0, 44, 43, sun ? '#ffd98a' : '#ffe9a0', 4); ACC.eyes(g, 38); ACC.mouth(g, 38); g.restore();
  [['#a9a9d6', '#cbdff0', .08, 210, 60, 5], ['#98a5d3', '#b7d3e8', .2, 120, 36, 9]].forEach(([n, d, p, up, a, f], k) => { g.beginPath(); g.moveTo(-9, H); for (let x = -9; x <= VW + 12; x += 12) { const w = (x + C * p) * .001 * f; g.lineTo(x, GY - up - a * Math.sin(w) - a * .5 * Math.sin(w * 2.3 + k)); } g.lineTo(VW + 12, H); fill(g, tone(n, d), 3.5); });
  const sp = 74, o = C * .4, pines = [tone('#7f95c2', '#9cc6b4'), tone('#7489b8', '#8bb9a6')]; for (let i = Math.floor(o / sp) - 1; i < (o + VW) / sp + 1; i++) { const r = Math.abs(Math.sin(i * 12.9)), x = i * sp - o + r * 30, y = GY - 24, t = 60 + r * 46; g.beginPath(); g.moveTo(x, y - t); g.quadraticCurveTo(x + 9, y - t * .4, x + 25, y); g.lineTo(x - 25, y); g.quadraticCurveTo(x - 9, y - t * .4, x, y - t); fill(g, pines[i & 1], 3.5); }
  g.fillStyle = tone('#b9c6e6', '#e3eef6'); g.fillRect(0, GY - 26, VW, H);
}

// --- 눈밭 장면 ---
const mapW = () => Math.min(240, VW * .36);
function drawMap() { // 오른쪽 위 작은 지도: 누르면 그쪽으로 이동
  const w = mapW(), x = VW - w - 14, k = w / W, y = 66;
  g.fillStyle = '#0c1033cc'; g.beginPath(); g.roundRect(x - 5, 9, w + 10, 64, 10); g.fill();
  const p = [[x, y]]; for (let i = 0; i < N; i += 9) p.push([x + i * COL * k, y - 4 - (hill[i] + h[i]) * k]); p.push([x + w, y]); poly(p, '#dfe8ff');
  poly([[x + TX * k - 5, y - 6], [x + TX * k + 5, y - 6], [x + TX * k, y - 26]], '#3fae7c'); g.fillStyle = '#d8343f'; g.fillRect(x + CX * k - 6, y - 15, 12, 9);
  for (const s of stacks) if (!s.hide) circ(x + s.x * k, y - 7 - (GY - s.y) * k, doll(s) ? 3.5 : 2, doll(s) ? '#ff8a3d' : '#8fa0dd');
  g.strokeStyle = '#ffd97a'; g.lineWidth = 2; g.strokeRect(x + cam * k, 13, VW * k, 56); net?.map(x, k);
}
const order = () => (held ? [...stacks.filter(q => q !== held), held] : stacks).filter(s => !s.hide && inView(s.x, 260));
const WHITE = [1, 1, 1];
function playScene() {
  const os = order(), bits = [], far = [];
  for (const f of flakes) if (inView(f.x, 10)) (f.k === 1 ? far : bits).push(f.c ? [f.x, f.y, f.vx, f.vy, f.s * 1.5, ...(f.c === 'water' ? [.55, .8, .95] : [1, .83, .37]), 1] : [f.x, f.y, f.vx, f.vy, f.s * (f.k === 2 ? 1.5 : 1.25), ...WHITE, 1]);
  return {
    cam, cy: 0, top: surf, bed: x => GY - base[ci(x)], amt: snowAmt(), far, bits,
    balls: os.flatMap(s => { const c = centers(s), a = s.tilt + s.flip; return c.map((p, i) => [p.x, p.y, p.r, s.balls[i].rot + a, i < c.length - 1 ? 1 : 0, i ? 1 : 0]); }),
    shades: os.map(s => [s.x, surf(s.x) + 5, s.balls[0].r, clamp(1 - (surf(s.x) - s.y) / 260, .1, 1), Math.atan(slopeAt(s.x))]),
    back() {
      if (santa) drawSleigh(santa.x, santa.y + Math.sin(T * 5) * 5, 0, true, true);
      drawCabin(); drawTree(); os.forEach(paintBack);
    },
    front() {
      for (const p of puddles) if (inView(p.x, 90)) { const ice = tod > .55; g.save(); g.translate(p.x, surf(p.x) + 5); const k = slopeAt(p.x, 34), w = p.w / (1 + 4 * Math.abs(k)); g.rotate(Math.atan(k)); oval(g, 0, 0, w, Math.min(9, 3 + w * .1), ice ? '#dff3fb' : '#9fd3ee', 2.5); g.beginPath(); g.moveTo(-w * .45, -1); g.lineTo(-w * .1, -1); ink(g, 2.5, '#fff'); g.restore(); }
      os.forEach(paintFront);
      if (rescue) { const r = rescue, out = r.st === 'out' || r.st === 'fix' || r.st === 'back'; drawSleigh(r.px, r.py, r.rot, !out, r.st === 'fly' || r.st === 'leave'); if (out) santaMan(r.mx, surf(r.mx) + 5, r.st === 'fix' ? -r.side : r.st === 'out' ? -r.side : r.side, r.st === 'fix' ? 0 : T * 10, r.st === 'fix'); }
      if (gift) { chute(gift.x, gift.y); giftBox(gift.x, gift.y); }
      for (const o of items) { g.save(); g.translate(o.x, o.y); g.rotate(o.rot); g.globalAlpha = clamp(o.t, 0, 1); seed = 0; mood = ''; if (o.k === 'hat') drawHat(g, o.r); else if (o.k === 'eyes') eye(g, 0, 0, o.r * .1); else { g.translate(-o.r * (o.k === 'nose' ? .4 : 0), o.k === 'scarf' ? -o.r * .7 : 0); ACC[o.k](g, o.r, 0); } g.restore(); }
      os.forEach(paintBubble); net?.draw();
    },
    ui: drawMap
  };
}
