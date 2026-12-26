'use strict';
// 같이 놀기: 아티팩트의 room 기능으로 지금 페이지를 연 사람들을 잇는다. 따로 켤 서버가 없다.
// 한 명(주인)의 브라우저만 눈밭을 계산해 알리고, 손님은 자기 아이만 움직이며 나머지는 받은 대로 그린다.
// 주인이 나가거나 창을 가리면 손님 하나가 지금까지 받은 눈밭을 그대로 이어받는다.
// 받은 값은 모두 남이 보낸 것이다: 숫자는 num(), 글은 str()·이름표, 그 밖에는 clean() 을 거친다.
{
const RATE = 1 / 15, CAP = 3600, MAXP = 16, BAD = new Set(['__proto__', 'constructor', 'prototype']);
const KINDS = ['snow', 'item', 'npc', 'kid'], FORMS = ['lump', 'ball', 'ice', 'man', 'head', 'flop'];
const STATE = new Set(['kick', 'warp', 'form', 'ride', 'stick', 'wearHat', 'flung']); // to() 로만 다니는 것
const has = Object.hasOwn, now = () => performance.now() / 1000, enc = new TextEncoder(), size8 = o => enc.encode(typeof o === 'string' ? o : JSON.stringify(o)).length;
const num = (v, lo, hi, d = 0) => Number.isFinite(v) ? clamp(v, lo, hi) : d, int = (v, k = 1) => Math.round((v || 0) * k) || 0, list = v => Array.isArray(v) ? v : [], str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
const word = v => typeof v === 'string' && /^\w{1,12}$/.test(v) && !BAD.has(v) ? v : null, okId = v => Number.isInteger(v) && v > 0 && v < 1e9 || typeof v === 'string' && /^[\w-]{1,16}$/.test(v) && !BAD.has(v);
const clean = (v, d = 0) => typeof v === 'number' ? num(v, -1e9, 1e9) : typeof v === 'string' ? v.slice(0, 120) : typeof v === 'boolean' ? v : !v || d > 5 ? null : Array.isArray(v) ? v.slice(0, 300).map(x => clean(x, d + 1)) : Object.fromEntries(Object.entries(v).slice(0, 80).filter(([k]) => !BAD.has(k)).map(([k, x]) => [k.slice(0, 40), clean(x, d + 1)]));
const args = l => l.slice(0, 10).map(v => typeof v === 'number' ? int(v, 1000) / 1000 : typeof v === 'string' ? v.slice(0, 80) : typeof v === 'boolean' ? v : null);
const bent = a => Math.atan2(Math.sin(a), Math.cos(a));

// --- 눈밭에 생기는 일. 혼자 놀 때도 쓴다 ---
P.FX.pile = (x, z, r, v) => { if (Number.isFinite(x + z)) deposit(x, z, num(r, .3, 8, 1), num(v, 0, 90)); };
P.FX.dig = (x, z, r, d) => { if (Number.isFinite(x + z)) stamp(x, z, num(r, .1, 8, .5), num(d, 0, 4, .1)); };
P.FX.loose = (x, z, r) => { if (Number.isFinite(x + z)) loosen(x, z, num(r, .1, 14, 3)); };
P.FX.flung = (id, x, y, z, vx, vy, vz) => { const b = P.body(id); if (!b) return; if (b.held) letGo(b.held); b.pos.set(x, y, z); b.vel.set(vx, vy, vz); b.ground = false; };
{ const f = harm; harm = (...a) => { if (P.host) f(...a); }; } // 손님 화면에서는 부서지지 않는다. 결과는 주인이 알려 준다
P.VERB.felt = (k, what, v, i, nx, nz) => { // 손님 아이에게 일어난 일을 주인의 사건으로 옮긴다
  v = num(v, 0, 30); if (what === 'jump') P.emit('jump', { kid: k }); else if (what === 'land') P.emit('land', { body: k, v });
  else if (what === 'bump' && Number.isInteger(i) && P.cols[i]) P.emit('bump', { a: k, col: P.cols[i], v, nx: num(nx, -1, 1), nz: num(nz, -1, 1) });
};
P.reset = () => { if (!P.host) return P.FX.say('지금은 놀이터를 맡은 친구만 할 수 있어요'); for (const b of [...P.bodies]) if (b.kind !== 'kid') drop(b); P.seed?.(); };

// --- 몸 하나를 짧은 줄로 ---
const lifted = b => b.on || b.still || b.pos.y > heightAt(b.pos.x, b.pos.z) + .15;
const left = (t, k = 10) => t > P.T ? int(Math.min(t - P.T, 99), k) : 0;
function packKid(b) {
  const a = [b.id, b.name, b.coat, b.hat, int(b.pos.x, 100), int(b.pos.y, 100), int(b.pos.z, 100), int(bent(b.yaw), 50), int(b.vel.x, 10), int(b.vel.y, 10), int(b.vel.z, 10), int(b.in.x, 10), int(b.in.z, 10),
    (b.ground && 1) | (lifted(b) && 2) | (b.dizzy > 0 && 4), b.form ? FORMS.indexOf(b.form) + 1 : 0, b.form ? left(b.formT) : 0, b.ride || 0, left(b.emoT) ? b.emo : 0, left(b.emoT), left(b.throwT, 100), left(b.bubT) ? str(b.bub, 24) : 0, left(b.bubT), b.gear || 0];
  while (!a.at(-1)) a.pop(); return a;
}
const hatNames = () => Object.getOwnPropertyNames(HATS), hatNo = h => hatNames().indexOf(h) + 1; // 목록에서 숨긴 모자(가게 전용)도 센다
function packBody(b) {
  if (b.kind === 'kid') return [b.id, 3, packKid(b)];
  const v = b.vel, mv = !b.held && (Math.abs(v.x) > .05 || Math.abs(v.y) > .3 || Math.abs(v.z) > .05), look = b.look || b.lean || b.nod, fl = b.float && b.float !== 1;
  const a = [b.id, KINDS.indexOf(b.kind), (b.ground && 1) | (lifted(b) && 2) | (b.still && 4) | (b.ghost && 8) | (b.shot && 16) | (b.dizzy > 0 && 32) | (mv && 64) | (look && 128) | (fl && 256) | (b.held && 512)];
  if (b.held) a.push(b.held.id); else a.push(int(b.pos.x, 100), int(b.pos.y, 100), int(b.pos.z, 100), int(bent(b.yaw), 50)); // 들린 것은 든 사람만 알면 된다
  if (mv) a.push(int(v.x, 10), int(v.y, 10), int(v.z, 10)); if (look) a.push(int(b.look, 50), int(b.lean, 100), int(b.nod, 100)); if (fl) a.push(int(b.float, 100));
  if (b.tiers) for (const t of b.tiers) a.push(int(t.r, 100), ACCS.reduce((m, k, i) => m | (t.acc[k] ? 1 << i : 0), 0) | hatNo(t.acc.hat) << 6 | clamp(int(t.dmg, 20), 0, 31) << 12);
  else if (b.kind === 'item') { a.push(b.what); if (b.v) a.push(b.v); } else a.push(b.npc, b.st || 0, int(b.n, 100));
  return a;
}
// 받은 자리는 곧장 옮기지 않고 목표로만 둔다. glide 가 부드럽게 따라간다
function goal(b, x, y, z, yaw, vx, vy, vz, g, on) {
  const fresh = !b.net; b.net = { x, y, z, yaw, vx, vy, vz, g, on, t: 0 }; b.ground = !!g; b.vel.set(vx, vy, vz);
  if (!b.held && (fresh || Math.hypot(b.pos.x - x, b.pos.y - y, b.pos.z - z) > 4)) { b.pos.set(x, y, z); b.yaw = yaw; }
}
function setForm(b, f, t) { const was = b.form; b.form = f; b.formT = P.T + t; b.r = f === 'ball' ? .7 : .34; if (was === f) return; if (f) b.ride = null; if (P.host) P.emit('form', { kid: b, form: f }); if (!f && was !== 'flop') { P.FX.burst?.(b.pos.x, b.pos.y + .6, b.pos.z, 14, 3, 0xf4f8ff, .09); P.FX.sound?.('poof', b.pos.x, b.pos.z, .5); } }
function setRide(b, r) { if (b.ride === r) return; b.ride = r; if (P.host) P.emit('ride', { kid: b, ride: r }); }
function readKid(b, a, wait = () => false) { // wait(이름): 아직 답을 못 들은 부탁이 있으면 옛 값으로 되돌리지 않는다
  b.name = str(a[1], 12) || '친구'; const c = num(a[2], 0, COATS.length - 1) | 0; if (c !== b.coat) { b.coat = c; b.overK = null; } /* 옷을 새로 지으면 덧씌운 것도 다시 */ if (!wait('wearHat') && typeof a[3] === 'string' && has(HATS, a[3])) b.hat = a[3];
  const f = a[13] | 0; if (!wait('warp') && !wait('flung')) goal(b, num(a[4], -6000, 6000) / 100, num(a[5], -500, 6000) / 100, num(a[6], -6000, 6000) / 100, num(a[7], -200, 200) / 50, num(a[8], -400, 400) / 10, num(a[9], -400, 400) / 10, num(a[10], -400, 400) / 10, f & 1, f & 2);
  b.in.x = num(a[11], -10, 10) / 10; b.in.z = num(a[12], -10, 10) / 10; b.dizzy = f & 4 ? .5 : 0;
  if (!wait('form')) setForm(b, FORMS[a[14] - 1] || null, num(a[15], 0, 990) / 10); if (!wait('ride') && !wait('form')) setRide(b, word(a[16]));
  const e = word(a[17]); if (e) { b.emo = e; b.emoT = P.T + num(a[18], 0, 200) / 10; } else b.emoT = 0;
  if (num(a[19], 0, 25)) b.throwT = P.T + num(a[19], 0, 25) / 100; if (a[20]) { b.bub = str(a[20], 24); b.bubT = P.T + num(a[21], 0, 100) / 10; }
  const gear = str(a[22], 18); b.gear = /^\d\d?(\.\d\d?){5}$/.test(gear) ? gear : ''; // 가게 차림. 번호가 있는지는 shop.js 가 다시 본다
}
function hold(b, k) { // k 가 b 를 들었다. null 이면 놓았다
  if (b.held === k) return; const old = b.held; if (old) { old.hold = null; b.held = null; if (old === P.me) { b.from = P.me.id; b.mineT = .6; } } // 방금 놓은 것이 나를 밀지 않게
  if (k) { if (k.hold) k.hold.held = null; k.hold = b; b.held = k; }
}
function readBody(a) {
  const id = a[0], kind = KINDS[a[1]]; if (!okId(id) || !kind) return; let b = P.body(id);
  if (kind === 'kid') { const k = list(a[2]); if (b && !b.bot || typeof id !== 'string') return; readKid(b || makeKid({ id, bot: true, remote: true, x: 0, z: 0 }), k); return; }
  if (b?.kind === 'kid') return; let i = 3; const f = a[2] | 0, by = f & 512 ? P.body(a[i++]) : null, at = f & 512 ? null : [num(a[i++], -6500, 6500) / 100, num(a[i++], -2000, 8000) / 100, num(a[i++], -6500, 6500) / 100, num(a[i++], -200, 200) / 50];
  const v = f & 64 ? [num(a[i++], -600, 600) / 10, num(a[i++], -600, 600) / 10, num(a[i++], -600, 600) / 10] : [0, 0, 0], l = f & 128 ? [num(a[i++], -400, 400) / 50, num(a[i++], -300, 300) / 100, num(a[i++], -300, 300) / 100] : [0, 0, 0], fl = f & 256 ? num(a[i++], -500, 500) / 100 : undefined, x = at?.[0] ?? by?.pos.x ?? 0, z = at?.[2] ?? by?.pos.z ?? 0;
  if (kind === 'snow') {
    const ts = []; for (; i + 1 < a.length && ts.length < 8; i += 2) { const m = num(a[i + 1], 0, 2 ** 20) | 0, acc = {}, h = hatNames()[(m >> 6 & 63) - 1]; ACCS.forEach((k, j) => { if (m >> j & 1) acc[k] = 1; }); if (h) acc.hat = h; ts.push({ r: num(a[i], 4, 400, 30) / 100, acc, dmg: (m >> 12) / 20 }); } if (!ts.length) return;
    if (b && b.kind !== 'snow') { drop(b); b = null; } if (!b) b = add({ kind, id, pos: new V(x, 0, z), tiers: ts });
    else { const hurt = ts.reduce((s, t, j) => s + Math.max(0, t.dmg - (b.tiers[j]?.dmg ?? 9)), 0); if (hurt > .04) b.tiltV += Math.min(3, hurt * 3); if (ts.length !== b.tiers.length) b.tiltV += .5; if (ts.length > 1 && b.tiers.length < 2) b.spin.identity(); b.tiers = ts; }
    size(b); b.spd = ts.length > 1 ? 2.6 : WALK;
  } else if (kind === 'item') {
    const what = a[i], h = what === 'hat' ? a[i + 1] : undefined; if (typeof what !== 'string' || !(what === 'hat' ? typeof h === 'string' && has(HATS, h) : has(ITEMS, what))) return;
    if (b && (b.what !== what || (b.v || 0) !== (h || 0))) { drop(b); b = null; } if (!b) { b = makeItem(what, x, 0, z, word(h) || undefined); b.id = id; }
  } else {
    const t = a[i]; if (typeof t !== 'string' || !has(P.NPC, t)) return; if (b && b.npc !== t) { drop(b); b = null; } if (!b) b = makeNpc(t, x, z, { id }); b.st = str(a[i + 1], 24); b.n = num(a[i + 2], -1e8, 1e8) / 100;
  }
  b.still = !!(f & 4); b.ghost = !!(f & 8); b.shot = !!(f & 16); b.dizzy = f & 32 ? .5 : 0; [b.look, b.lean, b.nod] = l; b.float = fl; P.uid = Math.max(P.uid, typeof id === 'number' ? id : 0);
  hold(b, by || null); if (at) goal(b, ...at, ...v, f & 1, f & 2);
}
const qr = new THREE.Quaternion(), ax = new V();
function glide(b, dt) { // 남이 계산하는 몸을 받은 속도로 이어 움직이며 받은 자리로 당긴다
  b.cool -= dt; b.dizzy = Math.max(0, b.dizzy - dt); if (b.mineT > 0 && (b.mineT -= dt) <= 0) b.from = null; const n = b.net; if (!n) return; n.t += dt; if (b.held) return;
  const t = Math.min(n.t, .25), k = 1 - Math.exp(-14 * dt), x0 = b.pos.x, z0 = b.pos.z, fall = !n.g && !b.still && b.kind !== 'npc' && b.float === undefined ? GR : 0, go = n.t < .25 ? dt : 0;
  if (n.t > .6) b.vel.set(0, 0, 0); else b.vel.set(n.vx, n.vy - fall * t, n.vz);
  const x = clamp(n.x + n.vx * t, -LIM - 3, LIM + 3), z = clamp(n.z + n.vz * t, -LIM - 3, LIM + 3); let y = n.y + n.vy * t - fall * t * t / 2, h = heightAt(x, z);
  if (n.g && !n.on && Math.abs(y - h) < .7) y = h; else if (b.kind !== 'npc' && !b.still) y = Math.max(y, h - .05); // 땅은 화면마다 조금 다르니 제 땅에 붙인다
  b.pos.x += n.vx * go; b.pos.y += b.vel.y * go; b.pos.z += n.vz * go; b.pos.x += (x - b.pos.x) * k; b.pos.y += (y - b.pos.y) * k; b.pos.z += (z - b.pos.z) * k; b.yaw = turn(b.yaw, n.yaw, k);
  const mx = b.pos.x - x0, mz = b.pos.z - z0, d = Math.hypot(mx, mz), roll = b.tiers?.length === 1 || b.form === 'ball'; if (d < 1e-4 || d > 2) return;
  if (roll) b.spin.premultiply(qr.setFromAxisAngle(ax.set(mz / d, 0, -mx / d), d / b.r * (n.g ? 1 : .5)));
  if (n.g && !n.on && !iceAt(b.pos.x, b.pos.z)) { b.step += d; const kid = !roll && !b.ride; if (b.step > (kid ? .42 : .14)) { b.step = 0; b.foot = -(b.foot || 1); const g = b.grow; b.grow = 1e-9; trail(b, kid, mx / d, mz / d); b.grow = g; } } // 발자국은 각자 찍는다. 눈덩이는 여기서 자라지 않는다
}

// --- 눈 두께 맞추기: 4m 칸(1024개)마다 0.5m 간격 8×8 을 글자 64개로. 주인이 바뀐 칸만 남는 자리에 실어 보낸다 ---
const ENC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', G = N / 2, B = 8, BN = G / B, level = j => (snow[j] + snow[j + 1] + snow[j + N] + snow[j + N + 1]) / 4;
const quant = v => clamp(Math.round(Math.sqrt(Math.max(0, v) / 4) * 63), 0, 63), depth = q => (q / 63) ** 2 * 4, cell = (t, i) => (((t / BN | 0) * B + (i >> 3)) * 2) * N + ((t % BN) * B + (i & 7)) * 2;
const sentS = new Uint8Array(G * G), first = new Uint8Array(G * G); let scan = 0;
for (let t = 0; t < BN * BN; t++) for (let i = 0; i < 64; i++) first[t * 64 + i] = quant(level(cell(t, i)));
function nextTile(n) { // 보낸 것과 많이 달라진 칸 하나
  for (; n.left > 0; n.left--) { const t = scan; scan = (scan + 1) % (BN * BN); let far = 0; for (let i = 0; i < 64 && far < 2; i++) far = Math.max(far, Math.abs(quant(level(cell(t, i))) - sentS[t * 64 + i])); if (far > 1) { let s = ''; for (let i = 0; i < 64; i++) s += ENC[sentS[t * 64 + i] = quant(level(cell(t, i)))]; return [t, s]; } }
}
function readTile(t, s) {
  if (!Number.isInteger(t) || t < 0 || t >= BN * BN || typeof s !== 'string' || s.length !== 64) return; const q = [...s].map(c => ENC.indexOf(c)); if (q.includes(-1)) return; const mean = q.reduce((a, v) => a + depth(v), 0) / 64;
  for (let i = 0; i < 64; i++) { const j = cell(t, i), v = level(j); if (Math.abs(quant(v) - q[i]) < 2) continue; const d = depth(q[i]) - v, dip = d < 0 && depth(q[i]) < mean - .04; for (const c of [j, j + 1, j + N, j + N + 1]) { snow[c] = clamp(snow[c] + d, 0, 4); if (dip) pack[c] = Math.min(1, pack[c] - d * 5); touch(c); } }
}

async function connect() {
  let room = null; try { room = await window.claude?.use?.('room'); } catch {} if (!room) room = await P.room?.(); /* 아티팩트 밖이면 p2p.js */ if (!room) return;
  const crowd = new Map(), t0 = now(), me = P.me, chip = document.createElement('div'); chip.id = 'netchip'; chip.style.cssText = 'display:inline-block;font-size:16px;background:#4d4a7899;border-radius:12px;padding:3px 12px;margin-top:4px'; chip.hidden = true; $('hud').append(chip);
  let host = false, lead = null, leadH = 0, epoch = 0, seen = 0, dead = false, wipe = false, whole = false, myPeer = ''; // host: 놀이터를 맡았다고 알린 상태
  let beat = 0, sent = '', ver = 0, lastV = -1, lastFx = 0, lastTo = 0, askN = 0, asks = [], fxN = 0, fxs = [], gone = [], sentB = new Map(), sentM = new Map(), modAt = 0, toAt = 0, clock = 0, framed = 0; const feltAt = {};
  net.state = 'connecting'; const awake_ = () => !document.hidden, fresh = p => now() - p.at < 3.5, able = p => fresh(p) && !p.z && p.kid, leads = p => p.h && fresh(p) && now() - p.wAt < 5;
  const mine = () => P.host && host, real = b => b.kind === 'kid' && !b.bot;

  // --- 알리기 ---
  function base() { asks = asks.filter(e => now() - e.at < 4); return { k: packKid(me), z: awake_() ? 0 : 1, h: host ? epoch : 0, b: beat, g: host || whole ? 1 : 0, q: host ? [] : asks.map(e => e.m), y: [leadH, lastTo] }; }
  const out = o => { P.net.bytes = size8(o); P.net.maxBytes = Math.max(P.net.maxBytes || 0, P.net.bytes); try { Promise.resolve(room.presence(o)).catch(() => { P.net.rejects = (P.net.rejects || 0) + 1; }); } catch {} };
  function push() { if (dead) return; const q = base(); q.w = null; const s = JSON.stringify(q); if (s === sent) return; sent = s; if (host && crowd.size) shout(q); else out(q); }
  function shout(q = base()) { // 주인: 눈밭을 CAP 안에 담는다. 바뀐 몸이 먼저, 가만있는 몸은 0.65초마다, 남는 자리에 눈 두께
    for (const p of crowd.values()) flung(p); const t = now(), w = { v: ++ver, t: [int(P.tod, 1e4), int(P.snowing, 100), int(P.wind.x, 100), int(P.wind.z, 100), int(P.gust, 100)] }, all = P.bodies.filter(b => !real(b)), nums = all.map(b => b.id).filter(i => typeof i === 'number').sort((a, b) => a - b), names = all.map(b => b.id).filter(i => typeof i === 'string');
    w.d = nums.map((v, i) => i ? v - nums[i - 1] : v); if (names.length) w.D = names; w.a = [...crowd.values()].filter(p => p.kid).map(p => [p.kid.id, p.done]); const held = P.players.filter(k => k.held).map(k => [k.id, k.held.id]); if (held.length) w.H = held;
    fxs = fxs.filter(e => t - e.at < (e.m[1] === 'burst' || e.m[1] === 'sound' ? .4 : 1.1)); let n = 0; const x = []; for (const e of fxs) { n += e.size; if (n > 750) break; x.push(e.m); } if (x.length) w.x = x;
    n = 0; const o = [], ps = [...crowd.values()].filter(p => p.to.length); toAt++; ps.forEach((_, i) => { const q_ = ps[(i + toAt) % ps.length]; for (const e of q_.to) { const l = size8(e) + 1; if (n && n + l > 500) return; n += l; o.push(e); q_.toSent = e[1]; } }); if (o.length) w.o = o;
    q.w = w; let room_ = CAP - size8(q) - 24; const m = {}; let used = 0;
    for (let i = 0, l = P.mods.length, at = modAt; i < l && used < 420; i++) { const d = P.mods[(at + i) % l]; if (!d.id || !d.pack) continue; const s = sentM.get(d.id) || { s: '', n: 0, at: -9 }; if (t - s.at < .3) continue; let j; try { j = JSON.stringify(d.pack() ?? null); } catch (e) { once('pack ' + d.id, e); continue; } if (j === 'null' || j === s.s && s.n > 1 && t - s.at < 1.1) continue; const b = size8(j) + d.id.length + 4; if (b > room_ - 900 || used && used + b > 700) continue; m[d.id] = JSON.parse(j); used += b; room_ -= b; sentM.set(d.id, { s: j, n: j === s.s ? s.n + 1 : 1, at: t }); modAt = (at + i + 1) % l; }
    if (used) { w.m = m; room_ -= 6; }
    const l = []; for (const b of all) { const a = packBody(b), j = JSON.stringify(a), s = sentB.get(b.id), age = s ? t - s.at : 99, moved = !s || s.s !== j, close = P.players.some(k => Math.abs(k.pos.x - b.pos.x) < 20 && Math.abs(k.pos.z - b.pos.z) < 20); const u = moved || s.n < 2 ? age * (close ? 10 : 7) + .5 : age > .65 ? age * 9 : 0; if (u) l.push({ b, a, j, u, n: moved ? 1 : s.n + 1 }); }
    l.sort((a, b) => b.u - a.u); w.s = []; for (const e of l) { const z = size8(e.j) + 1; if (z > room_) { if (room_ < 60) break; continue; } room_ -= z; w.s.push(e.a); sentB.set(e.b.id, { s: e.j, n: e.n, at: t }); }
    if (sentB.size > all.length + 60) for (const k of sentB.keys()) if (!P.body(k)) sentB.delete(k);
    const g = [], scanN = { left: 96 }; let r = Math.min(room_ - 8, 1100), c; while (r > 80 && (c = nextTile(scanN))) { g.push(...c); r -= 74; } if (g.length) w.g = g;
    out(q);
  }
  const told = {}; function once(k, e) { if (!has(told, k)) { told[k] = 1; console.warn('같이 놀기: ' + k, e); } }

  // --- 받기 ---
  function apply(w) {
    if (!w || typeof w !== 'object' || w.v === lastV || !Number.isFinite(w.v)) return; const start = lastV < 0; lastV = w.v;
    if (wipe) { wipe = false; for (const b of [...P.bodies]) if (!real(b)) drop(b); P.FX.say('친구들 놀이터에 들어왔어요'); }
    const t = list(w.t), d = num(t[0], 0, 9999) / 1e4 - P.tod, e = d > .5 ? d - 1 : d < -.5 ? d + 1 : d; P.tod = (P.tod + (Math.abs(e) > .01 ? e : e * .2) + 1) % 1; P.snowing = num(t[1], 0, 200) / 100; P.wind.set(num(t[2], -3000, 3000) / 100, 0, num(t[3], -3000, 3000) / 100); P.gust = num(t[4], 0, 500) / 100;
    const live = new Set(); let id = 0; for (const v of list(w.d).slice(0, 200)) live.add(id += num(v, 0, 1e9)); for (const v of list(w.D).slice(0, 30)) if (okId(v)) live.add(v);
    for (const b of [...P.bodies]) if (!real(b) && !live.has(b.id)) drop(b);
    for (const a of list(w.s).slice(0, 120)) if (live.has(a?.[0])) try { readBody(a); } catch (e) { once('몸', e); }
    if (!whole) whole = [...live].every(i => P.body(i));
    const hs = new Map(list(w.H).slice(0, 30).filter(h => Array.isArray(h)).map(h => [h[0], h[1]])); for (const k of P.players) { const by = hs.has(k.id) ? P.body(hs.get(k.id)) : null; if (by !== k) hold(k, by || null); }
    if (w.m && typeof w.m === 'object') for (const m of P.mods) if (m.id && m.unpack && has(w.m, m.id)) try { m.unpack(clean(w.m[m.id])); } catch (e) { once('unpack ' + m.id, e); }
    const g = list(w.g); for (let i = 0; i + 1 < g.length && i < 40; i += 2) readTile(g[i], g[i + 1]);
    for (const a of list(w.a).slice(0, 40)) if (Array.isArray(a) && Number.isFinite(a[1])) { if (a[0] === me.id) asks = asks.filter(e => e.m[0] > a[1]); else for (const p of crowd.values()) if (p.kid?.id === a[0]) p.done = Math.max(p.done, a[1]); } // 남의 번호도 외워 둔다. 이어받았을 때 같은 부탁을 두 번 하지 않게
    for (const a of list(w.o).slice(0, 60)) if (Array.isArray(a) && a[0] === me.id && Number.isFinite(a[1]) && a[1] > lastTo) { lastTo = a[1]; play(a[2], [me.id, ...clean(list(a[3])).slice(0, 10)]); }
    let heavy = 0; for (const a of list(w.x).slice(0, 80)) if (Array.isArray(a) && Number.isFinite(a[0]) && a[0] > lastFx) { lastFx = a[0]; if (['pile', 'dig', 'loose'].includes(a[1]) && ++heavy > 8) continue; if (!start && !STATE.has(a[1]) && !(a[1] === 'threw' && a[2]?.[0] === me.id)) play(a[1], clean(list(a[2])).slice(0, 10)); }
  }
  function play(name, a) {
    if (typeof name !== 'string' || !has(P.FX, name)) return; a = a.map(v => v && typeof v === 'object' ? null : v); if (a.length < ({ kick: 4, warp: 4, flung: 7 }[name] || 0)) return;
    if (['burst', 'kick', 'warp', 'flung'].includes(name)) { const q = name === 'burst' ? a : a.slice(1); if (q.some(v => !Number.isFinite(v))) return; if (name === 'burst') { if (a.length < 7) return; a[3] = clamp(a[3], 0, 60); a[4] = clamp(a[4], 0, 20); a[6] = clamp(a[6], 0, 1); } else for (let i = 1; i < a.length; i++) a[i] = clamp(a[i], -60, 60); }
    if (name === 'form' && a[1] !== null && !FORMS.includes(a[1]) || name === 'wearHat' && !(typeof a[1] === 'string' && has(HATS, a[1])) || name === 'ride' && a[1] !== null && !word(a[1])) return;
    try { P.FX[name](...a); } catch (e) { once('효과 ' + name, e); }
  }
  function flung(p) { // 주인: 들고 있던 친구 아이를 놓거나 던졌으면 그 아이의 브라우저에 알린다
    const b = p.kid; if (!b) return; if (host && p.held && !b.held) { net.to(b, 'flung', [b.pos.x, b.pos.y, b.pos.z, b.vel.x, b.vel.y, b.vel.z]); b.net = null; goal(b, b.pos.x, b.pos.y, b.pos.z, b.yaw, b.vel.x, b.vel.y, b.vel.z, 0, 0); } p.held = !!b.held;
  }
  function serve(p) { // 주인: 친구의 부탁을 순서대로 한 번씩
    if (!host || !p.kid) return; const t = now(); p.tok = Math.min(14, p.tok + (t - p.tokAt) * 12); p.tokAt = t;
    for (const e of p.asks) { if (!Array.isArray(e) || !Number.isFinite(e[0]) || e[0] <= p.done) continue; if (p.tok < 1) break; p.tok--; p.done = e[0]; if (typeof e[1] === 'string' && has(P.VERB, e[1])) try { P.VERB[e[1]](p.kid, ...clean(list(e[2])).slice(0, 6)); } catch (x) { once('부탁 ' + e[1], x); } }
  }
  function read(p, q, at) {
    if (!q || typeof q !== 'object') return; if (at !== p.u || at === undefined) { p.u = at; p.at = now(); } // 남의 시계는 믿지 않는다
    const h = num(q.h, 0, 1e9) | 0; if (h !== p.h) p.wAt = now(); if (q.w?.v !== p.w?.v) p.wAt = now(); p.h = h; p.w = q.w; p.z = !!q.z; p.g = q.g ? 1 : 0; seen = Math.max(seen, h);
    const k = list(q.k), id = k[0]; if (typeof id === 'string' && okId(id) && id !== me.id) {
      if (!p.kid || p.kid.dead) { const old = P.body(id); if (old ? real(old) && old.remote && !crowd.has(old.peer) : true) { p.kid = old || makeKid({ id, remote: true, x: 0, z: 0 }); p.kid.peer = p.id; gone = gone.filter(e => e.b !== p.kid); if (!old) p.kid.net = null; } }
      if (p.kid && p.kid.id === id) { const y = list(q.y); if (host && y[0] === epoch && Number.isFinite(y[1])) p.to = p.to.filter(e => e[1] > y[1]); flung(p); readKid(p.kid, k, n => host && p.to.some(e => e[2] === n)); if (p.z) p.kid.in.x = p.kid.in.z = 0; }
    }
    p.asks = list(q.q).slice(0, 8); serve(p);
  }
  function remove(b) { if (P.host && b.ride === 'sled') try { P.VERB.unride(b); } catch {} drop(b); }

  // --- 누가 맡을까 ---
  function elect() {
    if (dead) return; const all = [...crowd.values()], cl = all.filter(leads).sort((a, b) => b.h - a.h || (a.id < b.id ? -1 : 1))[0], up = all.filter(able), has_ = host || whole ? 1 : 0;
    if (host) {
      if (cl && (cl.h > epoch || cl.h === epoch && cl.id < myPeer)) { wipe = true; return guest(cl); }
      if (!awake_() && up.some(p => p.g && now() - p.since > 3)) { host = P.host = false; whole = true; lead = null; leadH = 0; sent = ''; push(); } // 자리를 비우니 넘긴다
      return;
    }
    if (cl) { if (lead !== cl || leadH !== cl.h) { if (P.host) { wipe = true; whole = false; } guest(cl); } return; }
    if (lead) { lead = null; leadH = 0; }
    if (now() - t0 < 2.5 || !awake_() || up.some(p => p.g > has_ || p.g === has_ && p.id < myPeer)) return;
    const took = !P.host; host = P.host = true; wipe = false; epoch = Math.max(seen, epoch) + 1; leadH = 0; asks = []; sentB.clear(); sentM.clear(); sentS.set(first); net.state = 'on';
    if (took) { for (const b of P.bodies) if (!real(b)) { b.net = null; b.remote = false; b.cool = 0; } if (!P.bodies.some(b => !real(b))) P.seed?.(); P.FX.say('놀이터를 이어받았어요. 계속 놀아요'); }
    for (const p of all) { p.to = []; p.held = !!p.kid?.held; serve(p); } sent = ''; push();
  }
  function guest(p) { host = P.host = false; lead = p; leadH = p.h; lastV = -1; lastFx = lastTo = 0; fxs = []; for (const q of crowd.values()) q.to = []; for (const b of P.bodies) if (b.bot) b.remote = true; net.state = 'on'; sent = ''; push(); }
  function faces() { net.count = crowd.size + 1; const off = room.connected?.() === false; chip.hidden = !crowd.size && !off; chip.textContent = off ? '연결을 기다려요' : `친구 ${crowd.size}명`; }

  function fail() { // 이어질 수 없게 되면 지금 눈밭으로 혼자 논다
    if (dead) return; dead = true; host = false; P.host = true; for (const p of crowd.values()) if (p.kid) drop(p.kid); for (const e of gone) drop(e.b); crowd.clear(); for (const b of P.bodies) { b.net = null; b.remote = false; } net.state = 'solo'; net.count = 1; chip.hidden = true; if (wipe) wipe = false;
  }
  room.onPeers(({ peers, left: bye }) => {
    if (dead) return;
    for (const q of list(peers)) {
      if (q.sameTab) { myPeer = q.peer; continue; } if (q.kind !== undefined && q.kind !== 'viewer') continue; let p = crowd.get(q.peer);
      if (!p) { if (crowd.size >= MAXP - 1) continue; p = { id: q.peer, since: now(), at: now(), wAt: now(), h: 0, done: 0, tok: 14, tokAt: now(), asks: [], to: [], toN: 0 }; crowd.set(q.peer, p); sentS.set(first); sentB.clear(); sentM.clear(); /* 새 친구에게는 처음부터 */ }
      if (q.updatedAt !== undefined && q.updatedAt === p.u) continue; try { read(p, q.presence, q.updatedAt); } catch (e) { once('친구 신호', e); }
      if (!p.hi && p.kid) { p.hi = true; if (now() - t0 > 4) P.FX.say(`${p.kid.name}님이 놀러 왔어요!`); }
    }
    for (const q of list(bye)) { const p = crowd.get(q.peer); if (!p) continue; crowd.delete(q.peer); if (p.kid) { gone.push({ b: p.kid, at: now() }); p.kid.in.x = p.kid.in.z = 0; if (p.hi) P.FX.say(`${p.kid.name}님이 집에 갔어요`); } }
    elect(); if (lead) try { apply(lead.w); } catch (e) { once('눈밭', e); } faces();
  }, fail);
  room.onConnection?.(faces, () => {});

  Object.assign(net, {
    tick(dt) {
      framed = now(); if (dead) return;
      for (const p of crowd.values()) flung(p); // glide 가 속도를 덮기 전에
      for (const b of P.bodies) if (b !== me && (!P.host || b.remote)) glide(b, dt);
      if (!P.host) P.tod = (P.tod + dt / DAYLEN) % 1;
      for (const p of crowd.values()) { serve(p); if (p.kid && now() - p.at > 8 && !p.z) { remove(p.kid); p.kid = null; } }
      if (gone.length) gone = gone.filter(e => now() - e.at < 5 || (remove(e.b), false));
      if ((clock += dt) >= RATE) { clock = clock > RATE * 2 ? 0 : clock - RATE; if (crowd.size) { if (host) sent = ''; push(); } }
    },
    fx(name, a) { if (!host || !crowd.size || STATE.has(name)) return; const m = [++fxN, name, args(a)]; fxs.push({ m, at: now(), size: size8(m) + 1 }); if (fxs.length > 60) { const i = fxs.findIndex(e => e.m[1] === 'burst' || e.m[1] === 'sound'); fxs.splice(Math.max(0, i), 1); } },
    to(b, name, a) {
      if (!P.host) return; const p = [...crowd.values()].find(p => p.kid === b); if (!p) return; a = args(a); const l = p.to.at(-1);
      if (name === 'kick' && l?.[2] === 'kick' && l[1] > (p.toSent || 0)) { for (let i = 0; i < 3; i++) l[3][i] = (l[3][i] || 0) + (a[i] || 0); return; } // 아직 안 보낸 것끼리 합친다
      if (p.to.length < 40) p.to.push([b.id, ++p.toN, name, a]); if (name === 'form') setForm(b, a[0], a[1] || 3); else if (name === 'ride') setRide(b, a[0]); else if (name === 'wearHat' && has(HATS, a[0])) b.hat = a[0]; else if (name === 'warp') { b.net = null; goal(b, a[0], a[1], a[2], b.yaw, 0, 0, 0, 0, 0); }
    },
    ask(name, a) { if (P.host || dead || asks.length >= 8) return; asks.push({ m: [++askN, name, args(a)], at: now() }); if (name === 'throw') P.FX.threw(me.id); push(); },
    peek: () => ({ host, lead: lead?.id, myPeer, epoch, crowd: crowd.size, asks: asks.length, to: [...crowd.values()].map(p => p.to.length), lastTo, whole, rejects: P.net.rejects || 0, max: P.net.maxBytes })
  });
  const felt = (what, ...a) => { if (P.host || asks.length > 4 || now() - (feltAt[what] || -9) < .25) return; feltAt[what] = now(); net.ask('felt', [what, ...a]); };
  P.on('jump', e => { if (e.kid === me) felt('jump'); }); P.on('land', e => { if (e.body === me) felt('land', e.v); }); P.on('bump', e => { if (e.a === me && e.col) felt('bump', e.v, P.cols.indexOf(e.col), e.nx, e.nz); });
  setInterval(() => { beat++; elect(); if (now() - framed > .6) { for (const p of crowd.values()) serve(p); sent = ''; } push(); faces(); }, 500);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { me.in.x = me.in.z = 0; me.vel.set(0, 0, 0); } elect(); sent = ''; push(); }); push(); faces();
}
const net = P.net = { count: 1, state: 'solo', connect, tick() {}, fx() {}, to() {}, ask() {} };
}
