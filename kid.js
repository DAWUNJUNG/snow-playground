'use strict';
// 아이: 모습, 손으로 하는 일, 조작, 카메라
const COATS = ['#e98389', '#7fa8e0', '#8cc49a', '#f3c063', '#b79be0', '#ef9f6b', '#76c5c9', '#d98fc0'], SKIN = '#f6d9c2';
function makeKid(o = {}) { // {id, name, coat 0~7, hat, x, z, remote}
  const x = o.x ?? rnd(3, -3), z = o.z ?? 42 + rnd(2, -2), b = add({ kind: 'kid', id: o.id || 'k' + Math.random().toString(36).slice(2, 8), name: o.name || '친구', coat: o.coat ?? 0, hat: o.hat || 'beanie', pos: new V(x, heightAt(x, z), z), r: .34, h: 1.25, mass: 40, remote: !!o.remote, bot: !!o.bot, yaw: Math.PI });
  b.form = null; b.formT = 0; b.ride = null; b.emo = null; b.emoT = 0; return b;
}
function buildKid(b) {
  const c = COATS[b.coat] || COATS[0], g = b.mesh; g.clear(); b.skin = b.coat; const opt = { line: true };
  const part = (k, p, x, y, z) => { const m = toy('kid' + k, p, opt); m.position.set(x, y, z); m.rotation.order = 'YXZ'; return m; };
  const rig = b.rig = new THREE.Group(); g.add(rig);
  b.torso = part('t' + b.coat, [['cap', [.25, .16], c, [0, .5, 0], [0, 0, 0], [1.08, 1, .95]], ['ring', [.25, .07], '#fff3e2', [0, .3, 0], [Math.PI / 2, 0, 0]], ['cyl', [.03, .03, .34, 6], '#fff3e2', [0, .52, .235]]], 0, 0, 0);
  b.head = part('h', [['ball', [.27, 18], SKIN], ['ball', [.034, 8], '#45416a', [-.1, .02, .25]], ['ball', [.038, 8], '#45416a', [.105, .035, .248]], ['ball', [.045, 8], '#efb1a3', [0, -.045, .27]], ['ball', [.05, 8], '#f2b7ab', [-.17, -.06, .2], [0, 0, 0], [1, .6, .4]], ['ball', [.05, 8], '#f2b7ab', [.18, -.05, .2], [0, 0, 0], [1, .6, .4]], ['ring', [.045, .011, Math.PI], '#45416a', [.015, -.105, .245], [.3, 0, Math.PI + .15]]], 0, .96, 0);
  b.hatM = new THREE.Mesh(kit('khat' + b.hat, HATS[b.hat] || HATS.beanie), matToy); b.hatM.castShadow = true; b.hatM.scale.setScalar(.285); b.head.add(b.hatM); b.hatS = b.hat;
  const arm = [['cap', [.075, .2], c, [0, -.14, 0]], ['ball', [.095, 10], '#6d679f', [0, -.31, 0]]], leg = [['cyl', [.09, .1, .2], '#6d679f', [0, -.08, 0]], ['ball', [.12, 10], '#5b4a55', [0, -.17, .04], [0, 0, 0], [.95, .62, 1.3]]];
  b.aL = part('a' + b.coat, arm, -.28, .66, 0); b.aR = part('a' + b.coat, arm, .28, .66, 0); b.lL = part('l', leg, -.12, .26, 0); b.lR = part('l', leg, .12, .26, 0); rig.add(b.torso, b.head, b.aL, b.aR, b.lL, b.lR);
  b.sled = toy('itemsled', ITEMS.sled, opt); b.sled.visible = false; g.add(b.sled); b.over = b.overK = null;
}
const OVER = { // 모습이 바뀌었을 때 덧씌우는 것
  lump: () => toy('ovlump', [['ball', [.62, 18], SNOWC, [0, .5, 0], [0, 0, 0], [1, 1.05, 1]], ['ball', [.42, 14], SNOWC, [.22, .22, .2]], ['ball', [.05, 8], '#45416a', [-.14, .72, .55]], ['ball', [.06, 8], '#45416a', [.15, .75, .54]]], { line: true }),
  ball: () => toy('ovball', [['ball', [.72, 20], SNOWC]], { line: true }),
  man: () => toy('ovman', [['ball', [.5, 18], SNOWC, [0, .45, 0]], ['ball', [.34, 14], SNOWC, [0, 1.02, -.05]]], { line: true }),
  ice: () => { const m = new THREE.Mesh(kit('ovice', [['box', [.95, 1.45, .8], '#bfe6f5', [0, .74, 0]]]), new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .55 })); return m; }
};
function drawKid(b, dt) {
  if (!b.rig || b.skin !== b.coat) buildKid(b); if (b.hatS !== b.hat) { b.hatM.geometry = kit('khat' + b.hat, HATS[b.hat] || HATS.beanie); b.hatS = b.hat; }
  const g = b.mesh, r = b.rig, sp = Math.hypot(b.vel.x, b.vel.z), t = P.T, w = clamp(sp / 5, 0, 1), ph = (b.walkP = (b.walkP || 0) + sp * dt * 2.6), s = Math.sin(ph), f = b.form, big = b.hold && b.hold.pos.y > b.pos.y + 1;
  g.position.copy(b.pos); g.rotation.set(0, b.yaw, 0); r.position.set(0, 0, 0); r.rotation.set(0, 0, 0); r.scale.setScalar(1); b.head.rotation.set(0, 0, Math.sin(ph) * .06 * w); b.head.position.y = .96 + Math.abs(s) * .035 * w + Math.sin(t * 2 + b.pos.x) * .006;
  let aL = [s * .9 * w, 0, -.35], aR = [-s * .9 * w, 0, .35], lL = -s * .8 * w, lR = s * .8 * w, tw = s * .07 * w;
  if (!b.ground && !b.ride) { aL = [-.4, 0, -1.9 + Math.sin(t * 16) * .15]; aR = [-.4, 0, 1.9 - Math.sin(t * 16) * .15]; lL = -.5; lR = .4; }
  if (b.hold) { const q = big ? -2.9 : -1.25; aR = [q, 0, .15]; aL = big ? [q, 0, -.15] : aL; }
  if (t < (b.throwT || 0)) aR = [-2.6 + (1 - (b.throwT - t) / .25) * 2.6, 0, .2];
  b.sled.visible = !!b.ride; if (b.ride) { r.position.y = .12; lL = lR = -1.45; aL = [-.9, 0, -.2]; aR = [-.9, 0, .2]; const n = normalAt(b.pos.x, b.pos.z, n0, .5), c = Math.cos(b.yaw), sn = Math.sin(b.yaw); g.rotation.order = 'YXZ'; g.rotation.x = b.ground ? Math.atan2(n.x * sn + n.z * c, n.y) : clamp(-b.vel.y * .05, -.5, .6); g.rotation.z = b.ground ? -Math.atan2(n.x * c - n.z * sn, n.y) : (b.trick || 0); }
  if (b.emo && t < b.emoT) { const e = Math.sin(t * 9); if (b.emo === 'wave') aR = [0, 0, 2.5 + e * .4]; else if (b.emo === 'laugh') { aL = aR = [-.7, 0, 0]; r.rotation.x = -.15 + e * .08; } else if (b.emo === 'wiggle') { r.rotation.y = e * .5; r.rotation.x = .35; tw = e * .25; } else if (b.emo === 'cry') { aL = [-2.2, .6, 0]; aR = [-2.2, -.6, 0]; r.rotation.x = .2 + e * .04; } else if (b.emo === 'point') aR = [-1.5, 0, .1]; else if (b.emo === 'cheer') { aL = [0, 0, -2.7 + e * .2]; aR = [0, 0, 2.7 - e * .2]; r.position.y = Math.abs(e) * .12; } else if (b.emo === 'pose') { aL = [0, 0, -2.3]; aR = [-.6, 0, .9]; lR = -.5; } }
  if (f !== 'flop') b.lay = 0; else { b.lay ||= sp > .8 ? 1 : -1; /* 움직이다 넘어지면 배로, 가만히 누우면 등으로 */ r.rotation.x = b.lay * Math.PI / 2; r.position.y = .25; aL = [0, 0, -1.5 + Math.sin(t * 7) * .5]; aR = [0, 0, 1.5 - Math.sin(t * 7) * .5]; }
  if (f === 'head') { r.rotation.x = Math.PI; r.position.y = .74; lL = Math.sin(t * 17) * .8; lR = -Math.sin(t * 17) * .8; aL = [0, 0, -1.2]; aR = [0, 0, 1.2]; }
  if (b.dizzy > 0) { b.head.rotation.z = Math.sin(t * 9) * .3; r.rotation.z += Math.sin(t * 7) * .12; }
  if ((b.overK || null) !== (OVER[f] ? f : null)) { if (b.over) { g.remove(b.over); b.over = null; } if (OVER[f]) { b.over = OVER[f](); g.add(b.over); } b.overK = OVER[f] ? f : null; }
  if (f === 'ball') { b.over.position.y = .7; r.position.y = .1; g.rotation.set(0, 0, 0); g.quaternion.identity(); r.quaternion.copy(b.spin); r.position.set(0, .7, 0).add(tmp.set(0, -.62, 0).applyQuaternion(b.spin)); b.over.quaternion.copy(b.spin); aL = [0, 0, -1.6]; aR = [0, 0, 1.6]; lL = -.3; lR = .3; r.scale.setScalar(1.22); }
  if (f === 'lump') { b.over.rotation.z = Math.sin(ph) * .12 * w; r.scale.setScalar(.7); } if (f === 'man') { b.over.rotation.z = Math.sin(ph) * .15; b.head.position.y = 1.12; } if (f === 'ice') { b.over.rotation.z = r.rotation.z = Math.sin(ph) * .18; aL = [0, 0, -.6]; aR = [0, 0, .6]; lL = lR = 0; }
  b.aL.rotation.set(...aL); b.aR.rotation.set(...aR); b.lL.rotation.x = lL; b.lR.rotation.x = lR; b.torso.rotation.z = tw;
}
P.FX.form = (id, f, d) => { const b = P.body(id); if (!b) return; b.form = f; b.formT = P.T + clamp(+d || 3, 0, 99); if (f) { b.ride = null; b.r = f === 'ball' ? .7 : .34; } else b.r = .34; P.emit('form', { kid: b, form: f }); };
P.FX.ride = (id, k) => { const b = P.body(id); if (!b) return; b.ride = k; P.emit('ride', { kid: b, ride: k }); };
P.FX.wearHat = (id, h) => { const b = P.body(id); if (b) b.hat = h; };
P.FX.emo = (id, e, d = 2) => { const b = P.body(id); if (b) { b.emo = e; b.emoT = P.T + d; } };
P.emote = (b, e, d) => P.to(b, 'emo', e, d);

// --- 손으로 하는 일(주인에서 실행) ---
const front = (k, d = .9) => [k.pos.x + Math.sin(k.yaw) * d, k.pos.z + Math.cos(k.yaw) * d];
const hands = (k, b) => { if (k.hold) letGo(k); if (b.held) b.held.hold = null; k.hold = b; b.held = k; b.shot = false; b.lastBy = k.id; b.still = false; };
const letGo = k => { const b = k.hold; if (b) { b.held = null; k.hold = null; } return b; };
const V8 = P.VERB; // 모두 (kid, ...인자)
V8.scoop = k => { if (k.hold || P.bodies.length > 120 || snowAt(...front(k, .5)) < .06) return; const [x, z] = front(k, .5); stamp(x, z, .4, .12); hands(k, makeBall(x, k.pos.y + .5, z, .13)); P.sound('scoop', x, z, .6); P.emit('scoop', { by: k }); };
V8.grab = (k, id) => { const b = P.body(id); if (!b || k.hold || b.held || b.still || b.kind === 'kid' && b.form !== 'ball' || Math.hypot(b.pos.x - k.pos.x, b.pos.z - k.pos.z) > 3 || isMan(b)) return; hands(k, b); P.sound('pat', b.pos.x, b.pos.z, .5); P.emit('grab', { by: k, body: b }); };
V8.behead = (k, id) => { const b = P.body(id); if (!b || k.hold || !isMan(b) || Math.hypot(b.pos.x - k.pos.x, b.pos.z - k.pos.z) > 3.2) return; b.lastBy = k.id; const o = knock(b, b.tiers.length - 1)[0]; if (o) { o.cool = 0; hands(k, o); } };
V8.put = k => { const b = letGo(k); if (!b) return; const [x, z] = front(k, .5 + b.r); b.pos.set(x, Math.max(heightAt(x, z), k.pos.y) + .05, z); b.vel.set(0, 0, 0); b.cool = .5; };
V8.throw = (k, x, y, z) => { const b = letGo(k); if (!b) return; const m = Math.hypot(x, y, z) || 1, v = b.kind === 'kid' ? 9 : clamp(17 - Math.max(0, b.mass - 1) * .5, 5.5, 17); [x, y, z] = [x / m, y / m, z / m].map(q => Number.isFinite(q) ? q : 0);
  b.pos.set(k.pos.x + x * (.5 + b.r), k.pos.y + (b.r > .25 ? 1.35 : 1), k.pos.z + z * (.5 + b.r)); b.vel.set(x * v + k.vel.x * .5, y * v + Math.max(0, k.vel.y) * .3, z * v + k.vel.z * .5); b.ground = false; b.by = k.id; b.lastBy = k.id; b.from = k.id; b.cool = .35; b.born = P.T; b.shot = b.kind !== 'kid' && b.r < .23; P.fx('threw', k.id); P.sound('throw', k.pos.x, k.pos.z, .6); if (iceAt(k.pos.x, k.pos.z)) P.kick(k, -x * 1.6, 0, -z * 1.6); P.emit('throw', { by: k, body: b }); };
P.FX.threw = id => { const b = P.body(id); if (b) b.throwT = P.T + .25; };
V8.stack = (k, id) => { const b = P.body(id), o = k.hold; if (!b?.tiers || !o || Math.hypot(b.pos.x - k.pos.x, b.pos.z - k.pos.z) > 3.2) return; if (!stack(b, o)) P.tell(k, o.tiers?.[0].r > headOf(b).r ? '너무 커서 안 올라가요' : '너무 작아서 굴러떨어져요'); };
V8.dress = (k, id) => { const b = P.body(id), o = k.hold; if (!b?.tiers || o?.kind !== 'item' || !(o.what in LOOKS || o.what === 'hat')) return; const old = takeOff(b, o.what); wear(b, o.what, o.what === 'hat' ? o.v : 1); const what = o.what; drop(o); if (old) spill(what, old, b.pos.x, b.pos.y + b.h, b.pos.z); P.sound('pat', b.pos.x, b.pos.z); P.pop(b, pick(['오!', '좋은데요?', '음… 멋져요', '이게 저예요?'])); P.emit('dress', { man: b, what, v: o.v, by: k }); };
V8.wearme = k => { const o = k.hold; if (o?.what !== 'hat') return; const old = k.hat, v = o.v; drop(o); P.to(k, 'wearHat', v); k.hat = v; if (old !== 'beanie') spill('hat', old, k.pos.x, k.pos.y + 1.4, k.pos.z); P.emit('hat', { kid: k, hat: v }); };
V8.ride = (k, id) => { const b = P.body(id); if (!b || b.what !== 'sled' || k.ride || b.held && b.held !== k) return; const x = b.pos.x, z = b.pos.z; if (k.hold && k.hold !== b) V8.put(k); drop(b); P.to(k, 'ride', 'sled'); k.ride = 'sled'; };
V8.unride = k => { if (!k.ride) return; P.to(k, 'ride', null); k.ride = null; if (P.bodies.length > 120) return; const [x, z] = front(k, 1); const o = makeItem('sled', x, k.pos.y + .1, z); o.yaw = k.yaw; o.vel.copy(k.vel).multiplyScalar(.9); o.cool = .5; o.from = k.id; };
V8.use = (k, id) => { const s = P.spots.find(s => s.id === id); if (s && Math.hypot(s.x - k.pos.x, s.z - k.pos.z) < s.r + 1.2 && (!s.can || s.can(k))) { s.use(k); P.emit('use', { by: k, spot: s }); } };
P.on('bump', e => { const k = e.a; if (e.col && k.ride && e.v > 6.5 && P.host) { P.VERB.unride(k); P.kick(k, e.nx * 3, 5, e.nz * 3); P.form(k, 'head', 2.2); P.sound('bonk', k.pos.x, k.pos.z); P.emit('crash', { kid: k, v: e.v }); } }); // 썰매째 들이받으면 거꾸로 박힌다

function aim(k) { // 보는 쪽으로 던지되 가까운 과녁이 있으면 살짝 도와준다
  const y = P.look.yaw, d = [Math.sin(y), 0, Math.cos(y)], sp = k.hold ? clamp(17 - Math.max(0, k.hold.mass - 1) * .5, 5.5, 17) : 17; let best = .3, to = null;
  for (const b of P.bodies) if (b !== k && b !== k.hold && !b.held && b.kind !== 'item') { const x = b.pos.x - k.pos.x, z = b.pos.z - k.pos.z, r = Math.hypot(x, z); if (r < 1 || r > 22) continue; const a = Math.abs(Math.atan2(Math.sin(Math.atan2(x, z) - y), Math.cos(Math.atan2(x, z) - y))) + r * .006; if (a < best) { best = a; to = b; } }
  if (to) { const x = to.pos.x + to.vel.x * .3 - k.pos.x, z = to.pos.z + to.vel.z * .3 - k.pos.z, r = Math.hypot(x, z), h = to.pos.y + to.h * .72 - k.pos.y - 1, t = r / sp; const vy = (h + GR * t * t / 2) / t; return [x / r * sp, vy, z / r * sp]; }
  return [d[0], .32 + clamp(-P.look.pitch, -.2, .5), d[2]];
}
function choose(k) { // 지금 「손」 단추가 할 일
  if (k.form) return ['shake', '버둥버둥']; if (k.ride) return ['unride', '내리기']; const h = k.hold, [fx, fz] = front(k, .7);
  if (h) {
    if (h.what === 'sled') return ['ride', '타기', h.id]; const m = P.near(fx, fz, 1.9, b => b !== h && b.kind === 'snow' && !b.held);
    if (h.kind === 'item' && (h.what in LOOKS || h.what === 'hat') && m) return ['dress', '꾸며 주기', m.id]; if (h.what === 'hat') return ['wearme', '모자 쓰기'];
    if (h.kind === 'snow' && h.r > .22 && m && m.tiers.length + h.tiers.length < 7) return ['stack', '올리기', m.id]; return ['throw', '던지기'];
  }
  const s = P.near(fx, fz, 1.5, b => b.kind === 'item' && !b.held && !b.still || b.kind === 'snow' && !b.held && b.tiers.length === 1 && b.r <= .75); if (s) return s.what === 'sled' ? ['ride', '타기', s.id] : ['grab', s.kind === 'item' ? '줍기' : '들기', s.id];
  if (snowAt(fx, fz) >= .06 && !k.on) return ['scoop', '눈 뭉치기']; const m = P.near(fx, fz, 1.2, b => isMan(b) && !b.held && !b.still); if (m) return ['behead', '머리 떼기', m.id]; return ['none', '손'];
}
const spotFor = k => { let best = null, d = 1e9; for (const s of P.spots) { const e = Math.hypot(s.x - k.pos.x, s.z - k.pos.z); if (e < s.r && e < d && (s.y === undefined || Math.abs(s.y - k.pos.y) < 2.5) && (!s.can || s.can(k))) { best = s; d = e; } } return best; };
function actA() { const k = P.me, [v, , a] = choose(k); if (v === 'shake') return shake(k); if (v === 'none') return; if (v === 'throw') return P.do('throw', ...aim(k)); P.do(v, a); }
function actB() { const k = P.me; if (k.form) return shake(k); const s = spotFor(k); if (s) return P.do('use', s.id); if (k.hold) return P.do('put'); const m = P.near(...front(k, .7), 1.2, b => isMan(b) && !b.held && !b.still); if (m) return P.do('behead', m.id); P.menuB ? P.menuB() : P.emote(k, 'wave'); }
function labelB() { const k = P.me; if (k.form) return ''; const s = spotFor(k); if (s) return typeof s.label === 'function' ? s.label(k) : s.label; if (k.hold) return '내려놓기'; return P.near(...front(k, .7), 1.2, b => isMan(b) && !b.held && !b.still) ? '머리 떼기' : '몸짓'; }
function shake(k) { k.formT -= .45; P.burst(k.pos.x, k.pos.y + .8, k.pos.z, 4, 2); P.sound('pat', k.pos.x, k.pos.z, .4); }
function jump(k) { if (k.form) return shake(k); if (k.ground) { k.vel.y = 6.6; k.ground = false; k.pos.y += .02; P.FX.sound?.('jump', k.pos.x, k.pos.z, .5); P.emit('jump', { kid: k }); } }
function stepKid(b, dt) { // 이 브라우저가 맡은 아이(나와 로봇)
  if (b.form && P.T > b.formT) { const f = b.form; P.FX.form(b.id, null); if (f !== 'flop') { P.burst(b.pos.x, b.pos.y + .6, b.pos.z, 14, 3); P.sound('poof', b.pos.x, b.pos.z, .5); if (f !== 'ball') b.vel.y = 3; } }
  const i = b.in, stuck = b.form === 'head' || b.form === 'flop' || b.held; b.slow = b.form === 'lump' || b.form === 'man' ? .5 : b.form === 'ice' ? .35 : b.hold && b.hold.mass > 8 ? .72 : 1; if (stuck) i.x = i.z = 0;
  if (i.jump) { i.jump = false; jump(b); } const m = Math.hypot(i.x, i.z), sp = Math.hypot(b.vel.x, b.vel.z);
  if (b.ride && sp > .6) b.yaw = turn(b.yaw, Math.atan2(b.vel.x, b.vel.z), dt * 8); else if (m > .1) b.yaw = turn(b.yaw, Math.atan2(i.x, i.z), dt * 12);
}

// --- 조작 ---
P.look = { yaw: Math.PI, pitch: .32, dist: 6.5, idle: 9 }; const keys = {}, stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, drag = { id: null }; P.keys = keys;
const el = $('c'), busy = () => document.activeElement?.tagName === 'INPUT' || document.querySelector('dialog[open]');
addEventListener('keydown', e => { if (busy()) return; if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (e.repeat) return; keys[e.code] = 1; if (e.code === 'Space') P.me.in.jump = true; if (e.code === 'KeyF' || e.code === 'Enter') actA(); if (e.code === 'KeyE') actB(); });
addEventListener('keyup', e => { delete keys[e.code]; }); const calm = () => { for (const k in keys) delete keys[k]; stick.id = drag.id = null; stick.x = stick.y = 0; $('stick').hidden = true; }; addEventListener('blur', calm);
el.addEventListener('pointerdown', e => { P.wake?.(); if (e.pointerType !== 'mouse' && e.clientX < innerWidth * .45 && stick.id === null) { stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; stick.x = stick.y = 0; const s = $('stick'); s.hidden = false; s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; s.firstElementChild.style.transform = ''; } else if (drag.id === null) { drag.id = e.pointerId; drag.x = e.clientX; drag.y = e.clientY; drag.far = 0; drag.t = e.timeStamp; } try { el.setPointerCapture(e.pointerId); } catch {} });
el.addEventListener('pointermove', e => { if (e.pointerId === stick.id) { let x = (e.clientX - stick.ox) / 52, y = (e.clientY - stick.oy) / 52; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } stick.x = x; stick.y = y; $('stick').firstElementChild.style.transform = `translate(${x * 40}px,${y * 40}px)`; } else if (e.pointerId === drag.id) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.far += Math.abs(dx) + Math.abs(dy); P.look.yaw -= dx * .0062; P.look.pitch = clamp(P.look.pitch + dy * .0045, -.12, 1.15); P.look.idle = 0; } });
const lift = e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; $('stick').hidden = true; } else if (e.pointerId === drag.id) { drag.id = null; if (e.type === 'pointerup' && drag.far < 7 && e.timeStamp - drag.t < 350) actA(); } }; el.addEventListener('pointerup', lift); el.addEventListener('pointercancel', lift);
el.addEventListener('wheel', e => { e.preventDefault(); P.look.dist = clamp(P.look.dist * (1 + e.deltaY * .001), 3, 15); }, { passive: false });
for (const [id, f] of [['bA', actA], ['bB', actB], ['bJ', () => { P.me.in.jump = true; }]]) { const b = $(id); b.onpointerdown = e => { e.preventDefault(); P.wake?.(); f(); }; b.onclick = e => { if (e.detail === 0) f(); }; }
function input() {
  const k = P.me; let x = stick.x + (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), y = -stick.y + (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0); const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
  const s = Math.sin(P.look.yaw), c = Math.cos(P.look.yaw); k.in.x = s * y - c * x; k.in.z = c * y + s * x; P.moving = m;
}
const focus = new V(), eye = new V(); let arm = 6.5, camInit = false;
function camera(dt) {
  const k = P.me, l = P.look, sp = Math.hypot(k.vel.x, k.vel.z); l.idle += dt; if (l.idle > 1.6 && sp > 1.5) { const a = Math.atan2(k.vel.x, k.vel.z), d = Math.atan2(Math.sin(a - l.yaw), Math.cos(a - l.yaw)); if (Math.abs(d) < 2.4) l.yaw += d * dt * (k.ride || k.form === 'ball' ? 1.9 : .75); if (k.ride) l.pitch = damp(l.pitch, .38, 1, dt); }
  const f = P.shot?.() || null, tx = f ? f.x : k.pos.x, ty = f ? f.y : k.pos.y + 1.15, tz = f ? f.z : k.pos.z; if (!camInit) { focus.set(tx, ty, tz); camInit = true; } focus.x = damp(focus.x, tx, 14, dt); focus.y = damp(focus.y, ty, 9, dt); focus.z = damp(focus.z, tz, 14, dt); if (focus.distanceTo(tmp.set(tx, ty, tz)) > 12) focus.copy(tmp);
  const want = (f?.dist || l.dist) + sp * .13 + (innerWidth < innerHeight ? 1.2 : 0), yaw = f?.yaw ?? l.yaw, pit = f?.pitch ?? l.pitch, dx = -Math.sin(yaw) * Math.cos(pit), dy = Math.sin(pit), dz = -Math.cos(yaw) * Math.cos(pit); let far = want;
  for (let q = .8; q < want; q += .4) { const x = focus.x + dx * q, y = focus.y + dy * q, z = focus.z + dz * q; if (y < heightAt(x, z) + .3 || P.cols.some(c => c.wall && Math.abs(x - c.x) < (c.r || c.hx) + .3 && Math.abs(z - c.z) < (c.r || c.hz) + .3 && y < c.y + c.h && y > c.y)) { far = q - .3; break; } }
  arm = far < arm ? Math.max(far, arm - dt * 40) : damp(arm, far, 4, dt); eye.set(focus.x + dx * arm, focus.y + dy * arm, focus.z + dz * arm); eye.y = Math.max(eye.y, heightAt(eye.x, eye.z) + .35); P.cam.position.copy(eye); if (P.shake > 0) { P.cam.position.x += rnd(.12, -.12) * P.shake; P.cam.position.y += rnd(.12, -.12) * P.shake; P.shake = Math.max(0, P.shake - dt * 2); }
  P.cam.lookAt(focus.x, focus.y + .25, focus.z);
}
