'use strict';
// 눈밭 놀이터: 눈·산·눈사람·스키·산타의 움직임과 조작
const $ = id => document.getElementById(id), cv = $('c');
let g;                                   // 지금 그리고 있는 2D 캔버스
const R = (a = 1, b = 0) => b + Math.random() * (a - b), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TAU = Math.PI * 2, MAXR = 85, G = 1100, W = 2700, N = W / COL + 1;
const CX = 200, TX = 570, PX = 1750;     // 오두막, 트리, 산꼭대기의 x
let VW = 900, H = 700, scale = 1, GY = 630, T = 0, wind = 0, gust = 0, blz = 0, fight = 0;
let cam = 0, camTo = null, follow = null, mt = .12, mtSaid = 0, next = 6;   // mt: 산이 자란 정도 0~1
let h = [], slide = new Array(N).fill(0);
const hill = new Array(N).fill(0);
let stacks = [], flakes = [], items = [], ornaments = [], santa = null, gift = null;
let held = null, sel = null, tool = 'hand', ptr = { x: 0, y: 0, sx: 0, vx: 0, vy: 0, down: false };
const keys = {};
const roof = { n: 57, d: new Array(57).fill(9), run: [0, 0] };
const tree = { load: [.4, .3, .5, .4, .3, .5, .4, .4, .5, .3], shake: 0, mode: 0 };
const DAY = 160;                         // 하루 길이(초)
let tod = .82, skipTo = null, heat = 0, puddles = [];
let rescue = null, rescueQ = [], breeze = 35, mini = null;

// 같이 놀 때는 여러 명이 한 눈밭을 만진다. 혼자면 players 에 나 하나뿐이다
let net = null, swap = null, uid = 0;    // net: 같이 놀기(net.js), swap: 친구 손으로 바꿔 끼운 동안 치워 둔 내 손
const me = { keys, get held() { return swap ? swap.held : held; }, set held(v) { if (swap) swap.held = v; else held = v; }, get sel() { return swap ? swap.sel : sel; }, set sel(v) { if (swap) swap.sel = v; else sel = v; }, get ptr() { return swap ? swap.ptr : ptr; }, get tool() { return swap ? swap.tool : tool; } };
let players = [me];
const holder = s => players.find(p => p.held === s);

let msgT;
function say(t) { if (net?.say(t)) return; $('msg').textContent = t; $('msg').classList.add('on'); clearTimeout(msgT); msgT = setTimeout(() => $('msg').classList.remove('on'), 2300); }
const bub = (s, t, d = 1.8) => { s.bub = t; s.bubT = T + d; net?.bub(s, t, d); };

// --- 땅과 산 ---
const bump = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
const base = [], peak = [];
for (let i = 0; i < N; i++) {
  const x = i * COL, u = Math.abs(x - PX) / 720;
  base.push(9 * Math.sin(x * .0075) + 6 * Math.sin(x * .0028 + 1));
  // 산 모양 + 양쪽 비탈의 점프대
  peak.push((u < 1 ? 385 * (1 - u) ** 1.12 * (1 - .12 * Math.sin(u * 9)) : 0) + 27 * bump(x, PX - 400, 26) + 27 * bump(x, PX + 400, 26) + 20 * bump(x, PX - 640, 24) + 20 * bump(x, PX + 640, 24));
}
const shape = () => { const k = mt * mt * (3 - 2 * mt); for (let i = 0; i < N; i++) hill[i] = base[i] + k * peak[i]; };
const ci = x => clamp(Math.round(x / COL), 0, N - 1);
const surf = x => { const i = ci(x); return GY - hill[i] - h[i]; };
function groundAt(x, r) { // 공 너비만큼 평균을 내서 덜컹거림을 줄인다
  let s = 0, n = 0;
  for (let q = -r * .5; q <= r * .5; q += COL) { s += surf(x + q); n++; }
  return s / n + Math.min(r * .12, h[ci(x)]);
}
const slopeAt = (x, d = 14) => (groundAt(x + d, 14) - groundAt(x - d, 14)) / (2 * d); // +면 오른쪽이 내리막
function deposit(x, m) { if (x >= 0 && x <= W) h[ci(x)] += m / COL; }

let quality = 1, windX = 0;
function resize() {
  const b = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2) * quality, oldG = GY;
  if (!b.width || !b.height) return;
  scale = Math.max(Math.min(b.height / 640, b.width / 620), b.width / W);
  VW = b.width / scale; H = b.height / scale; GY = H - 56;
  gfxSize(Math.round(b.width * dpr), Math.round(b.height * dpr), scale * dpr);
  for (const s of stacks) s.y += GY - oldG;
  cam = clamp(cam, 0, W - VW);
}

// --- 눈덩이와 눈사람: 눈덩이 하나도 "1단짜리" 묶음으로 똑같이 다룬다 ---
const ball = (r, acc = {}) => ({ r, rot: 0, cap: 0, ox: 0, oy: 0, dmg: 0, k: R(9), acc }) // dmg: 금 간 정도, k: 얼굴 생김새;
function mk(x, y, balls) {
  const s = { id: ++uid, x, y, vx: 0, vy: 0, balls, walk: false, dir: 1, wait: 0, cool: 0, air: true, sq: 0, tilt: 0, flip: 0, lean: 0, lv: 0, hit: 0, dz: 0, ski: false, auto: null };
  stacks.push(s); return s;
}
function centers(s) { // 각 단의 중심 좌표 (s.x, s.y 는 맨 아래 닿는 지점)
  let u = 0, p = 0;
  const us = s.balls.map((b, i) => { u += i ? (p + b.r) * .84 : b.r; p = b.r; return u; });
  const mid = (u + p) / 2, sn = Math.sin(s.tilt), cs = Math.cos(s.tilt), fs = Math.sin(s.tilt + s.flip), fc = Math.cos(s.tilt + s.flip);
  return s.balls.map((b, i) => {
    const sway = i * Math.sin(T * 9 + i) * (s.ski && !s.auto?.carry ? .3 : s.walk || s.key || s.auto ? 1.6 : .25) - i * s.vx * .01, v = us[i] - mid;
    return { x: s.x + sn * mid + fs * v + b.ox + sway * cs, y: s.y - cs * mid - fc * v + b.oy + s.sq * (i + .5) + sway * sn, r: b.r };
  });
}
function split(s, i) { // i단부터 위를 떼어 새 묶음으로
  const c = centers(s)[i], n = mk(c.x, c.y + c.r, s.balls.splice(i));
  n.dir = s.dir; n.cool = .5; calm(s);
  if (s.balls.length < 2) s.walk = s.ski = false;
  return n;
}
const calm = s => { if (s.auto) { if (s.auto.carry) s.ski = false; s.auto = null; } if (gift?.s === s) gift.s = null; if (santa?.s === s) santa.s = null; if (follow === s) follow = null; };
const drop = s => { calm(s); stacks = stacks.filter(q => q !== s); if (sel === s) sel = null; if (held === s) held = null; for (const p of players) { if (p.sel === s) p.sel = null; if (p.held === s) p.held = null; } };
function tryStack(t, s) { // s 를 t 위에 올리기
  const top = t.balls.at(-1), why = misfit(top.r, s.balls[0].r);
  if (why) { s.cool = .7; s.vy = -230; s.vx = (Math.sign(s.x - t.x) || 1) * R(190, 130); say(why); if (s.balls[0].r > top.r * 1.25) { shatter(t, t.balls.length - 1); say('납작! 너무 무거웠어요'); } return false; }
  if (top.acc.hat) { delete top.acc.hat; s.balls.at(-1).acc.hat = 1; }
  const was = centers(s), n = t.balls.length;
  t.balls.push(...s.balls);
  centers(t).slice(n).forEach((c, i) => { const b = s.balls[i]; b.ox += was[i].x - c.x; b.oy += was[i].y - c.y; });
  top.cap = 0; t.sq = 5; for (const p of players) if (p.sel === s) p.sel = t; drop(s); sel = t;
  say(t.balls.length + '단 눈사람!'); return true;
}
function scatter(s) {
  calm(s); const v = s.vx; let k = 1;
  while (s.balls.length > 1) { const n = split(s, s.balls.length - 1); n.vx = v * .8 + R(240, 110) * (k *= -1); n.vy = -R(330, 180); n.cool = 1; }
  s.walk = s.ski = false; s.tilt = s.flip = 0; s.balls[0].cap = 0;
}
// 뜻밖에 무너진 눈사람은 원래 모습을 적어 두었다가 산타가 고쳐 준다
function remember(s) {
  if (!doll(s) || s.pid || rescueQ.some(r => r.parts.some(p => s.balls.includes(p.b))) || rescue?.parts.some(p => s.balls.includes(p.b))) return;
  if (rescueQ.length < 4) rescueQ.push({ x: s.x, t: 2.6, parts: s.balls.map(b => ({ b, r: Math.max(b.r, b.full || 0), acc: { ...b.acc } })) });
}
function collapse(s) { remember(s); scatter(s); }
function roll(s, dx, max = MAXR) { // 구르면서 바닥 눈을 묻혀 커진다
  const b = s.balls[0]; b.rot += dx / b.r; b.dmg = Math.max(0, (b.dmg || 0) - Math.abs(dx) / 900); // 굴리면 금이 메워진다
  if (b.r >= max) return;
  let a = 0; const amt = Math.min(Math.abs(dx), 30) * .08;
  for (let q = -b.r * .5; q <= b.r * .5; q += COL) { const i = ci(s.x + q), d = Math.min(h[i], amt); h[i] -= d; a += d * COL; }
  b.r = Math.min(MAXR, Math.sqrt(b.r * b.r + a * 5 / Math.PI));
}
function puff(x, y, n, m = 5, sp = 160, c) {
  for (let i = 0; i < n; i++) flakes.push({ x: x + R(8, -8), y: y + R(4, -8), vx: R(sp, -sp), vy: -R(sp), m, s: R(4, 1.5), k: 2, c });
}
const doll = s => s.balls.length > 1;

function hop(s, v) { // 통통 뛰며 걷기. 오르막이면 그만큼 더 높이 뛴다
  const up = Math.max(0, -slopeAt(s.x + s.dir * 12) * s.dir);
  s.vx = s.dir * v / (1 + up * .45); s.vy = -160 - up * Math.abs(s.vx) * 1.05; s.air = true; s.wait = .06;
  h[ci(s.x)] *= .95;
}

// --- 스키 여행: 떠올리기 → 구하기(오두막/산타 선물) → 오르기 → 활강 → 만세 ---
const spot = () => findSlope(hill.map((v, i) => v + h[i]), 150, R());
function trip(s, watch) {
  s.auto = { st: 'idea', t: 1.3 }; s.walk = false; s.ski = false; s.vx = 0; bub(s, '스키 타고 싶다!', 1.3);
  if (watch) follow = s;
}
function stepAuto(s, dt) {
  const a = s.auto; a.t -= dt; a.age = (a.age || 0) + dt;
  const to = (st, t) => { a.st = st; a.t = t; a.age = 0; };
  const got = () => { s.ski = a.carry = true; const p = spot(); if (!p) { s.ski = false; bub(s, '산이 없어졌네…'); return calm(s); } a.x = p.i * COL; a.dir = p.dir; bub(s, '스키 구했다!'); to('climb', 40); };
  const walkTo = (x, v) => { if (Math.abs(s.x - x) < 14) return true; s.dir = Math.sign(x - s.x); if (!s.air && (s.wait -= dt) <= 0) hop(s, Math.min(v, Math.abs(x - s.x) * 3 + 40)); return false; };

  if (a.st === 'idea') { if (a.t < 0) { if (R() < .5 || santa || gift) to('fetch', 40); else { to('wait', 20); santa = { x: Math.max(-160, s.x - VW * .75), y: 105, s }; bub(s, '어? 저 소리는…', 2); } } }
  else if (a.st === 'wait') { if (a.got) got(); else if (a.t < 0) to('fetch', 40); }
  else if (a.st === 'fetch') { if (walkTo(CX + 42, 270)) { s.vx = 0; s.hide = true; to('inside', 1.4); } else if (a.t < 0) calm(s); }
  else if (a.st === 'inside') { if (a.t < 0) { s.hide = false; puff(s.x, s.y - 30, 12, 0); got(); } }
  else if (a.st === 'climb') { if (walkTo(a.x, 250)) { s.vx = 0; to('top', 1.3); a.carry = false; s.dir = a.dir; bub(s, '야호!', 1.2); } else if (a.t < 0) { s.ski = false; calm(s); } }
  else if (a.st === 'top') { if (a.t < 0) { s.vx = a.dir * 90; to('ride', 25); } }
  else if (a.st === 'ride') {
    s.dir = Math.sign(s.vx) || a.dir;
    if (a.age < 1.5 && Math.abs(s.vx) < 160) s.vx += a.dir * 260 * dt;
    if ((Math.abs(s.vx) < 28 && a.age > 2 && !s.air) || a.t < 0) { a.again = R() < .5; bub(s, a.again ? '한 번 더!' : '최고였어!', 1.8); s.vy = -260; s.air = true; to('done', 1.9); }
  } else if (a.st === 'done' && a.t < 0) { if (a.again) { const p = spot(); if (p) { a.x = p.i * COL; a.dir = p.dir; a.carry = true; to('climb', 40); return; } } s.ski = false; calm(s); }
}
function director(dt) {
  if (mt > .6 && mtSaid < 1) { mtSaid = 1; say('산이 높아졌어요! 누군가 스키를 타러 갈지도…'); }
  if ((next -= dt) > 0) return;
  next = R(16, 9);
  const l = stacks.filter(s => doll(s) && !s.auto && !s.pid && !holder(s) && !s.air && !s.ski && !s.key);
  if (!l.length) return;
  const s = l[Math.floor(R(l.length))];
  if (spot() && stacks.filter(q => q.auto).length < 2) trip(s, !ptr.down && T - (ptr.last ?? -9) > 4);
  else if (s.balls.at(-1).acc.mouth) bub(s, heat > .3 ? ['더워…', '나 녹는 중', '그늘 어디 없나', '해 좀 꺼 줘', '흐물흐물…'][Math.floor(R(5))] : ['눈 더 와라!', '코가 간질간질해', '메리 크리스마스!', '산이 생기면 좋겠다', '당근 먹지 마세요'][Math.floor(R(5))], 2.4);
}
function stepSanta(dt) {
  if (santa) {
    santa.x += 420 * dt; if (R() < .6) flakes.push({ x: santa.x - 60, y: santa.y + 8, vx: -40, vy: 20, m: 0, s: R(2.4, 1), k: 2, c: '#ffd97a' });
    if (santa.s && santa.x >= santa.s.x) { gift = { x: santa.s.x, y: santa.y + 20, vy: 0, s: santa.s }; santa.s = null; }
    if (santa.x > W + 300) santa = null;
  }
  if (gift) {
    gift.vy = Math.min(gift.vy + 300 * dt, 190); gift.y += gift.vy * dt; const s = gift.s;
    if (s) { gift.x = s.x; const c = centers(s).at(-1); if (gift.y > c.y - c.r - 12) { puff(gift.x, gift.y, 26, 0, 200, '#ffd97a'); if (s.auto) s.auto.got = true; gift = null; } }
    else if (gift.y > surf(gift.x)) { puff(gift.x, gift.y, 14, 0, 120, '#ffd97a'); gift = null; }
  }
}

const ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
function stepRescue(dt) {
  if (!rescue) {
    if (fight > 0 || !rescueQ.length || (rescueQ[0].t -= dt) > 0) return;
    const r = rescueQ.shift(), home = stacks.find(s => s.balls[0] === r.parts[0].b);
    if (home && home.balls.length >= r.parts.length) return; // 이미 직접 고쳤다
    const x = clamp(r.x, 60, W - 60), side = x > 460 ? -1 : 1;
    rescue = { ...r, x, side, st: 'fly', t: 0, n: 0, sx: x + (side < 0 ? -270 : 165), mx: 0 };
    say('딸랑딸랑… 산타 구조대 출동!');
    if (!ptr.down && T - (ptr.last ?? -9) > 2) { follow = null; camTo = clamp(x - VW / 2, 0, W - VW); }
  }
  const r = rescue, go = st => { r.st = st; r.t = 0; }, land = surf(r.sx) - 20; r.t += dt;
  const stand = r.x + r.side * (r.parts[0].r + 34);
  if (r.st === 'fly') { const u = ease(r.t / 3.4); r.px = r.sx - 1000 * (1 - u); r.py = land - 470 * (1 - u) ** 1.5; r.rot = .3 * (1 - u); if (r.t > 3.4) { puff(r.px, r.py + 18, 22, 1, 190); go('out'); } }
  else if (r.st === 'out') { r.mx = r.px + (stand - r.px) * ease(r.t / 1.3); if (r.t > 1.4) go('fix'); }
  else if (r.st === 'fix') {
    r.mx = stand;
    if (r.t > .75) {
      r.t = 0; const p = r.parts[r.n];
      if (!p) { const s = r.s; if (stacks.includes(s)) { sel = s; bub(s, '고마워요, 산타 할아버지!', 2.6); s.sq = 7; puff(s.x, centers(s).at(-1).y - 40, 40, 0, 260, '#ffd97a'); } say('뚝딱! 다 고쳤어요'); return go('back'); }
      // 흩어진 눈덩이를 찾아 제자리로 날려 보낸다. 사라졌으면 새로 빚는다
      const own = stacks.find(s => s.balls.includes(p.b) && s !== r.s); let from = { x: r.mx, y: surf(r.mx) - 70 }, b = p.b;
      if (own) { const i = own.balls.indexOf(b); from = centers(own)[i]; for (const p of players) if (p.held === own) p.held = null; if (i < own.balls.length - 1) split(own, i + 1).cool = 1; own.balls.splice(i); if (!own.balls.length) drop(own); }
      else b = ball(p.r);
      Object.assign(b, { r: p.r, acc: { ...p.acc }, cap: 0, dmg: 0, ox: 0, oy: 0, slow: true });
      if (!r.n || !stacks.includes(r.s)) { r.s = mk(r.x, groundAt(r.x, b.r), [b]); r.s.air = false; } else r.s.balls.push(b);
      r.s.cool = 2; const c = centers(r.s).at(-1); b.ox = from.x - c.x; b.oy = from.y - c.y;
      puff(from.x, from.y, 14, 0, 160, '#ffd97a'); r.n++;
    }
  } else if (r.st === 'back') { r.mx = stand + (r.px - stand) * ease(r.t / 1.3); if (r.t > 1.4) { puff(r.px, r.py + 18, 22, 1, 190); go('leave'); } }
  else { const u = r.t / 3; r.px = r.sx + 1150 * u * u; r.py = land - 560 * u ** 1.6; r.rot = -.32 * Math.min(1, u * 3); if (r.t > 3) { rescue = null; if (rescueQ[0]) rescueQ[0].t = 1; } }
  if (r.st === 'fly' || r.st === 'leave') flakes.push({ x: r.px - 50, y: r.py + 14, vx: -60, vy: 10, m: 0, s: R(2.6, 1), k: 2, c: '#ffd97a' });
}

function stepStack(s, dt) {
  s.cool -= dt; s.hit -= dt; s.dz -= dt; s.sq *= .85;
  if (s.far) return net?.far(s, dt); // 친구가 자기 화면에서 움직이는 눈사람
  for (const b of s.balls) {
    const k = b.slow ? .95 : .8; b.ox *= k; b.oy *= k; if (Math.abs(b.ox) + Math.abs(b.oy) < 1) b.slow = false;
    if (b.cap > 11) { // 머리에 눈이 많이 쌓이면 양옆으로 흘러내린다
      const c = centers(s)[s.balls.indexOf(b)];
      puff(c.x - b.r * .7, c.y - b.r * .5, 6, b.r * .5, 50); puff(c.x + b.r * .7, c.y - b.r * .5, 6, b.r * .5, 50); b.cap = 2;
    }
  }
  const one = !doll(s), b0 = s.balls[0], sliding = s.ski && !s.auto?.carry;
  if (!one) for (const b of s.balls) b.rot = Math.atan2(Math.sin(b.rot), Math.cos(b.rot)) * .88;
  const own = holder(s);
  if (own) {
    s.tilt *= .8; s.flip = 0;
    const gx = clamp(own.ptr.x - s.gx, b0.r * .6, W - b0.r * .6), dx = clamp((gx - s.x) * .35, -13, 13);
    s.x += dx;
    const gy = groundAt(s.x, b0.r), ty = Math.min(gy, own.ptr.y - s.gy);
    s.y = Math.min(gy, s.y + clamp((ty - s.y) * .4, -40, 40));
    s.air = s.y < gy - 7;
    if (!s.air && one) roll(s, dx); else if (one) b0.rot += dx / b0.r * .3;
    s.vx = s.vy = 0; return;
  }
  if (s.auto) stepAuto(s, dt);
  s.key = 0;
  const pk = !one && !s.auto && players.find(p => p.sel === s && (p.keys.ArrowRight || p.keys.ArrowLeft || p.keys[' ']))?.keys;
  if (pk) { // 방향키 조종
    s.key = (pk.ArrowRight ? 1 : 0) - (pk.ArrowLeft ? 1 : 0);
    if (s.key) { s.dir = s.key; if (s === sel) follow = s; }
    if (pk[' '] && !s.air) { s.vy = Math.min(s.vy, 0) - 480; s.air = true; puff(s.x, s.y, 8); if (sliding && Math.abs(s.vx) > 200) s.flipT = .75; }
  }
  if (s.flipT > 0) { s.flipT = Math.max(0, s.flipT - dt); s.flip = Math.sign(s.vx) * TAU * (1 - s.flipT / .75); } else s.flip = 0;

  s.vy += G * dt; s.x += s.vx * dt; s.y += s.vy * dt;
  if (s.x < b0.r * .7) { s.x = b0.r * .7; s.vx = Math.abs(s.vx) * .5; s.dir = 1; }
  if (s.x > W - b0.r * .7) { s.x = W - b0.r * .7; s.vx = -Math.abs(s.vx) * .5; s.dir = -1; }
  if (Math.abs(s.vx) > 330 && !busy(s) && s.y > GY - 190 && Math.abs(s.x - TX) < 26 && !(s.hit > 0)) { // 트리에 꽈당
    const v = Math.abs(s.vx), dir = Math.sign(s.vx); s.vx *= -.4; s.hit = .5; tree.shake = 1; tree.load.forEach((_, j) => dumpTree(j)); puff(TX, s.y - b0.r, 20, 1, 220); say('트리에 꽈당!');
    if (hurt(s, 0, harm(b0.r, 60, v), -dir)) return;
  }
  const gy = groundAt(s.x, b0.r), sl = slopeAt(s.x), fast = sliding && Math.abs(s.vx) > 200;
  if (s.y >= gy) {
    const hit = s.vy - (sliding ? sl * s.vx : 0); s.y = gy; s.vy = 0;
    if (s.air && one && hit > 800) { shatter(s, 0); return; }
    if (s.air && hit > 120) { s.sq = Math.min(9, hit / 60); puff(s.x, gy, Math.min(14, hit / 45), 2); }
    if (s.air && hit > 760 && !one && !s.pid) { say('쿵! 산산조각'); s.air = false; if (hit > 900) shatter(s, 0); else collapse(s); return; }
    s.air = false;
  } else if (s.y < gy - (fast ? 1.5 : 5)) {
    if (!s.air && fast && s.vy < -70) { s.air = true; puff(s.x, gy, 10, 2); if (s.auto && R() < .7) s.flipT = .75; if (s.auto) bub(s, '이야아아!', 1); }
    s.air = true;
  } else if (!s.air) { s.y = gy; s.vy = 0; }
  if (!one && !sliding && !s.auto && !s.pid) { // 높을수록 바람에 크게 휘청이고, 버티지 못하면 무너진다
    s.lv += ((.11 * wind * Math.abs(wind) * (s.balls.length / 3) ** 2 - s.lean) * 15 - s.lv * 2.1) * dt; s.lean += s.lv * dt;
    if (Math.abs(s.lean) > .27) { s.vx = Math.sign(s.lean) * Math.max(200 + 45 * s.balls.length, Math.abs(wind) * 380); say(Math.abs(wind) > .6 ? '으악, 바람에 무너졌어요!' : '어어어… 와르르!'); collapse(s); return; }
  } else s.lean = s.lv = 0;
  s.tilt += ((sliding ? Math.atan(s.air ? clamp(s.vy / 500, -.4, .4) * Math.sign(s.vx) : sl) : s.lean) - s.tilt) * .2;

  if (!s.air) {
    if (one) { // 비탈과 바람에 밀려 구른다
      const q = (groundAt(s.x + b0.r, b0.r) - groundAt(s.x - b0.r, b0.r)) / (2 * b0.r);
      if (Math.abs(q) > .28 || Math.abs(s.vx) > 25) s.vx += q * 500 * dt;
      if (b0.r < 45 && Math.abs(wind) > .45) s.vx += wind * 420 * dt * (1 - b0.r / 60);
      s.vx *= .982; if (Math.abs(s.vx) < 4) s.vx = 0;
      if (s.vx) roll(s, s.vx * dt, 46); // 저 혼자 구를 때는 적당히만 커진다
    } else if (sliding) { // 스키 활강
      if (s.auto?.st !== 'top' && s.auto?.st !== 'done') s.vx += sl * G * .5 / (1 + sl * sl) * dt + s.key * 300 * dt;
      s.vx -= s.vx * .16 * dt; const fr = 26 * dt; s.vx = Math.abs(s.vx) < fr ? 0 : s.vx - Math.sign(s.vx) * fr;
      if (s.auto?.st === 'done') s.vx *= .9;
      s.vx = clamp(s.vx, -620, 620); s.vy = sl * s.vx;
      if (s.auto?.st === 'ride' && Math.abs(s.vx) > 230 && [400, 640].some(k => Math.abs(Math.abs(s.x - PX) - k) < Math.abs(s.vx) * dt)) { // 점프대
        s.vy = -400; s.air = true; s.flipT = .75; puff(s.x, gy, 14, 2); bub(s, '이야아아!', 1);
      }
      if (!s.auto && s.vx) s.dir = Math.sign(s.vx);
      if (Math.abs(s.vx) > 110) for (let i = 0; i < Math.abs(s.vx) / 170; i++) flakes.push({ x: s.x - s.dir * b0.r, y: gy - 3, vx: s.vx * R(.5, .1), vy: s.vy * .4 - R(170, 40), m: 1, s: R(4, 1.4), k: 2 });
    } else if (s.auto) { if (s.auto.st !== 'climb' && s.auto.st !== 'fetch') s.vx = 0; else if (s.wait > 0) s.vx = 0; }
    else if (s.dz > 0 && !s.key) s.vx *= .9; // 어질어질해서 잠깐 멈춘다
    else if (s.walk || s.key) {
      s.vx = 0; s.wait -= dt;
      if (icy(s.x) && R() < dt * 3) { s.vx = s.dir * 300; s.vy = -190; s.air = true; s.dz = 1.6; s.lv += s.dir * -.7; bub(s, '미끌!', 1); } // 언 웅덩이
      else if (s.wait <= 0) { if (!s.key && R() < .04) s.dir *= -1; hop(s, s.key ? s.pid ? 250 : 170 : 85); }
    } else s.vx *= .85;
  }
  if (Math.abs(wind) > .85 && !s.pid && s.balls.at(-1).acc.hat && R() < dt * .35) {
    const c = centers(s).at(-1); delete s.balls.at(-1).acc.hat;
    items.push({ x: c.x, y: c.y - c.r, vx: wind * 260, vy: -260, rot: 0, r: c.r, k: 'hat', t: 12 }); say('앗, 모자가 날아갔어요!');
  }
}

// --- 부딪힘과 부서짐 ---
function debris(k, c, vx) { items.push({ k, x: c.x + R(6, -6), y: c.y, vx: vx * .4 + R(170, -170), vy: -R(380, 180), rot: R(TAU), r: c.r, t: 7 }); }
function shatter(s, i, melted) { // i단이 눈으로 부서진다. 위쪽 단은 떨어지고, 부서진 만큼 눈밭에 쌓인다
  if (doll(s)) remember(s);
  const c = centers(s)[i], b = s.balls[i], n = melted ? 6 : Math.round(16 + b.r * .7), m = Math.PI * b.r * b.r / 5 / n, vx = s.vx, y = s.y;
  if (i < s.balls.length - 1) { const u = split(s, i + 1); u.vx = vx * .8; u.vy = -90; u.dz = 2; u.cool = .4; }
  s.balls.pop();
  for (let q = 0; q < n; q++) { const a = R(TAU), d = R(b.r); flakes.push({ x: clamp(c.x + d * Math.cos(a), 1, W - 1), y: c.y + d * Math.sin(a), vx: vx * .4 + 230 * Math.cos(a) * R(1, .3), vy: 200 * Math.sin(a) - R(200), m, s: R(9, 3), k: 2 }); }
  for (const k in b.acc) if (k !== 'mouth' && k !== 'arms') debris(k, c, vx);
  if (!s.balls.length) drop(s); else { s.y = y; if (!doll(s)) s.walk = s.ski = false; calm(s); }
  if (melted) say(['다 녹아 버렸어요…', '주르륵… 물이 됐어요'][Math.floor(R(2))]);
  else if (T - (shatter.t ?? -9) > 1.2) { say(['와장창! 눈이 됐어요', '퍼석!', '푸슉… 눈가루가 됐어요'][Math.floor(R(3))]); shatter.t = T; }
}
function hurt(s, i, d, dir) { // i단이 d 만큼 다치고 dir 쪽으로 휘청인다. 부서지거나 무너지면 true
  if (s.pid) { s.dz = .4; s.sq = 5; return false; } // 눈싸움 선수는 눈뭉치에만 다친다
  const b = s.balls[i]; b.dmg = (b.dmg || 0) + d; s.dz = Math.min(2.4, .9 + d * 2); s.sq = Math.min(9, 3 + d * 9);
  if (b.dmg >= 1) { shatter(s, i); return true; }
  if (doll(s) && (d > .6 || (s.ski && d > .3))) { collapse(s); return true; }
  s.lv += dir * Math.min(3.5, (.3 + d * 5) * s.balls.length / 3); // 키가 클수록 더 휘청인다
  if (doll(s) && d > .02) bub(s, ['꽁!', '아야!', '누구야?!', '어질어질…', '내 코!', '미안!'][Math.floor(R(6))], 1);
  return false;
}
// 위에서 얌전히 내려앉는 중이면 부딪힌 게 아니라 쌓는 것
const landing = (s, t) => { const c = centers(t).at(-1); return s.air && s.cool <= 0 && s.vy >= 0 && !s.auto && !s.ski && !t.ski && !t.auto && Math.abs(s.vx) < 260 && centers(s)[0].y < c.y - c.r * .5; };
const busy = s => s.auto && s.auto.st !== 'ride'; // 볼일 보러 가는 중: 남을 밀치며 지나간다
function touch(s, t) { // 가장 깊이 닿은 두 단
  let best = null; const ct = centers(t);
  centers(s).forEach((a, i) => ct.forEach((b, j) => { const d = Math.hypot(b.x - a.x, b.y - a.y) || 1, p = a.r + b.r - d; if (p > 0 && p > (best?.p ?? 0)) best = { p, i, j, nx: (b.x - a.x) / d, ny: (b.y - a.y) / d, x: a.x + (b.x - a.x) * a.r / (a.r + b.r), y: a.y + (b.y - a.y) * a.r / (a.r + b.r) }; }));
  return best;
}
function crash(s, t) {
  if (landing(s, t) || landing(t, s)) return;
  const k = touch(s, t); if (!k) return;
  const v = (s.vx - t.vx) * k.nx + (s.vy - t.vy) * k.ny; if (v < 55) return;
  const a = s.balls[k.i].r, b = t.balls[k.j].r, dir = Math.sign(k.nx) || 1, ms = s.balls.reduce((q, o) => q + o.r * o.r, 0), mt2 = t.balls.reduce((q, o) => q + o.r * o.r, 0);
  s.hit = t.hit = .35; puff(k.x, k.y, 5 + v / 30, 1, 90 + v * .3);
  const j = v * 1.5 * Math.abs(k.nx) * dir, vs = s.vx, vt = t.vx, up = Math.min(200, v * .5);
  if (!busy(s)) { s.vx = clamp(vs - j * mt2 / (ms + mt2), -700, 700); if (!s.ski) { s.vy = Math.min(s.vy, -up * mt2 / (ms + mt2)); s.air = true; } if (s.walk) s.dir = -dir; }
  if (!busy(t)) { t.vx = clamp(vt + j * ms / (ms + mt2), -700, 700); if (!t.ski) { t.vy = Math.min(t.vy, -up * ms / (ms + mt2)); t.air = true; } if (t.walk) t.dir = dir; }
  if (!busy(s)) hurt(s, k.i, harm(a, b, v), -dir);
  if (!busy(t)) hurt(t, k.j, harm(b, a, v), dir);
  if (v > 380) say(R() < .5 ? '쾅!' : '우당탕!');
}
function collide() {
  const near = (s, t) => Math.abs(s.x - t.x) < 260 && !holder(s) && !holder(t) && !s.hide && !t.hide && stacks.includes(s) && stacks.includes(t);
  const l = [...stacks];
  for (const s of l) for (const t of l) if (s !== t && near(s, t)) {
    const b = s.balls[0];
    if (s.shot && t.pid) { const cs = centers(s)[0], i = s.from === t.pid ? -1 : centers(t).findIndex(c => Math.hypot(c.x - cs.x, c.y - cs.y) < c.r + b.r + 3); if (i >= 0) net?.hit(s, t, i); continue; }
    if (s.air && s.cool <= 0 && !doll(s) && b.r < 26 && (s.from || Math.hypot(s.vx, s.vy) > 430) && !busy(t)) { // 빠르게 던진 작은 눈뭉치는 퍽 터진다
      const cs = centers(s)[0], i = centers(t).findIndex(c => Math.hypot(c.x - cs.x, c.y - cs.y) < c.r + b.r);
      if (i >= 0) { puff(cs.x, cs.y, 24, b.r, 260); const vx = s.vx; drop(s); if (!hurt(t, i, .3, Math.sign(vx)) && i > 0 && R() < .5) { remember(t); const n = split(t, i); n.vx = vx * .35; n.vy = -210; n.dz = 2; say('명중!'); } continue; }
    }
    if (!s.from && landing(s, t)) { const c = centers(t).at(-1), cs = centers(s)[0]; if (Math.hypot(c.x - cs.x, c.y - cs.y) < (c.r + b.r) * .9) tryStack(t, s); }
  }
  for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
    const s = l[i], t = l[j]; if (!near(s, t)) continue;
    if (!(s.hit > 0) && !(t.hit > 0) && s.cool < .65 && t.cool < .65 && !s.from && !t.from) crash(s, t);
    if (!stacks.includes(s) || !stacks.includes(t) || s.air || t.air || busy(s) || busy(t)) continue;
    const d = t.x - s.x, rs = s.balls[0].r, rt = t.balls[0].r, p = ((rs + rt) * .92 - Math.abs(d)) * .24 * (Math.sign(d) || 1); // 땅에서는 서로 밀어낸다
    if (p * (Math.sign(d) || 1) > 0) { s.x -= p * rt / (rs + rt); t.x += p * rs / (rs + rt); }
  }
}
function stepFight(dt) { // 눈사람끼리 눈뭉치를 포물선으로 던진다
  if (fight <= 0) return; fight -= dt;
  const l = stacks.filter(s => doll(s) && !s.auto && !holder(s));
  if (l.length < 2 || R() > dt * 2.2 || stacks.length > 40) return;
  const s = l[Math.floor(R(l.length))], t = l.filter(q => q !== s).sort((a, b) => Math.abs(a.x - s.x) - Math.abs(b.x - s.x))[0];
  const a = centers(s).at(-1), c = centers(t)[Math.floor(R(t.balls.length))], tm = clamp(Math.abs(c.x - a.x) / 620, .3, 1.3);
  const n = mk(a.x, a.y - a.r - 4, [ball(9)]);
  n.vx = (c.x - a.x) / tm * R(1.12, .9); n.vy = (c.y - a.y + a.r) / tm - G * tm / 2; n.cool = .13; n.shot = true; s.dir = Math.sign(c.x - a.x) || 1; s.sq = 4; bub(s, '받아라!', .7);
}

// --- 오두막·트리 위치 ---
const cabin = () => ({ x: CX, y: GY - 98, w: 226, p: 84 });
const roofY = (c, i) => c.y - c.p * (1 - Math.abs(i / (roof.n - 1) * 2 - 1));
const TIERS = 5, tier = k => ({ x: TX, y: GY - 372 + k * 60, w: 44 + k * 23, h: 96 });
function treeHit(x, y) {
  for (let k = 0; k < TIERS; k++) { const t = tier(k), f = (y - t.y) / t.h; if (f > 0 && f < 1 && Math.abs(x - t.x) < t.w * f) return k; }
  return -1;
}
function dumpTree(j) {
  const t = tier(j >> 1), sg = j % 2 ? 1 : -1;
  for (let i = 0; i < 16 * tree.load[j]; i++) { const f = R(1, .4); flakes.push({ x: t.x + sg * t.w * f, y: t.y + t.h * f, vx: sg * R(50), vy: 0, m: 26, s: R(5, 2), k: 2 }); }
  tree.load[j] = .05;
}

function drift(f, dt) {
  if (f.k === 2) { f.vy += 620 * dt; f.vx += (wind * 250 - f.vx) * dt * .8; }
  else { f.vy += (55 + f.s * 26 - f.vy) * dt * 2.2; f.vx += (wind * 420 + Math.sin(T * 2 + f.s * 9) * 18 - f.vx) * dt * 2; }
  f.x += f.vx * dt; f.y += f.vy * dt;
}
function stepSnow(dt) {
  blz -= dt;
  const amt = snowAmt(), rate = amt * 170 / 760 * dt, cnt = n => Math.floor(n) + (R() < n % 1);
  // 화면 근처는 눈송이로 내리고, 안 보이는 곳은 같은 양을 바로 쌓는다
  const lo = Math.max(0, cam - 80), hi = Math.min(W, cam + VW + 80);
  for (let n = cnt(rate * (hi - lo)); n > 0 && flakes.length < 5000; n--) flakes.push({ x: R(hi, lo), y: -10, vx: wind * 200, vy: 60, m: 16, s: R(3.4, 1.2), k: R() < .4 ? 1 : 0 });
  for (let n = cnt(rate * (W - hi + lo)); n > 0; n--) { let x = R(W - hi + lo); if (x > lo) x += hi - lo; deposit(x, 16); }
  mt = Math.min(1, mt + amt * .022 * dt); shape(); // 눈이 올수록 산이 다져지며 솟는다

  for (const { tool, ptr } of players) if (tool === 'pour' && ptr.down) for (let i = 0; i < 7; i++) flakes.push({ x: ptr.x + R(16, -16), y: ptr.y + R(10, -10), vx: R(30, -30), vy: 60, m: 60, s: R(5, 2), k: 2 });

  const lift = Math.abs(wind) - .3; // 바람이 세면 쌓인 눈 표면을 깎아 날린다
  if (lift > 0) for (let i = 0; i < lift * W * .02; i++) {
    const x = R(W), j = ci(x);
    if (h[j] > 4 && flakes.length < 5000) { h[j] -= .7; flakes.push({ x, y: surf(x) - 3, vx: wind * 300, vy: -R(170, 20), m: 2.8, s: R(2.4, .9), k: 3 }); }
  }

  const cb = cabin(), tops = stacks.filter(s => !s.hide).map(s => ({ ...centers(s).at(-1), b: s.balls.at(-1) }));
  for (let i = flakes.length - 1; i >= 0; i--) {
    const f = flakes[i]; let dead = false;
    drift(f, dt);
    if (f.k < 2 && (f.x < lo || f.x > hi)) f.x = f.x < lo ? hi - 1 : lo + 1; else if (f.x < 0 || f.x > W) dead = true;
    if (dead) ; else if (f.y >= surf(f.x) && f.vy > 0) { deposit(f.x, f.m); dead = true; }
    else if (f.k === 1) {
      const j = Math.round((f.x - cb.x + cb.w / 2) / cb.w * (roof.n - 1));
      if (j >= 0 && j < roof.n) { const y = roofY(cb, j) - roof.d[j]; if (f.y > y && f.y < y + 24) { roof.d[j] += f.m / COL; dead = true; } }
      const k = treeHit(f.x, f.y);
      if (!dead && k >= 0 && R() < .07) { tree.load[k * 2 + (f.x > TX)] += .035; dead = true; }
    } else if (f.k !== 2) for (const c of tops) if (f.y < c.y && Math.hypot(f.x - c.x, f.y - c.y) < c.r) { c.b.cap += f.m / c.r * .8; dead = true; break; }
    if (dead) { flakes[i] = flakes.at(-1); flakes.pop(); }
  }

  let moved = 0;
  for (let i = 0; i < 3; i++) moved += relax(h, hill, slide);
  if (moved > 3) for (let q = 0; q < 3; q++) { const j = Math.floor(R(N)); if (slide[j] > 10) flakes.push({ x: j * COL, y: surf(j * COL) - 2, vx: R(60, -60), vy: -R(70), m: 0, s: R(4, 1.5), k: 2 }); }
  for (let i = 0; i < N; i++) if (h[i] > 70) h[i] -= (h[i] - 70) * .0006; // 깊은 눈은 천천히 다져진다

  // 지붕: 한쪽에 눈이 많이 쌓이면 통째로 미끄러진다
  const mid = (roof.n - 1) / 2;
  for (let i = 1; i < roof.n - 1; i++) roof.d[i] += (roof.d[i - 1] + roof.d[i + 1] - 2 * roof.d[i]) * .12;
  for (const side of [0, 1]) {
    const sg = side ? 1 : -1;
    let sum = 0; for (let i = 0; i < mid; i++) sum += roof.d[side ? roof.n - 1 - i : i];
    if (!roof.run[side] && sum / mid > 24) roof.run[side] = mid;
    if (roof.run[side]) {
      roof.run[side]--;
      const e = side ? roof.n - 1 : 0, out = roof.d[e] * COL;
      for (let q = 0; q < 4; q++) flakes.push({ x: cb.x + sg * (cb.w / 2 + R(8)), y: cb.y - R(roof.d[e]), vx: sg * R(130, 50), vy: 40, m: out / 4, s: R(6, 2.5), k: 2 });
      for (let i = 0; i < mid; i++) { const a = side ? roof.n - 1 - i : i; roof.d[a] = roof.d[a - sg]; }
      roof.d[mid] = Math.max(2, roof.d[mid] * .9);
    }
  }
  tree.load.forEach((l, j) => { if (l > 1) dumpTree(j); });
  tree.shake *= .94;
  for (const o of items) { o.vy += 260 * dt; o.vx += wind * 300 * dt; o.x += o.vx * dt; o.y = Math.min(o.y + o.vy * dt, surf(o.x) - 4); if (o.y < surf(o.x) - 5) o.rot += dt * 6; else { o.vx *= .9; if (o.vy > 160) o.vy *= -.4; else o.vy = 0; } o.t -= dt; }
  items = items.filter(o => !(o.t < 0) && o.x > -90 && o.x < W + 90);
}

// --- 아침과 밤, 녹기와 얼기 ---
const snowAmt = () => $('snow').value / 100 * (1 - .9 * heat) + (blz > 0 ? 1.1 : 0);
const shady = x => Math.abs(x - TX) < 115 || Math.abs(x - CX) < 110; // 나무와 오두막 그늘에서는 천천히 녹는다
function wet(x, w) { const p = puddles.find(p => Math.abs(p.x - x) < 45); if (p) p.w = Math.min(70, p.w + w); else if (puddles.length < 40) puddles.push({ x, w: 6 + w }); }
function stepDay(dt) {
  const p = tod; tod = (tod + dt / DAY * (skipTo === null ? 1 : 14)) % 1;
  if (skipTo !== null && p < skipTo && tod >= skipTo) skipTo = null;
  if (tod < p) { say('아침이에요! 해가 떴어요'); for (const s of stacks) if (doll(s) && !s.auto) bub(s, ['좋은 아침!', '벌써 아침이야?', '어… 해다'][Math.floor(R(3))], 2.2); }
  if (p < .5 && tod >= .5) { say('해가 졌어요. 이제 안 녹아요'); for (const s of stacks) if (doll(s) && !s.auto) bub(s, ['휴, 살았다', '시원하다~', '나 좀 작아졌어?'][Math.floor(R(3))], 2.2); }
  heat = blz > 0 ? 0 : heatAt(tod); $('time2').textContent = tod < .5 ? '밤으로' : '아침으로';
  const amt = snowAmt();
  for (const s of [...stacks]) {
    if (holder(s) || s.pid || s.hide || s.shot || !stacks.includes(s)) continue;
    const hot = heat * (shady(s.x) ? .4 : 1);
    for (const b of s.balls) {
      b.full = Math.max(b.full || 0, b.r);
      if (hot > .03) { b.r = melt(b.r, hot, dt); b.cap = Math.max(0, b.cap - hot * 2 * dt); } else if (amt > .02) b.r = Math.min(b.full, b.r + Math.min(amt, 1) * .35 * dt); // 밤눈을 맞으면 도로 통통해진다
    }
    if (hot > .15) {
      wet(s.x, hot * dt * s.balls.length * .5);
      if (R() < hot * dt * 2.5) { const i = Math.floor(R(s.balls.length)), c = centers(s)[i]; flakes.push({ x: c.x + R(c.r, -c.r) * .8, y: c.y + c.r * .5, vx: 0, vy: 0, m: 0, s: 3, k: 2, c: 'water' }); }
      const i = s.balls.findIndex(b => b.r < 9); if (i >= 0) { wet(s.x, 14); shatter(s, i, true); }
    }
  }
  if (heat > 0) {
    for (let i = 0; i < N; i++) h[i] = Math.max(0, h[i] - heat * dt * (.5 + .042 * h[i]) * (1 + .5 * Math.sin(i * .11) * Math.sin(i * .037 + 2)));
    for (let i = 0; i < roof.n; i++) roof.d[i] = Math.max(1, roof.d[i] - heat * .3 * dt);
    tree.load.forEach((l, j) => { tree.load[j] = Math.max(0, l - heat * .02 * dt); });
    mt = Math.max(.12, mt - heat * .016 * dt); shape();
  }
  for (const q of puddles) q.w -= (tod < .5 ? .35 : .12 + amt * .5) * dt; // 낮에는 마르고, 밤에는 얼었다가 눈에 덮인다
  puddles = puddles.filter(q => q.w > 4);
}
const icy = x => tod > .55 && puddles.some(q => Math.abs(q.x - x) < q.w * .7);

function stepCam() {
  if (keys.pan) cam += keys.pan * 12;
  if (held) { if (ptr.sx < 70) cam -= 7; if (ptr.sx > VW - 70) cam += 7; }
  else if (follow) { if (!stacks.includes(follow)) follow = null; else cam += (follow.x + clamp(follow.vx * .3, -120, 120) - VW / 2 - cam) * .07; }
  else if (camTo !== null) { cam += (camTo - cam) * .12; if (Math.abs(camTo - cam) < 1) camTo = null; }
  cam = clamp(cam, 0, W - VW); ptr.x = ptr.sx + cam;
}
function step(dt) {
  T += dt; gust *= .993; windX += wind * dt;
  const w = $('wind').value / 100;
  wind = clamp(w * (1 + .25 * Math.sin(T * .9) + .15 * Math.sin(T * 2.3)) + gust, -1.4, 1.4);
  stepDay(dt); stepCam(); director(dt); stepSanta(dt); stepFight(dt); stepRescue(dt);
  if ((breeze -= dt) < 0) { breeze = R(70, 35); gust = R(1.25, .8) * (R() < .5 ? -1 : 1); say('갑자기 돌풍이 불어요!'); }
  for (const s of [...stacks]) stepStack(s, dt);
  collide();
  for (const s of [...stacks]) if (s.shot && !s.air) { puff(s.x, s.y, 7, 8); drop(s); } // 빗나간 눈뭉치는 부서진다
  stepSnow(dt);
}

// --- 도구 ---
const TOOLS = [['hand', '손'], ['eyes', '단추눈'], ['nose', '당근코'], ['mouth', '입'], ['scarf', '목도리'], ['hat', '모자'], ['buttons', '단추'], ['arms', '팔'], ['all', '한 번에 꾸미기'], ['ski', '스키'], ['walk', '걷기'], ['split', '분리'], ['orna', '트리 장식'], ['pour', '눈 붓기'], ['melt', '치우기']];
const HINT = { hand: '눈밭을 끌면 눈덩이가 굴러가요. 들어 올려서 쌓아 보세요', all: '눈사람을 누르면 한 번에 꾸며요', ski: '눈사람에게 스키를 신겨서 산 위에 내려놓아 보세요', walk: '눈사람을 누르면 걷거나 멈춰요', split: '눈사람을 누르면 단마다 떨어져요', orna: '트리를 누르면 방울이 달려요', pour: '누르고 있으면 눈이 쏟아져요. 나만의 언덕을 만들어 보세요', melt: '누른 눈사람을 눈으로 되돌려요' };
const dress = s => { const n = s.balls.length, t = s.balls.at(-1).acc; Object.assign(t, { eyes: 1, nose: 1, mouth: 1, hat: 1 }); if (n > 1) { t.scarf = 1; s.balls[n - 2].acc.arms = 1; for (let i = 0; i < n - 1; i++) s.balls[i].acc.buttons = 1; } };
function pick(t) { tool = t; for (const b of $('tools').children) b.setAttribute('aria-pressed', b.dataset.t === t); cv.style.cursor = t === 'hand' ? 'grab' : 'pointer'; }
function makeTools() {
for (const [t, name] of TOOLS) {
  const b = document.createElement('button'); b.dataset.t = t;
  if (ACC[t] || t === 'ski') {
    const c = document.createElement('canvas'); c.width = c.height = 68; const q = c.getContext('2d');
    if (t === 'ski') { q.translate(32, 40); q.rotate(-.5); planks(q, 26); }
    else { q.translate(34, t === 'hat' ? 46 : t === 'scarf' ? 26 : 36); const b = ball(t === 'arms' ? 18 : t === 'hat' ? 20 : 26, { [t]: 1 }); if (t === 'arms') ACC.arms(q, b.r); ballBody(q, 0, 0, b.r); ballFront(q, 0, 0, b); }
    b.append(c);
  }
  b.append(name); b.onclick = () => { pick(t); say(HINT[t] || '눈덩이를 누르면 ' + name + ' 달기, 다시 누르면 떼기예요'); };
  $('tools').append(b);
}
pick('hand');
}

function find(x, y) {
  for (const s of [...stacks].reverse()) { if (s.hide) continue; const c = centers(s); for (let i = c.length - 1; i >= 0; i--) if (Math.hypot(c[i].x - x, c[i].y - y) < Math.max(c[i].r, 20)) return [s, i]; }
}
const pos = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) / scale, (e.clientY - b.top) / scale]; };
const toMap = sx => { follow = null; camTo = clamp((sx - VW + mapW() + 14) / mapW() * W - VW / 2, 0, W - VW); };
cv.onpointerdown = e => {
  if (ptr.down) return;
  cv.setPointerCapture(e.pointerId);
  if (mini) { const [sx, y] = pos(e); Object.assign(ptr, { sx, y, down: true, id: e.pointerId }); mini.down?.(sx, y); return; }
  const [sx, y] = pos(e), x = sx + cam; Object.assign(ptr, { x, sx, y, vx: 0, vy: 0, down: true, id: e.pointerId, t: e.timeStamp, last: T, mode: '' });
  if (y < 76 && sx > VW - mapW() - 20) { ptr.mode = 'map'; toMap(sx); return; }
  follow = camTo = null;
  if (!(net ? net.press(x, y) : act(x, y))) ptr.mode = 'pan'; // 빈 하늘을 끌면 화면이 옆으로 움직인다
};
function act(x, y) { // 고른 도구로 (x, y) 를 누른다. 아무것도 없으면 false
  const hit = find(x, y), k = treeHit(x, y);
  if (tool === 'pour') return true;
  if (tool === 'orna' && k >= 0) { ornaments.push({ x: x - TX, y: y - GY, c: LIGHTS[ornaments.length % 4] }); if (ornaments.length > 60) ornaments.shift(); return true; }
  if (hit) {
    let [s, i] = hit; if (s.pid) return true; if (holder(s)) { say('친구가 들고 있어요'); return true; } sel = s;
    if (tool === 'hand') {
      if (i > 0) { s = split(s, i); s.cool = 0; } else calm(s);
      held = s; s.walk = false; s.gx = x - s.x; s.gy = y - s.y; cv.style.cursor = 'grabbing';
    } else if (tool === 'all') dress(s);
    else if (tool === 'ski') { if (!doll(s)) say('스키는 2단부터 탈 수 있어요'); else { calm(s); s.walk = false; s.ski = !s.ski; if (s.ski) say('산 위에 올려놓거나 방향키로 타 보세요. 스페이스는 공중제비!'); } }
    else if (tool === 'walk') { if (!doll(s)) say('2단부터 걸을 수 있어요'); else { calm(s); s.ski = false; s.walk = !s.walk; if (s.walk) say('방향키와 스페이스로 직접 움직일 수도 있어요'); } }
    else if (tool === 'split') { if (!doll(s)) say('이미 하나예요'); else scatter(s); }
    else if (tool === 'melt') { for (const [j, c] of centers(s).entries()) puff(c.x, c.y, 26, s.balls[j].r * 1.4, 190); drop(s); }
    else if (ACC[tool]) { const a = (tool === 'hat' ? s.balls.at(-1) : s.balls[i]).acc; if (a[tool]) delete a[tool]; else a[tool] = 1; }
  } else if (tool === 'hand' && y > surf(x) - 8) { // 눈밭에서 한 줌 뭉치기
    let a = 0; for (let q = -12; q <= 12; q += COL) { const j = ci(x + q), d = Math.min(h[j], 7); h[j] -= d; a += d; }
    if (a < 20) { say('여긴 눈이 모자라요. 눈을 더 내려 주세요'); return true; }
    if (stacks.length >= 40) { say('눈덩이가 너무 많아요. 몇 개 치워 주세요'); return true; }
    const s = held = mk(x, groundAt(x, 13), [ball(13)]); s.gx = 0; s.gy = 0; cv.style.cursor = 'grabbing';
  } else if (tool === 'hand' && k >= 0) { tree.shake = 1; tree.mode = (tree.mode + 1) % 3; tree.load.forEach((_, j) => dumpTree(j)); }
  else return false;
  return true;
}
cv.onpointermove = e => {
  if (mini) { const [sx, y] = pos(e); ptr.sx = sx; ptr.y = y; ptr.moved = true; return; }
  if (!ptr.down || e.pointerId !== ptr.id) return;
  const [sx, y] = pos(e), dt = Math.max(1, e.timeStamp - ptr.t) / 1000;
  if (ptr.mode === 'map') toMap(sx); else if (ptr.mode === 'pan') cam = clamp(cam - sx + ptr.sx, 0, W - VW);
  ptr.vx += ((sx - ptr.sx) / dt - ptr.vx) * .4; ptr.vy += ((y - ptr.y) / dt - ptr.vy) * .4;
  Object.assign(ptr, { x: sx + cam, sx, y, t: e.timeStamp });
};
cv.onpointerup = cv.onpointercancel = e => {
  if (e.pointerId !== ptr.id) return;
  ptr.down = false; ptr.last = T;
  if (mini) return;
  const quick = e.timeStamp - ptr.t < 80; if (net) net.release(quick); else release(quick);
};
function release(quick) { // 놓기. 막 휘두르던 중이면 던진다
  if (held) {
    if (quick) { held.vx = clamp(ptr.vx, -1000, 1000) * .8; held.vy = clamp(ptr.vy, -1000, 1000) * .8; }
    if (!held.air) held.vy = Math.min(held.vy, 0);
    sel = held; if (held.ski) follow = held; held = null; if (tool === 'hand') cv.style.cursor = 'grab'; save();
  }
}
cv.addEventListener('wheel', e => { e.preventDefault(); follow = camTo = null; ptr.last = T; cam = clamp(cam + (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) / scale, 0, W - VW); }, { passive: false });
onkeydown = e => {
  if (e.target.closest?.('input,button,dialog')) return;
  if (mini) { if (/^Arrow|^ $/.test(e.key)) { e.preventDefault(); if (e.key === ' ' && !e.repeat) mini.down?.(VW / 2, 0); keys[e.key] = 1; ptr.moved = false; } return; }
  if (/^Arrow(Left|Right)$|^ $/.test(e.key)) {
    e.preventDefault(); ptr.last = T;
    if (e.key !== ' ' && !(sel && doll(sel))) { follow = camTo = null; keys.pan = e.key === 'ArrowLeft' ? -1 : 1; } else keys[e.key] = 1; // 고른 눈사람이 없으면 화면 이동
  }
};
onkeyup = e => { delete keys[e.key]; if (e.key !== ' ') delete keys.pan; };
onblur = () => { for (const k in keys) delete keys[k]; };
document.querySelector('footer').addEventListener('pointerup', e => { const b = e.target.closest('button'); if (b) setTimeout(() => b.blur()); }); // 누른 뒤에도 방향키가 바로 듣도록

$('time2').onclick = () => { skipTo = tod < .5 ? .62 : .1; say(tod < .5 ? '해야, 이제 자러 가!' : '해야, 일어나!'); };
$('gust').onclick = () => { gust = 1.25 * (R() < .5 ? -1 : 1); say('휘이이잉!'); };
$('blizzard').onclick = () => { blz = 12; say('폭설이다! 산이 쑥쑥 자라요'); };
$('fight').onclick = () => { if (stacks.filter(doll).length < 2) return say('눈사람이 둘은 있어야 싸우죠'); fight = 12; say('눈싸움 시작!'); };
$('go').onclick = () => {
  if (!spot()) return say('아직 산이 낮아요. 폭설을 불러 눈을 쌓아 보세요');
  const ok = s => s && doll(s) && !s.auto && !s.air, s = ok(sel) ? sel : stacks.find(ok);
  if (s) trip(s, true); else say('쉬고 있는 2단 이상 눈사람이 없어요');
};
$('join').onclick = () => { // 흩어진 눈덩이를 큰 것부터 맞는 순서대로 쌓는다
  const l = stacks.filter(s => !doll(s) && !holder(s) && !s.shot).sort((a, b) => b.balls[0].r - a.balls[0].r), b = l.shift();
  let n = 0;
  for (const s of l) if (!misfit(b.balls.at(-1).r, s.balls[0].r)) { tryStack(b, s); n++; }
  if (!n) say('합칠 만한 눈덩이가 없어요. 크기가 다른 눈덩이를 굴려 주세요'); else { camTo = clamp(b.x - VW / 2, 0, W - VW); follow = null; }
};
let ac; // 징글벨(퍼블릭 도메인)을 종소리로
$('carol').onclick = () => {
  if (ac) { ac.close(); ac = null; return say('캐럴을 껐어요'); }
  ac = new AudioContext(); const me = ac; let t = ac.currentTime + .1;
  for (const [n, d] of 'E1E1E2E1E1E2E1G1C1D1E4F1F1F1F1F1E1E1E1E1D1D1E1D2G2E1E1E2E1E1E2E1G1C1D1E4F1F1F1F1F1E1E1E1G1G1F1D1C4'.match(/../g)) {
    const f = { C: 523.3, D: 587.3, E: 659.3, F: 698.5, G: 784 }[n];
    for (const [m, v] of [[1, .16], [3, .035]]) { const o = ac.createOscillator(), a = ac.createGain(); o.frequency.value = f * m; a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(.001, t + .7); o.connect(a).connect(ac.destination); o.start(t); o.stop(t + .75); }
    t += d * .27;
  }
  setTimeout(() => { if (ac === me) { ac.close(); ac = null; } }, (t - ac.currentTime + 1) * 1000);
  for (const s of stacks) if (doll(s) && !s.auto) bub(s, '♪ ♬', 5);
};
function start() {
  stacks = []; flakes = []; items = []; ornaments = []; held = sel = follow = santa = gift = null; camTo = null; rescue = null; rescueQ = []; breeze = 35; tod = .82; skipTo = null; heat = 0; puddles = []; cam = 0; mt = .12; mtSaid = 0; blz = fight = 0; next = 6;
  h = Array.from({ length: N }, (_, i) => 28 + 5 * Math.sin(i * .06) + 3 * Math.sin(i * .17)); slide.fill(0); roof.d.fill(9); roof.run = [0, 0]; shape(); resize();
  const s = mk(390, GY - 40, [ball(48), ball(36), ball(26)]); dress(s); sel = s;
  const t = mk(780, GY - 40, [ball(36), ball(25)]); dress(t); delete t.balls[1].acc.hat; t.walk = true;
  mk(300, GY - 40, [ball(28)]); mk(690, GY - 40, [ball(18)]);
}
$('reset').onclick = () => { start(); save(); say('새 눈밭이에요'); };

function save() { if (net?.visiting) return; try { localStorage.setItem('snowman', JSON.stringify({ stacks: stacks.filter(s => !s.shot && !s.pid), ornaments, h, GY, mt, tod, puddles, snow: $('snow').value, wind: $('wind').value })); } catch {} }
function load() {
  try {
    const d = JSON.parse(localStorage.getItem('snowman')); if (!d?.stacks || d.h.length !== N) return;
    h = d.h; mt = d.mt; tod = d.tod ?? .82; puddles = d.puddles || []; ornaments = d.ornaments; $('snow').value = d.snow; $('wind').value = d.wind; sel = null; shape();
    stacks = d.stacks; for (const s of stacks) { if (s.auto) s.ski = false; Object.assign(s, { id: ++uid, auto: null, hide: false, bubT: 0, flipT: 0, lean: 0, lv: 0, hit: 0, dz: 0, y: s.y + GY - d.GY }); }
  } catch { start(); }
}
