'use strict';
// 움직이는 것은 모두 몸(body) 하나다: 아이(kid) · 눈덩이/눈사람(snow) · 소품(item) · 동물(npc). 위치 pos 는 발바닥 한가운데
// snow 몸은 tiers 를 갖는다: 아래부터 [{r, acc:{eyes,mouth,nose,arms,scarf,buttons,hat}, dmg}]. 2단 이상이면 눈사람
const GR = 18, WALK = 5.2;
function add(b) { // {kind, pos, r, h, mass}
  Object.assign(b, { id: b.id ?? ++P.uid, vel: b.vel || new V(), yaw: b.yaw || 0, ground: false, in: b.in || { x: 0, z: 0, jump: false }, spd: b.spd ?? WALK, held: null, hold: null, tilt: 0, tiltV: 0, step: 0, spin: b.spin || new THREE.Quaternion(), born: P.T, cool: 0, hurt: 0, dizzy: 0, far: 0 });
  if (!b.mesh) { b.mesh = new THREE.Group(); } P.scene.add(b.mesh); P.bodies.push(b); if (b.kind === 'kid') P.players.push(b); return b;
}
function drop(b) { // 없애기
  const i = P.bodies.indexOf(b); if (i < 0) return; P.bodies.splice(i, 1); const j = P.players.indexOf(b); if (j >= 0) P.players.splice(j, 1);
  if (b.held) b.held.hold = null; if (b.hold) { b.hold.held = null; b.hold = null; } P.scene.remove(b.mesh); b.dead = true;
}

// --- 눈덩이와 눈사람 ---
const HATS = { // 단위 구(반지름 1) 머리 위에 얹는 모양
  bucket: [['cyl', [.62, .5, .8], '#d9696b', [0, 1.15, 0], [.12, 0, .1]], ['ring', [.6, .06], '#f3d9a0', [0, 1.52, .06], [1.7, 0, .1]]],
  top: [['cyl', [.5, .46, .85], '#6d679f', [0, 1.25, 0], [0, 0, -.12]], ['cyl', [.8, .8, .08], '#6d679f', [-.04, .85, 0], [0, 0, -.12]], ['cyl', [.49, .49, .16], '#f3c063', [-.02, .97, 0], [0, 0, -.12]]],
  santa: [['cone', [.66, 1.15, 12], '#d8545a', [.08, 1.3, 0], [0, 0, -.25]], ['ring', [.64, .14], '#fff6ea', [0, .78, 0], [Math.PI / 2, 0, 0]], ['ball', [.2], '#fff6ea', [.24, 1.86, 0]]],
  beanie: [['dome', [.82], '#7fa8e0', [0, .42, 0], [0, 0, 0], [1, .95, 1]], ['ring', [.8, .11], '#f6e7c8', [0, .5, 0], [Math.PI / 2, 0, 0]], ['ball', [.2], '#f6e7c8', [0, 1.28, 0]]],
  pot: [['cyl', [.66, .6, .6], '#8b95a8', [0, 1, 0], [.1, 0, -.15]], ['box', [.7, .1, .16], '#5d5a70', [.85, 1.15, 0], [0, 0, -.15]]],
  cone: [['cone', [.5, 1.2, 12], '#ef8b4e', [0, 1.35, 0], [0, 0, .1]], ['box', [1.15, .1, 1.15], '#ef8b4e', [0, .8, 0]], ['cyl', [.32, .4, .22], '#fff6ea', [-.02, 1.25, 0], [0, 0, .1]]],
  fish: [['ball', [.45], '#7fb4c9', [0, 1.05, 0], [0, 0, 0], [1.7, .7, .6]], ['cone', [.35, .5, 4], '#5f97b0', [-.9, 1.05, 0], [0, 0, -1.57]], ['ball', [.08], '#3d3a5c', [.5, 1.15, .24]]],
  crown: [['cyl', [.6, .5, .3, 8], '#f3c95e', [0, .98, 0]], ...[0, 1, 2, 3, 4].map(i => ['cone', [.16, .36, 5], '#f3c95e', [Math.cos(i * 1.257) * .52, 1.26, Math.sin(i * 1.257) * .52]])]
};
const LOOKS = { // 표정마다 조금씩 모자라 보이게 짝짝이로
  eyes: [['ball', [.1, 8], '#45416a', [-.3, .2, .92]], ['ball', [.115, 8], '#45416a', [.33, .24, .9]]],
  mouth: [['ring', [.16, .035, Math.PI], '#45416a', [.05, -.2, .97], [.2, 0, Math.PI + .18]]],
  nose: [['cone', [.13, .75, 8], '#ee8f45', [.02, .02, 1.22], [Math.PI / 2 + .08, 0, .06]]],
  scarf: [['ring', [.72, .17], '#e98389', [0, -.72, 0], [Math.PI / 2, 0, 0]], ['box', [.3, .75, .13], '#e98389', [.42, -1.05, .72], [-.25, 0, .15]]],
  buttons: [['ball', [.09, 8], '#ef9f4e', [0, .42, .93]], ['ball', [.09, 8], '#58b9bd', [.03, .02, 1.02]], ['ball', [.09, 8], '#e98389', [-.02, -.38, .94]]],
  arms: [-1, 1].flatMap(d => [['cyl', [.045, .06, 1.15, 6], '#8d6a55', [d * 1.35, .32, 0], [0, 0, -d * 1.05]], ['cyl', [.03, .04, .4, 5], '#8d6a55', [d * 1.75, .72, .08], [.5, 0, -d * .35]], ['cyl', [.03, .04, .36, 5], '#8d6a55', [d * 1.85, .55, -.05], [-.4, 0, -d * 1.6]]])
};
const ACCS = Object.keys(LOOKS), SNOWC = '#eef3fb';
const tierKey = t => 'snow' + ACCS.map(k => t.acc[k] ? k[0] + k[1] : '').join('') + (t.acc.hat || '') + (t.dmg > .35 ? 'x' : '');
const tierGeo = t => kit(tierKey(t), () => [['ball', [1, 22], SNOWC], ...ACCS.filter(k => t.acc[k]).flatMap(k => LOOKS[k]), ...(t.acc.hat ? HATS[t.acc.hat] || [] : []),
  ...(t.dmg > .35 ? [['box', [.05, .5, .03], '#a9bbdc', [.55, .3, .78], [-.3, .6, .5]], ['box', [.05, .35, .03], '#a9bbdc', [.7, .02, .7], [0, .8, -.6]], ['box', [.05, .4, .03], '#a9bbdc', [-.6, -.1, .78], [0, -.6, .5]]] : [])]);
function size(b) { // 단이 바뀌면 다시 잰다
  if (b.tiers) { let y = 0; b.tiers.forEach((t, i) => { y += i ? t.r * .82 : t.r; t.y = y; y += t.r * .82; }); b.r = Math.max(...b.tiers.map(t => t.r)); b.h = y + b.tiers.at(-1).r * .18; b.mass = b.tiers.reduce((m, t) => m + t.r ** 3 * 160, 0); }
  return b;
}
const isMan = b => b.kind === 'snow' && b.tiers.length > 1, headOf = b => b.tiers.at(-1);
const makeBall = (x, y, z, r, acc = {}) => size(add({ kind: 'snow', pos: new V(x, y, z), tiers: [{ r, acc, dmg: 0 }] }));
function makeMan(x, z, rs = [.62, .46, .33], acc = {}) { // acc 는 머리와 몸통에 알아서 나눈다
  const b = size(add({ kind: 'snow', pos: new V(x, heightAt(x, z), z), tiers: rs.map(r => ({ r, acc: {}, dmg: 0 })), yaw: rnd(TAU), spd: 2.6 })), n = b.tiers.length;
  Object.assign(b.tiers[n - 1].acc, { eyes: 1, mouth: 1 }); for (const k in acc) wear(b, k, acc[k]); return b;
}
function wear(b, k, v = 1) { const n = b.tiers.length; b.tiers[k === 'arms' || k === 'buttons' ? Math.max(0, n - 2) : n - 1].acc[k] = v; }
const wears = (b, k) => { for (const t of b.tiers) if (t.acc[k]) return t.acc[k]; return 0; };
function takeOff(b, k) { for (const t of b.tiers) if (t.acc[k]) { const v = t.acc[k]; delete t.acc[k]; return v; } return 0; }
// 동물과 산타. 종류마다 P.NPC[종류] = {r, h, mass, spd, build(b) 메시를 b.mesh 에 넣기, draw(b, dt)}. 상태 글자 b.st 와 숫자 b.n 은 친구 화면에도 전해진다
P.NPC = {};
function makeNpc(npc, x, z, o = {}) { const d = P.NPC[npc], b = add({ kind: 'npc', npc, st: '', n: 0, pos: new V(x, heightAt(x, z), z), r: d.r, h: d.h, mass: d.mass, spd: d.spd, ...o }); d.build(b); return b; }
// 소품. what: nose arms scarf buttons hat, 그 밖에 모듈이 ITEMS 에 넣은 것
const ITEMS = {
  nose: [['cone', [.09, .5, 8], '#ee8f45', [0, .1, 0], [1.5, 0, 0]], ['cone', [.07, .16, 5], '#7faf78', [0, .1, -.3], [-1.5, 0, 0]]],
  arms: [['cyl', [.03, .045, .9, 6], '#8d6a55', [0, .06, 0], [0, 0, 1.5]], ['cyl', [.02, .03, .3, 5], '#8d6a55', [.35, .15, 0], [0, 0, .7]]],
  scarf: [['ring', [.24, .08], '#e98389', [0, .08, 0], [1.57, 0, 0]], ['box', [.14, .06, .4], '#e98389', [.2, .06, .25]]],
  buttons: [['cyl', [.1, .1, .05], '#ef9f4e', [-.1, .04, 0]], ['cyl', [.1, .1, .05], '#58b9bd', [.1, .04, .06]], ['cyl', [.1, .1, .05], '#e98389', [0, .06, -.1]]],
  sled: [['box', [.62, .09, 1.35], '#d9696b', [0, .24, 0]], ['box', [.62, .3, .08], '#d9696b', [0, .36, .68], [-.5, 0, 0]], ['box', [.07, .1, 1.4], '#8d6a55', [-.24, .08, 0]], ['box', [.07, .1, 1.4], '#8d6a55', [.24, .08, 0]], ['box', [.5, .03, .9], '#f3d9a0', [0, .3, -.1]]]
};
function makeItem(what, x, y, z, v) { // v: 모자 종류 등
  const parts = what === 'hat' ? HATS[v].map(([k, a, c, p, r, s]) => [k, a, c, [p[0], p[1] - .75, p[2]], r, s]) : ITEMS[what], m = toy('item' + what + (v || ''), parts, { line: true });
  if (what === 'hat') m.scale.setScalar(.36); const g = new THREE.Group(); g.add(m);
  return add({ kind: 'item', what, v, pos: new V(x, y, z), r: what === 'sled' ? .5 : .22, h: .3, mass: what === 'sled' ? 6 : 1, mesh: g, yaw: rnd(TAU) });
}
function spill(k, v, x, y, z, vel) { const o = makeItem(k, x, y, z, k === 'hat' ? v : undefined); o.vel.set((vel?.x || 0) * .4 + rnd(2, -2), rnd(5, 3), (vel?.z || 0) * .4 + rnd(2, -2)); o.cool = 1; return o; }

function knock(b, i, v = new V()) { // i단부터 위를 떼어 낸다. 떨어진 단들을 돌려준다
  if (!b.tiers || i < 1 || i >= b.tiers.length) return []; const top = b.tiers.splice(i), out = [];
  for (const t of top) { const o = makeBall(b.pos.x, b.pos.y + t.y - t.r, b.pos.z, t.r, t.acc); o.tiers[0].dmg = t.dmg; o.vel.set(v.x * .7 + rnd(1.4, -1.4), Math.max(1.5, v.y) + rnd(1.5), v.z * .7 + rnd(1.4, -1.4)); o.from = b.id; o.cool = .6; o.yaw = b.yaw; out.push(o); }
  size(b); b.dizzy = 1.5; b.cool = .6; P.emit('break', { man: b, i, parts: out, by: b.lastBy }); P.sound('crack', b.pos.x, b.pos.z); return out;
}
function shatter(b, i = 0) { // i단이 눈가루가 된다. 위에 있던 단은 떨어지고 장식은 튄다
  if (b.dead) return; const t = b.tiers[i], x = b.pos.x, z = b.pos.z, y = b.pos.y + (t.y || t.r); P.burst(x, y, z, Math.min(34, 8 + t.r * 40 | 0), 2 + t.r * 3, 0xf0f5ff, .06 + t.r * .1); P.sound('poof', x, z, Math.min(1, .3 + t.r));
  if (t.r > .2) deposit(x, z, t.r * 1.6, t.r ** 3 * 2.4);
  for (const k in t.acc) if (k !== 'eyes' && k !== 'mouth') spill(k, t.acc[k], x, y, z, b.vel);
  if (b.tiers.length === 1) { P.emit('break', { man: b, i: 0, parts: [], gone: true, by: b.lastBy }); return drop(b); }
  knock(b, i + 1, b.vel); if (b.tiers.length > 1) { b.tiers.pop(); size(b); } else { drop(b); }
}
function harm(b, i, d, v, by) { // 눈사람 i단이 d 만큼 다친다
  if (!P.host) return; const t = b.tiers[i]; if (!t) return; b.lastBy = by; t.dmg += d / (.5 + t.r); b.hurt = P.T; b.tiltV += .8 * d;
  if (t.dmg >= 1) shatter(b, i); else if (i > 0 && d > .3 && Math.random() < d) knock(b, i, v); else if (!i && d > .5) knock(b, 1, v); /* 밑동이 세게 받히면 위가 쏟아진다 */ else if (t.acc.hat && d > .15 && Math.random() < .6) { const h = t.acc.hat; delete t.acc.hat; spill('hat', h, b.pos.x, b.pos.y + b.h, b.pos.z, v); }
}
const FITS = (top, under) => top <= under * .97 && top >= under * .35;
function stack(b, o) { // 눈덩이 o 를 b 위에 얹는다. 되면 true
  if (b.kind !== 'snow' || o.kind !== 'snow' || b === o || b.tiers.length + o.tiers.length > 6 || !FITS(o.tiers[0].r, headOf(b).r)) return false;
  const h = headOf(b).acc; for (const k of ['eyes', 'mouth', 'nose', 'hat', 'scarf']) if (h[k]) { if (!headOf(o).acc[k]) headOf(o).acc[k] = h[k]; else if (k === 'nose' || k === 'hat' || k === 'scarf') spill(k, h[k], b.pos.x, b.pos.y + b.h, b.pos.z); delete h[k]; }
  Object.assign(headOf(o).acc, { eyes: 1, mouth: 1 }); b.tiers.push(...o.tiers); const by = o.held || o.lastBy; o.tiers = [{ r: .1, acc: {}, dmg: 0 }]; drop(o); size(b); b.spd = 2.6; b.tiltV = .5; b.spin.identity();
  P.emit('stack', { man: b, by }); P.sound('pat', b.pos.x, b.pos.z); P.burst(b.pos.x, b.pos.y + b.h * .8, b.pos.z, 8, 1.5); return true;
}

// --- 부딪힘 ---
const n0 = new V(), tmp = new V();
function hitCols(b) { // 고정물에서 밀어낸다. 윗면에는 올라선다
  for (const c of P.cols) {
    if (c.off || c.owner === b) continue; const reach = (c.t === 'cyl' ? c.r : Math.hypot(c.hx, c.hz)) + b.r, dx = b.pos.x - c.x, dz = b.pos.z - c.z; if (dx * dx + dz * dz > reach * reach) continue;
    let lx = dx, lz = dz, nx, nz, pen; const s = Math.sin(c.yaw || 0), k = Math.cos(c.yaw || 0); if (c.t === 'box') { lx = dx * k - dz * s; lz = dx * s + dz * k; }
    const top = c.top ? c.top(lx, lz) : c.y + c.h; if (b.pos.y + Math.max(.3, b.h * .8) < c.y || b.pos.y > top + .02) continue;
    if (c.t === 'cyl') { const d = Math.hypot(dx, dz) || 1e-4; pen = c.r + b.r * .9 - d; nx = dx / d; nz = dz / d; if (d > c.r && pen <= 0) continue; }
    else { const px = c.hx + b.r * .9 - Math.abs(lx), pz = c.hz + b.r * .9 - Math.abs(lz); if (px <= 0 || pz <= 0) continue; let ax = 0, az = 0; if (px < pz) { ax = Math.sign(lx) || 1; pen = px; } else { az = Math.sign(lz) || 1; pen = pz; } nx = ax * k + az * s; nz = -ax * s + az * k; }
    const over = c.t === 'cyl' ? Math.hypot(dx, dz) < c.r + b.r * .4 : Math.abs(lx) < c.hx + b.r * .4 && Math.abs(lz) < c.hz + b.r * .4;
    if (over && b.pos.y > top - .42 && b.vel.y <= 1) { const v = -b.vel.y; b.pos.y = top; if (c.bounce && v > 3) b.vel.y = v * c.bounce; else b.vel.y = Math.max(0, b.vel.y); if (!b.ground) land(b, v); b.ground = true; b.on = c; b.vel.x += (c.vx || 0) * .1; b.vel.z += (c.vz || 0) * .1; continue; }
    if (!over && b.pos.y > top - .15) continue;
    b.pos.x += nx * pen; b.pos.z += nz * pen; const vn = b.vel.x * nx + b.vel.z * nz;
    if (vn < 0) { const e = c.bounce || (b.ride || b.form === 'ball' ? .45 : b.kind === 'snow' ? .3 : 0); b.vel.x -= nx * vn * (1 + e); b.vel.z -= nz * vn * (1 + e); if (vn < -3) P.emit('bump', { a: b, col: c, v: -vn, nx, nz }); }
  }
}
function land(b, v) { if (v < 5) return; P.emit('land', { body: b, v }); if (b.kind === 'snow' && v > 9 && b.cool <= 0) harm(b, 0, (v - 7) * .09, b.vel, b.lastBy); }
const heavy = b => b.mass * (b.ground && b.kind !== 'snow' ? 1 : 1);
function pair(a, b) {
  if (a.held || b.held || a.ghost || b.ghost) return; const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, R = a.r + b.r; if (dx * dx + dz * dz > R * R || a.pos.y > b.pos.y + b.h || b.pos.y > a.pos.y + a.h) return;
  if (a.from === b.id && a.cool > 0 || b.from === a.id && b.cool > 0) return;
  const d = Math.hypot(dx, dz) || 1e-3, nx = dx / d, nz = dz / d, rv = (b.vel.x - a.vel.x) * nx + (b.vel.z - a.vel.z) * nz;
  for (const [s, t] of [[a, b], [b, a]]) if (s.shot) return struck(s, t); // 던진 눈뭉치
  if (a.kind === 'item' && a.what !== 'sled' || b.kind === 'item' && b.what !== 'sled') { if (rv < 0) for (const [s, q] of [[a, -1], [b, 1]]) if (s.kind === 'item') { s.vel.x -= nx * rv * q * .6; s.vel.z -= nz * rv * q * .6; } return; }
  const up = a.pos.y > b.pos.y ? a : b, dn = up === a ? b : a; // 위에서 떨어진 쪽
  if (up.pos.y > dn.pos.y + dn.h * .72 && up.vel.y <= .5 && d < dn.r + up.r * .4) {
    if (up.kind === 'snow' && dn.kind === 'snow' && -up.vel.y < 9 && stack(dn, up)) return;
    const v = -up.vel.y; if (up.kind === 'kid' && dn.kind !== 'kid' || v < 2) { up.pos.y = Math.max(up.pos.y, dn.pos.y + dn.h); up.vel.y = Math.max(0, up.vel.y); if (!up.ground) land(up, v); up.ground = true; } else { up.vel.y = v * .3; up.vel.x += rnd(2, -2); up.vel.z += rnd(2, -2); }
    if (v > 5) { P.emit('bump', { a: up, b: dn, v }); if (dn.kind === 'snow') harm(dn, dn.tiers.length - 1, v * .06, up.vel, up.id); } if (up.kind === 'kid') return;
  }
  const ma = a.still ? 1e6 : heavy(a), mb = b.still ? 1e6 : heavy(b), m = ma + mb, pen = R * .96 - d; if (pen <= 0) return;
  const ra = a.remote ? 0 : mb / m, rb = b.remote ? 0 : ma / m; a.pos.x -= nx * pen * ra; a.pos.z -= nz * pen * ra; b.pos.x += nx * pen * rb; b.pos.z += nz * pen * rb;
  for (const [k, o] of [[a, b], [b, a]]) if (k.kind === 'kid' && o.kind === 'snow' && o.tiers.length === 1 && Math.hypot(k.in.x, k.in.z) > .3) { const s = Math.sin(k.yaw), c = Math.cos(k.yaw), off = (o.pos.x - k.pos.x) * c - (o.pos.z - k.pos.z) * s, side = o.vel.x * c - o.vel.z * s, f = -off * 5 - side * .5; o.vel.x += c * f * .12; o.vel.z -= s * f * .12; } // 밀 때 옆으로 새지 않게
  if (rv < 0) {
    const j = -rv * 1.3 / (1 / ma + 1 / mb), v = -rv; if (!a.remote) { a.vel.x -= nx * j / ma; a.vel.z -= nz * j / ma; } if (!b.remote) { b.vel.x += nx * j / mb; b.vel.z += nz * j / mb; }
    if (v > 2.6 && a.cool <= 0 && b.cool <= 0) { P.emit('bump', { a, b, v }); for (const [s, t, q] of [[a, b, 1], [b, a, -1]]) if (s.kind === 'snow') { tmp.set(-nx * v * q, 2, -nz * v * q); harm(s, 0, (v - 2) * .07 * Math.min(2, t.mass / s.mass), tmp, t.id); if (!s.dead) { s.dizzy = Math.max(s.dizzy, .8); s.tiltV += .4; } } a.cool = b.cool = .35; if (v > 5) P.sound('thud', a.pos.x, a.pos.z, Math.min(1, v / 14)); }
  }
}
function struck(s, t) { // 눈뭉치 s 가 t 에 맞았다
  if (t.shot || s.dead || (s.by === t.id && P.T - s.born < .4)) return; const v = Math.hypot(s.vel.x, s.vel.y, s.vel.z), cy = s.pos.y + s.r - t.pos.y; let i = 0, head = cy > t.h * .68;
  if (t.kind === 'snow') { i = t.tiers.findIndex(q => cy < q.y + q.r * .82); if (i < 0) i = t.tiers.length - 1; head = i === t.tiers.length - 1 && i > 0; }
  const vel = s.vel.clone(), what = s.kind === 'item' ? s.what : 'snow'; if (s.kind === 'snow') { P.burst(s.pos.x, s.pos.y + s.r, s.pos.z, 14, 3.4); P.sound('splat', s.pos.x, s.pos.z); drop(s); } else { s.shot = false; s.vel.multiplyScalar(-.25); }
  P.emit('hit', { by: s.by, to: t, v, head, tier: i, what, vel }); if (t.dead) return;
  if (t.kind === 'snow') harm(t, i, .1 + s.r * .6 * (v / 14), vel, s.by); if (!t.still) P.kick(t, vel.x * Math.min(.5, 2.2 * s.r * 6 / t.mass), t.kind === 'kid' ? 1.5 : 0, vel.z * Math.min(.5, 2.2 * s.r * 6 / t.mass)); t.hurt = P.T;
}

// --- 한 걸음 ---
function stepBody(b, dt) {
  if (b.held) return carry(b); b.cool -= dt; b.dizzy = Math.max(0, b.dizzy - dt);
  if (b.still) { b.pos.y = b.fix ?? Math.max(b.pos.y, heightAt(b.pos.x, b.pos.z)); return; }
  const sp = Math.hypot(b.vel.x, b.vel.y, b.vel.z), n = Math.min(4, Math.ceil(sp * dt / Math.max(.12, b.r * .6))) || 1; for (let i = 0; i < n && !b.dead; i++) move(b, dt / n, i === n - 1);
}
function move(b, dt, last) {
  const roll = b.kind === 'snow' && b.tiers.length === 1 || b.form === 'ball', slip = b.ride || b.form === 'flop' && b.ground || b.slip > P.T, x0 = b.pos.x, z0 = b.pos.z, was = b.ground, wasOn = b.on;
  b.vel.y -= GR * dt * (b.float || 1); b.on = null; b.pos.x += b.vel.x * dt; b.pos.y += b.vel.y * dt; b.pos.z += b.vel.z * dt;
  if (Math.abs(b.pos.x) > LIM || Math.abs(b.pos.z) > LIM) { const k = Math.abs(b.pos.x) > LIM ? 'x' : 'z'; b.pos[k] = clamp(b.pos[k], -LIM, LIM); b.vel[k] *= -.6; }
  let h = heightAt(b.pos.x, b.pos.z); b.ground = false; const icy = iceAt(b.pos.x, b.pos.z);
  if (was && !wasOn && !roll && !slip && b.vel.y <= .1 && b.pos.y - h < .4) b.pos.y = Math.min(b.pos.y, h); // 내리막에서 떠오르지 않게
  if (b.pos.y <= h + .01) {
    const v = -b.vel.y; normalAt(b.pos.x, b.pos.z, n0, Math.max(.3, b.r * .7)); if (h - b.pos.y > .001) b.pos.y = h; b.ground = true;
    if (b.shot) { P.burst(b.pos.x, h + .05, b.pos.z, 8, 2); P.emit('miss', { body: b }); if (b.kind === 'snow') { deposit(b.pos.x, b.pos.z, .5, b.r ** 3 * 4); P.sound('splat', b.pos.x, b.pos.z, .3); return drop(b); } b.shot = false; }
    const vn = b.vel.dot(n0); if (vn < 0) b.vel.addScaledVector(n0, -vn); if (!was) land(b, v); if (roll && v > 4 && !b.form) b.vel.y = v * .22;
    b.steep = n0.y; if (roll || slip || n0.y < .72) { /* 비탈을 따라 미끄러진다(중력의 비탈 성분은 위에서 남은 속도) */ } else b.vel.y = 0;
  }
  hitCols(b); if (b.dead) return;
  if (b.ground) {
    let k; if (roll) k = icy ? .12 : .55 + (b.r < .16 ? 3 : 0); else if (slip) k = icy ? .05 : b.form === 'flop' ? .9 : .1 + Math.max(0, 5 - b.vel.length()) * .03; else if (b.kind === 'item') k = icy ? .4 : 6; else k = icy ? .7 : 11;
    if (b.on) k = Math.max(k, roll ? .3 : slip ? 2.5 : 9);
    const ix = b.in.x, iz = b.in.z, m = Math.hypot(ix, iz);
    if (slip && b.ride) { const s = Math.hypot(b.vel.x, b.vel.z); if (m > .1) { if (s > 1) { const a = Math.atan2(b.vel.x, b.vel.z), t = turn(a, Math.atan2(ix, iz), dt * (icy ? .9 : 2.1)); b.vel.x = Math.sin(t) * s; b.vel.z = Math.cos(t) * s; } if (s < 4) { b.vel.x += ix * dt * 7; b.vel.z += iz * dt * 7; } } if (s > 21) b.vel.multiplyScalar(21 / s); }
    else if (roll) { b.vel.x += ix * dt * 9; b.vel.z += iz * dt * 9; }
    else if (!slip) { const s = b.spd * (b.slow || 1) * (b.kind === 'kid' ? 1 - Math.min(.3, snowAt(b.pos.x, b.pos.z) * .35) * (icy ? 0 : 1) : 1); b.vel.x += ix * s * k * dt; b.vel.z += iz * s * k * dt; }
    const f = Math.exp(-k * dt); b.vel.x *= f; b.vel.z *= f;
  } else if (!roll) { b.vel.x += b.in.x * dt * 5; b.vel.z += b.in.z * dt * 5; }
  if (b.r < .3 || b.kind === 'item' || b.float) { const w = P.wind, q = (b.ground ? 0 : 1) * .5 / Math.max(.4, b.mass); b.vel.x += w.x * dt * q; b.vel.z += w.z * dt * q; }
  const mx = b.pos.x - x0, mz = b.pos.z - z0, d = Math.hypot(mx, mz);
  if (roll && d > 1e-5) { tmp.set(mz / d, 0, -mx / d); q0.setFromAxisAngle(tmp, d / b.r * (b.ground ? 1 : .5)); b.spin.premultiply(q0); }
  if (b.ground && !b.on && !icy) { b.step += d; const kid = !roll && !b.ride; if (b.step > (kid ? .42 : .14)) { b.step = 0; b.foot = -(b.foot || 1); trail(b, kid, mx / (d || 1), mz / (d || 1)); } } else if (b.on || icy) b.step += d * .5;
}
const q0 = new THREE.Quaternion();
function trail(b, kid, dx, dz) { // 지나간 자리를 누르고, 구르는 눈덩이는 커진다
  if (b.kind === 'item' && b.what !== 'sled') return; const s = kid ? Math.min(.16, b.r * .4) * b.foot : 0, r = b.ride ? .36 : kid ? Math.min(.34, .12 + b.r * .45) : b.r * .75, dep = b.ride ? .07 : kid ? .2 : Math.min(.16, .03 + b.r * .16);
  const v = stamp(b.pos.x + dz * s, b.pos.z - dx * s, r, dep, .05);
  if (b.kind === 'snow' && b.tiers.length === 1) { const t = b.tiers[0], cap = b.grow || .92; if (t.r < cap) { t.r = Math.min(cap, Math.cbrt(t.r ** 3 + v * .42 / 4.19 * 3)); t.dmg = Math.max(0, t.dmg - v * 2); size(b); } }
  if (b === P.me || Math.random() < .3) P.FX.sound?.(b.ride ? 'slide' : kid ? 'step' : 'roll', b.pos.x, b.pos.z, b === P.me ? .35 : .15);
}
function carry(b) { // 손에 들린 것
  const k = b.held, big = b.kind === 'snow' && b.r > .22 || b.kind === 'kid' || b.what === 'sled', s = Math.sin(k.yaw), c = Math.cos(k.yaw); b.vel.copy(k.vel); b.yaw = k.yaw; b.ground = false;
  if (big) b.pos.set(k.pos.x + s * .12, k.pos.y + k.h + .02, k.pos.z + c * .12); else b.pos.set(k.pos.x + s * .42 + c * .2, k.pos.y + .62, k.pos.z + c * .42 - s * .2);
}
function physics(dt) {
  const l = P.bodies; for (const b of [...l]) if (P.host ? !b.remote : b === P.me) stepBody(b, dt); else if (b.held) carry(b);
  if (P.host) { for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j]; if (a && b && Math.abs(a.pos.x - b.pos.x) < 4 && Math.abs(a.pos.z - b.pos.z) < 4) pair(a, b); } }
  else for (const b of [...l]) if (b !== P.me && !b.held && P.me && b.kind !== 'item' && !b.shot) { const r = b.remote; b.remote = true; const c = b.cool; b.cool = 1; pair(P.me, b); b.cool = c; b.remote = r; }
}
// 다른 단으로 흔들리기, 그리기
function drawSnow(b, dt) {
  const g = b.mesh, n = b.tiers.length; while (g.children.length < n) { const m = new THREE.Mesh(tierGeo(b.tiers[0]), matToy); m.castShadow = m.receiveShadow = true; if (!PHONE) { m.line = new THREE.Mesh(m.geometry, matLine); m.add(m.line); } g.add(m); } while (g.children.length > n) g.remove(g.children.at(-1));
  b.tiltV += (-b.tilt * 60 - b.tiltV * 3.5) * dt; b.tilt = clamp(b.tilt + b.tiltV * dt, -.5, .5); const sp = Math.hypot(b.vel.x, b.vel.z), hop = n > 1 && b.ground && sp > .3 && !b.held ? Math.abs(Math.sin(P.T * 9 + b.id)) * .12 : 0;
  g.position.copy(b.pos); g.position.y += hop; g.rotation.set(0, n > 1 ? b.yaw : 0, 0); const sway = n > 1 ? Math.sin(P.T * 1.7 + b.id * 2) * .02 + (b.dizzy > 0 ? Math.sin(P.T * 11) * .1 : 0) + (hop ? Math.sin(P.T * 9 + b.id) * .07 : 0) + (b.lean || 0) : 0; let x = 0, y = 0, tilt = 0, py = 0;
  b.tiers.forEach((t, i) => { const m = g.children[i]; reskin(m, tierGeo(t)); tilt += (b.tilt + sway) * (i ? 1 : .4); const up = i ? t.y - py : t.y; x += Math.sin(tilt) * up; y += Math.cos(tilt) * up; py = t.y; m.position.set(x, y, 0); m.scale.setScalar(t.r); if (n === 1) m.quaternion.copy(b.spin); else m.rotation.set(b.nod && i === n - 1 ? b.nod : 0, b.look && i === n - 1 ? b.look : 0, -tilt); });
}
