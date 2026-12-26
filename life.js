'use strict';
// 놀이터에 사는 것들: 눈사람의 마음, 펭귄, 강아지, 새, 산타, 가끔 벌어지는 소동. 전부 주인 브라우저가 움직이고 손님은 그리기만 한다
{
const { sin, cos, atan2, hypot, abs, min, max } = Math;
const HATK = ['bucket', 'top', 'santa', 'beanie', 'pot', 'cone', 'fish', 'crown'], SUBS = ['icicle', 'fishy', 'snownose'];
// 모자를 뺏긴 아이의 까치집. 모자 목록을 훑는 곳에 끼지 않게 숨겨 둔다
Object.defineProperty(HATS, 'none', { value: [['ball', [.3, 10], '#8d6a55', [0, .86, 0], [0, 0, 0], [1.5, .6, 1.3]], ['cone', [.12, .5, 6], '#8d6a55', [.1, 1.12, 0], [0, 0, -.5]], ['cone', [.1, .4, 6], '#8d6a55', [-.12, 1.08, .05], [0, 0, .6]]] });
// 코 대신 끼우는 것과 번쩍 든 팔. ACCS 는 친구에게 보내는 비트 자리라 늘리지 않고, 그릴 때만 덧붙인다
const EXTRA = {
  icicle: [['cone', [.12, .8, 6], '#a9d9ee', [.02, .02, 1.25], [Math.PI / 2 + .15, 0, .1]]],
  fishy: [['ball', [.2, 10], '#7fb4c9', [.02, 0, 1.2], [0, 0, .1], [.6, .8, 1.7]], ['cone', [.17, .26, 4], '#5f97b0', [.03, .02, 1.6], [-1.57, 0, 0]], ['ball', [.04, 6], '#45416a', [.12, .06, 1.04]]],
  snownose: [['ball', [.19, 10], '#dfe9f8', [.03, .02, 1.02]]],
  raised: [-1, 1].flatMap(d => [['cyl', [.045, .06, 1.15, 6], '#8d6a55', [d * 1.18, .95, 0], [0, 0, -d * .42]], ['cyl', [.03, .04, .4, 5], '#8d6a55', [d * 1.32, 1.6, .08], [.5, 0, d * .25]], ['cyl', [.03, .04, .36, 5], '#8d6a55', [d * 1.52, 1.52, -.05], [-.4, 0, -d * .95]]])
};
const subs = new WeakMap(), subOf = b => b.tiers && subs.get(headOf(b).acc) || null, setSub = (b, k) => { if (k) subs.set(headOf(b).acc, k); else subs.delete(headOf(b).acc); }; // 머리(장식 꾸러미) → 가짜 코
const UPS = new Set(['flee', 'laugh', 'clap', 'conduct', 'happy', 'slide', 'stop', 'salute', 'grope', 'copy', 'fall']), mixed = new Map();
const mix = (t, k) => { const key = tierKey(t) + k; let g = mixed.get(key); if (!g) mixed.set(key, g = THREE.mergeGeometries([tierGeo(k === 'raised' ? { ...t, acc: { ...t.acc, arms: 0 } } : t), kit('life' + k, EXTRA[k])])); return g; };
{ const base = drawSnow; drawSnow = (b, dt) => { // 눈사람을 그린 뒤 팔과 가짜 코만 갈아 끼운다
  base(b, dt); const n = b.tiers.length, sub = subOf(b), up = n > 1 && (UPS.has(b.st) || b.st === 'parade' && sin(P.T * 5 + b.id) > 0); if (!sub && !up) return;
  b.tiers.forEach((t, i) => { if (up && t.acc.arms) reskin(b.mesh.children[i], mix(t, 'raised')); else if (sub && i === n - 1 && !t.acc.nose) reskin(b.mesh.children[i], mix(t, sub)); });
}; }
ITEMS.gift = [['box', [.4, .32, .4], '#e98389', [0, .17, 0], [0, 0, .04]], ['box', [.44, .09, .44], '#f6b9ae', [0, .35, 0], [.05, 0, .06]], ['box', [.09, .42, .45], '#fff3e2', [0, .19, 0]], ['ring', [.08, .03], '#fff3e2', [-.08, .46, 0], [0, .3, .5]], ['ring', [.08, .03], '#fff3e2', [.09, .45, 0], [0, -.3, -.6]]];

// --- 작은 도구 ---
const chance = p => Math.random() < p, wrap = a => atan2(sin(a), cos(a));
const far = (b, x, z) => hypot(b.pos.x - x, b.pos.z - z), gap = (a, b) => far(a, b.pos.x, b.pos.z), face = (b, x, z) => atan2(x - b.pos.x, z - b.pos.z);
const men = [], singles = [], pens = [], loose = [], dang = []; let dog = null, santa = null, sleigh = null, bird = null;
const jobs = [], later = (s, f) => jobs.push([P.T + s, f]), on = (k, f) => P.on(k, e => { if (P.host) f(e); });
const playing = () => P.act?.phase === 'play', ready = (a, k, s) => (a.cd[k] || 0) < P.T && (a.cd[k] = P.T + s, true);
const asKid = q => { const b = q && typeof q === 'object' ? q : P.body(q); return b?.kind === 'kid' ? b : null; };
const award = (k, id) => { if (k && !k.bot) P.stick(k, id); };
let hush = 0; const pop = (b, t, must, d = 2) => { if (!must && (P.T < hush || b.bubT > P.T)) return; hush = P.T + 1.1; P.pop(b, Array.isArray(t) ? pick(t) : t, d); };
const nearest = (l, b, r, ok) => { let o = null; for (const q of l) { if (q === b || q.dead) continue; const d = gap(b, q); if (d < r && (!ok || ok(q))) { r = d; o = q; } } return o; };
const nearKid = (b, r = 60) => nearest(P.players, b, r, k => !k.bot) || nearest(P.players, b, r);
const hop = (b, v = 3.6) => { if (b.ground) { b.vel.y = v; b.ground = false; b.pos.y += .03; } };
const shadeDir = () => { const s = cos(((P.tod + .035) % 1) / .57 * Math.PI) * .85, m = hypot(s, .42); return [-s / m, -.42 / m]; };
function blocked(x, z, r, y) { // 여기 서면 고정물에 막히나
  if (abs(x) > 54 || abs(z) > 54) return true;
  for (const c of P.cols) {
    if (c.off) continue; const dx = x - c.x, dz = z - c.z, R = (c.t === 'cyl' ? c.r : c.hx + c.hz) + r; if (abs(dx) > R || abs(dz) > R) continue; let lx = dx, lz = dz;
    if (c.t === 'cyl') { if (dx * dx + dz * dz > R * R) continue; } else { const s = sin(c.yaw || 0), k = cos(c.yaw || 0); lx = dx * k - dz * s; lz = dx * s + dz * k; if (abs(lx) > c.hx + r || abs(lz) > c.hz + r) continue; }
    if ((c.top ? c.top(lx, lz) : c.y + c.h) > y + .35 && c.y < y + 1.2) return true;
  } return false;
}
function clear(x, z, r0, r1, r = .8) { // 둘레에서 평평하고 빈 자리 찾기
  for (let i = 0; i < 16; i++) { const a = rnd(TAU), d = rnd(r1, r0), u = x + sin(a) * d, v = z + cos(a) * d, y = heightAt(u, v); if (abs(u) < 48 && v > -16 && v < 50 && !iceAt(u, v) && abs(heightAt(u + r, v) - y) < .5 && abs(heightAt(u, v + r) - y) < .5 && !blocked(u, v, r, y)) return [u, v]; } return null;
}
const sees = (k, b) => { const me = k === P.me, x = b.pos.x - (me ? P.cam.position.x : k.pos.x), z = b.pos.z - (me ? P.cam.position.z : k.pos.z), y = me ? P.look.yaw : k.yaw; return (x * sin(y) + z * cos(y)) / (hypot(x, z) || 1) > .6; };
const seen = b => P.players.some(k => !k.bot && gap(k, b) < 45 && sees(k, b));

// --- 마음과 몸 ---
// ai: act 하는 일, until 끝나는 때, d 그 일의 재료, go [x, z, 멈출 거리, 빠르기], fy 바라볼 쪽, eye 눈길(몸 또는 [x,z]), pose 몸짓
const mind = b => b.ai ||= { act: '', until: 0, t0: 0, next: P.T + rnd(.3), hx: b.pos.x, hz: b.pos.z, av: 0, side: chance(.5) ? 1 : -1, stuck: 0, stay: 0, steps: 0, print: 0, cd: {}, d: {}, go: null, fy: null, eye: null, pose: null };
const PACE = { flee: 4.4, chase: 3.7, run: 3.4, sneak: 4, slide: 4.5, steal: 2.4, ev: 3.2, cool: 2 };
function act(b, name, dur = 2, d = {}) {
  const a = mind(b); Object.assign(a, { act: name, until: P.T + dur, t0: P.T, d, go: null, fy: null, eye: d.eye || null, pose: null, stuck: 0 }); b.st = name; if (b.tiers) { b.spd = PACE[name] || 2.1; } return a;
}
const S = (w, k) => t => [sin(t * w) * k, 0], POSE = { // [기울기, 고갯짓]
  dance: t => [sin(t * 5) * .16, abs(sin(t * 5)) * .16], conduct: t => [sin(t * 5) * .1, sin(t * 10) * .12], parade: t => [sin(t * 5) * .12, 0], flee: S(15, .1), laugh: t => [sin(t * 16) * .05, -.25 + sin(t * 16) * .08], clap: t => [sin(t * 9) * .06, abs(sin(t * 9)) * .1],
  bow: () => [0, .6], salute: () => [.06, -.12], sad: S(2, .05), still: () => [0, -.2], cook: t => [sin(t * 3) * .12, .3 + cos(t * 3) * .1], angry: S(22, .025), grope: S(3, .14), happy: S(8, .12), cool: t => [sin(t * 1.5) * .07, .22], fall: (t, a) => [.4 * smooth(0, .25, t - a.fall) * smooth(1.9, 1.3, t - a.fall), 0],
  copy: (t, a) => t < a.d.at ? [0, 0] : a.d.e === 'cry' ? [sin(t * 9) * .03, .55] : a.d.e === 'laugh' ? [sin(t * 16) * .05, -.25] : a.d.e === 'pose' ? [.2, -.15] : [sin(t * 9) * .14, 0]
};
function steer(b, a) { // 앞이 막혔으면 비켜 갈 쪽을 고른다. 1초에 네 번쯤
  if (!a.go) return; const [x, z, n] = a.go, d = far(b, x, z); if (d < n) { a.stuck = 0; return; } const g = face(b, x, z), y = b.pos.y; let av = 0;
  for (const o of [0, .6, -.6, 1.2, -1.2, 1.9, -1.9, 2.7]) { let ok = true; av = o * a.side; for (const q of [.8, 1.7]) if (q === .8 || d > 1.4) { const u = b.pos.x + sin(g + av) * q, v = b.pos.z + cos(g + av) * q; if (abs(heightAt(u, v) - y) > q * 1.1 || blocked(u, v, b.r * .8, y)) { ok = false; break; } } if (ok) break; }
  a.av = av; if (hypot(b.vel.x, b.vel.z) < .2) { if (++a.stuck > 8) { a.stuck = 0; a.side *= -1; a.go = null; a.until = 0; } } else a.stuck = max(0, a.stuck - 1);
}
function motor(b, dt) { // 매 걸음: 가고, 돌아보고, 몸짓한다
  const a = b.ai, T = P.T; let ix = 0, iz = 0, moving = false;
  if (b.step < .3) a.print = 0; else if (!a.print) { if (++a.steps % 4) b.step = 0; else a.print = 1; } // 여럿이 쉬지 않고 다녀도 눈밭이 남아나게 발자국은 네 번에 한 번만
  if (b.dizzy > .4) { ix = sin(T * 5 + b.id) * .4; iz = cos(T * 4 + b.id) * .4; }
  else if (a.go) { const [x, z, n, s] = a.go, d = far(b, x, z); if (d > n) { const g = face(b, x, z) + a.av, k = s * min(1, .3 + d - n); ix = sin(g) * k; iz = cos(g) * k; moving = true; if (b.st !== 'belly') b.yaw = turn(b.yaw, g, dt * 7); } }
  b.in.x = ix; b.in.z = iz; if (!moving && a.fy !== null) b.yaw = turn(b.yaw, a.fy, dt * 5); if (!b.tiers) return;
  let l = 0; const e = a.eye; if (e && !e.dead) { const r = wrap((e.pos ? face(b, e.pos.x, e.pos.z) : face(b, e[0], e[1])) - b.yaw); l = clamp(r, -1.1, 1.1); if (abs(r) > 1.1 && !moving && a.fy === null) b.yaw = turn(b.yaw, b.yaw + r, dt * 2); } else if (!moving && a.act === 'idle') l = sin(T * .7 + b.id * 3) * .7;
  const p = POSE[a.pose || a.act]?.(T, a), w = 1 - Math.exp(-14 * dt); b.look = lerp(b.look || 0, l, w * .5); b.lean = lerp(b.lean || 0, (p ? p[0] : 0) * (b.tiers.length > 3 ? 1.4 : 1), w); b.nod = lerp(b.nod || 0, p ? p[1] : 0, w);
}
const rollTo = (b, x, z, v) => { const g = face(b, x, z), k = min(1, far(b, x, z)) * v, u = (sin(g) * k - b.vel.x) * .5, w = (cos(g) * k - b.vel.z) * .5, m = max(1, hypot(u, w)); b.in.x = u / m; b.in.z = w / m; };

// --- 부속품 ---
const lacks = b => ['nose', 'hat', 'arms'].filter(k => !wears(b, k));
const awakeMan = b => !!headOf(b).acc.eyes, free = b => { const a = mind(b); return awakeMan(b) && b.dizzy <= 0 && ['', 'idle', 'wander', 'gaze', 'chat', 'sneak', 'still', 'clap', 'bow', 'follow', 'line', 'cook', 'cool'].includes(a.act); };
function puton(b, k, v) { if (k === 'nose') setSub(b); wear(b, k, v || 1); P.sound('pat', b.pos.x, b.pos.z, .6); }
function takeItem(b, o) { // 떨어진 것을 주워 단다
  const k = o.what; drop(o); if (SUBS.includes(k)) setSub(b, k); else puton(b, k, k === 'hat' ? o.v : 1); act(b, 'happy', 1.4); hop(b, 2.6);
  pop(b, k === 'hat' ? ['딱 맞네요', '원래 제 거예요', '새 모자예요'] : k === 'nose' ? ['코다, 코!', '킁킁. 좋네요', '숨이 쉬어져요'] : SUBS.includes(k) ? ['뭐, 비슷하네요', '코 맞죠?'] : ['좋아요', '주인 없죠?']); P.emit('dress', { man: b, what: k, v: o.v, by: b });
}
function robbed(v, thief, k) { // 1초 뒤에야 알아챈다
  later(1, () => { if (v.dead || !isMan(v) || !awakeMan(v)) return; pop(v, k === 'nose' ? ['어? 내 코!', '냄새가 안 나요'] : k === 'hat' ? ['머리가 시려요?', '내 모자!'] : ['내 팔!', '손이 없네?'], 1); P.sound('squeak', v.pos.x, v.pos.z); if (!thief.dead) act(v, 'chase', 10, { t: thief, k, eye: thief }); });
  const g = nearest(men, v, 14, m => m !== thief && wears(m, 'hat') === 'bucket' && free(m)); if (g) later(.6, () => { if (!g.dead && !thief.dead) { act(g, 'chase', 6, { t: thief, k, guard: v, eye: thief }); pop(g, ['거기 서요!', '도둑이다!', '삑! 삑!'], 1); } });
}

// --- 눈사람이 하는 일. 1을 돌려주면 끝 ---
const near = (b, t) => gap(b, t) < b.r + t.r + .35, past = (k, s) => { const h = trailOf.get(k.id); return h?.[max(0, h.length - 1 - Math.round(s * 10))] || { x: k.pos.x, z: k.pos.z, yaw: k.yaw, hop: 0 }; }, trailOf = new Map();
let theft = 0, ballT = 0;
function throwAt(b, t, r = .12, miss = .6) {
  if (P.bodies.length > 74) return; const d = max(1, gap(b, t)), v = clamp(6 + d * .7, 8, 14), s = d / v, y0 = b.pos.y + b.h * .75, x = t.pos.x + t.vel.x * s * .6 + rnd(miss, -miss) - b.pos.x, z = t.pos.z + t.vel.z * s * .6 + rnd(miss, -miss) - b.pos.z, m = hypot(x, z) || 1;
  const o = makeBall(b.pos.x + x / m * (b.r + .25), y0, b.pos.z + z / m * (b.r + .25), r); o.vel.set(x / m * v, (t.pos.y + t.h * .7 - y0 + GR * s * s / 2) / s, z / m * v); Object.assign(o, { shot: true, by: b.id, lastBy: b.id, from: b.id, cool: .6 }); P.sound('throw', b.pos.x, b.pos.z, .6); hop(b, 2); b.tiltV -= 2; P.emit('throw', { by: b, body: o });
}
const ACT = {
  idle() {}, gaze() {}, happy() {}, laugh(b) { if (chance(.4)) hop(b, 1.8); }, clap(b) { if (chance(.3)) hop(b, 1.6); }, sad() {}, bow() {}, salute() {}, dance(b) { if (chance(.12)) hop(b, 2); },
  still() {}, wander(b, a) { return !a.go || far(b, a.go[0], a.go[1]) < a.go[2] + .1; },
  chat(b, a) { const o = a.d.o; if (o.dead || o.ai?.act !== 'chat') return 1; a.fy = face(b, o.pos.x, o.pos.z); if (gap(b, o) > b.r + o.r + 1) a.go = [o.pos.x, o.pos.z, b.r + o.r + .7, .8]; else a.go = null; if (a.d.line && P.T > a.d.at) { pop(b, a.d.line, 1, 2.2); a.d.line = null; hop(b, 1.6); } },
  seek(b, a) { const o = a.d.o; if (o.dead || o.held || o.shot) return 1; a.go = [o.pos.x, o.pos.z, b.r + .2, 1]; a.eye = o; if (far(b, o.pos.x, o.pos.z) < b.r + .45) takeItem(b, o); },
  steal(b, a) { // 안 보는 이웃 등 뒤로 다가가 슬쩍
    const v = a.d.v, k = a.d.k; if (v.dead || !isMan(v) || !wears(v, k)) return 1; const w = v.yaw + (v.look || 0), n = b.r + v.r; a.eye = v; a.go = [v.pos.x - sin(w) * n, v.pos.z - cos(w) * n, .3, 1];
    if (!near(b, v)) return; if (cos(face(v, b.pos.x, b.pos.z) - w) > .3 && P.T - a.t0 < 8) { a.go = null; a.eye = [b.pos.x + 5, b.pos.z]; b.st = 'still'; if (ready(a, 'hum', 9)) pop(b, ['날씨가 좋네요', '휘휘~', '그냥 지나가요']); return; }
    const x = takeOff(v, k); puton(b, k, x); robbed(v, b, k); const g = face(v, b.pos.x, b.pos.z); act(b, 'run', 5).go = [b.pos.x + sin(g) * 14, b.pos.z + cos(g) * 14, 1, 1]; pop(b, ['슬쩍', '후다닥', '빌릴게요']);
  },
  run() {}, unwrap(b, a) { const o = a.d.o; if (o.dead || o.held) return 1; a.go = [o.pos.x, o.pos.z, b.r + .3, 1]; a.eye = o; if (far(b, o.pos.x, o.pos.z) < b.r + .6) { openGift(o, null); act(b, 'happy', 2); pop(b, ['제 이름이 있었어요', '뜯어 버렸다', '못 참겠어요'], 1); } },
  chase(b, a) {
    const t = a.d.t, k = a.d.k; if (t.dead) return 1; a.go = [t.pos.x, t.pos.z, b.r, 1]; if (!near(b, t)) { if (chance(.05)) pop(b, ['내놔요!', '거기 서!', '헉헉']); return; }
    if (t.npc) { const o = t.hold; if (o && (o.what === k)) { letGo(t); takeItem(b, o); if (t.npc === 'penguin') pop(t, '꽥…', 1); } else if (t.npc === 'penguin' && t.n) { const v = HATK[t.n - 1]; t.n = 0; puton(b, 'hat', v); act(b, 'happy', 1.4); } t.dizzy = 1; return act(b, 'happy', 1.2); }
    const x = takeOff(t, k); if (!x) return 1; const own = a.d.guard && !a.d.guard.dead ? a.d.guard : b; if (own !== b) { puton(own, k, x); pop(b, '질서!', 1); act(own, 'happy', 1.5); } else { puton(b, k, x); pop(b, ['내 거예요!', '흥!', '찾았다'], 1); } P.sound('bonk', t.pos.x, t.pos.z, .6); t.tiltV += 3; act(t, 'sad', 2); pop(t, ['칫', '잠깐 빌린 건데', '들켰네요']); act(b, 'happy', 1.4);
  },
  sneak(b, a) { // 안 볼 때만 따라오고, 보면 굳는다
    const k = a.d.k, d = gap(b, k); a.next = P.T + .07; if (k.dead || d > 26 || k.ride) return 1;
    if (sees(k, b) || P.players.some(q => !q.bot && q !== k && gap(q, b) < 20 && sees(q, b))) {
      if (!a.d.fz) { a.d.fz = P.T; a.go = null; a.fy = null; a.eye = null; a.pose = 'still'; b.st = 'still'; b.vel.x *= .2; b.vel.z *= .2; if (d < 14 && chance(.4)) pop(b, ['…', '저는 눈사람이에요', '안 움직였어요', '바람이었어요', '휘휘~']); }
      if (d < 1.7 && P.T - a.d.fz > 1.8) { pop(b, ['들켰네요', '아이 참', '안녕하세요…'], 1); const g = face(k, b.pos.x, b.pos.z); a.cd.sneak = P.T + 14; act(b, 'flee', 1.6).go = [b.pos.x + sin(g) * 9, b.pos.z + cos(g) * 9, .5, 1]; } else if (P.T - a.d.fz > 9) return 1; return;
    }
    if (a.d.fz) { a.d.fz = 0; a.pose = null; b.st = 'sneak'; } const h = past(k, 1), n = 1.5 + a.d.i * .85, s = (a.d.i % 2 ? 1 : -1) * min(1.2, a.d.i * .5); a.go = [h.x - sin(h.yaw) * n + cos(h.yaw) * s, h.z - cos(h.yaw) * n - sin(h.yaw) * s, .35, 1]; a.fy = h.yaw; if (h.hop && d < 9) hop(b, 4);
  },
  copy(b, a) { if (P.T < a.d.at) return; if (!a.d.on) { a.d.on = 1; b.st = a.d.e === 'cry' || a.d.e === 'laugh' ? 'copyn' : 'copy'; hop(b, 3); if (chance(.35)) pop(b, a.d.e === 'cry' ? '흑흑?' : ['이렇게요?', '저도요', '따라쟁이래요']); } else if (a.d.e === 'cheer' || a.d.e === 'wiggle') hop(b, 2); },
  slide(b, a) { // 연못에서 미끄럼
    const p = hypot(b.pos.x - POND.x, b.pos.z - POND.z); if (!a.d.go) { const g = a.d.g; a.go = [POND.x + sin(g) * 17, POND.z + cos(g) * 17, .8, 1]; if (far(b, a.go[0], a.go[1]) < 1.2) { a.d.go = P.T; pop(b, ['갑니다!', '비켜요~', '미끄럼!']); P.sound('whoosh', b.pos.x, b.pos.z, .5); } return; }
    const h = a.d.g + Math.PI + .25, t = P.T - a.d.go; if (t < 1) { a.go = [b.pos.x + sin(h) * 5, b.pos.z + cos(h) * 5, .5, 1]; } else { a.go = null; if (p < POND.r) { b.slip = P.T + .4; a.fy = b.yaw + 1.2; if (t < 1.4) { b.vel.x = sin(h) * 5.5; b.vel.z = cos(h) * 5.5; } } if (hypot(b.vel.x, b.vel.z) < .5 || t > 5) return 1; }
  },
  line(b, a) { // 줄 서기: 앞사람 o 의 앞쪽으로 i번째
    const o = a.d.o, y = o.yaw, d = 1.3 + a.d.i * 1.2; if (o.dead || o.ai?.act !== a.d.w) return 1; a.go = [o.pos.x + sin(y) * d, o.pos.z + cos(y) * d, .25, .9]; a.fy = y + Math.PI; a.eye = o; if (chance(.03)) pop(b, ['언제 가요?', '새치기 금지', '줄이 기네요', '밀지 마요']);
  },
  stop() {}, spot(b, a) { const s = a.d.s; a.go = [s.x, s.z, .7, 1]; if (!a.d.at && far(b, s.x, s.z) < 1.2) { a.d.at = 1; a.until = P.T + 5; pop(b, ['제 차례예요', '이거 어떻게 타요?', '태워 주세요']); } },
  conduct(b, a) { for (const m of men) if (m !== b && gap(m, b) < 9 && free(m)) act(m, 'dance', a.until - P.T, { eye: b }); if (chance(.5)) P.sound('chime', b.pos.x, b.pos.z, .5); if (chance(.15)) hop(b, 2); },
  give(b, a) { const o = a.d.o, k = a.d.k; if (o.dead || !isMan(o) || wears(o, k)) return 1; a.go = [o.pos.x, o.pos.z, b.r + .3, 1]; a.eye = o; if (near(b, o)) { const x = takeOff(b, k); if (!x) return 1; puton(o, k, x); pop(b, ['선물이에요', '저는 괜찮아요', '메리 뭐더라'], 1); later(.8, () => { if (!o.dead) pop(o, ['고마워요!', '받아도 돼요?']); }); act(o, 'happy', 1.6); act(b, 'happy', 1.4); } },
  follow(b, a) { const o = a.d.o; if (o.dead || gap(b, o) > 26) return 1; a.eye = o; a.go = [o.pos.x, o.pos.z, b.r + 1.7, 1]; if (o.vel.y > 3 && chance(.6)) hop(b, 3.6); if (chance(.025)) pop(b, ['같이 놀아요', '어디 가요?', '기다려요', '업어 줘요']); },
  cook(b, a) { const o = a.d.o; if (o.dead || o.held && !o.held.kind) return 1; a.eye = o; a.go = [o.pos.x, o.pos.z, b.r + .6, 1]; if (gap(b, o) < b.r + 1.4 && ready(a, 'soup', 7)) pop(b, ['오늘은 당근탕', '간이 싱겁네요', '보글보글', '5분만요']); },
  cool(b, a) { // 그늘로
    if (P.heat < .35) { pop(b, '살았다'); return 1; } const o = a.d.o; if (o?.dead) return 1; if (o) { const [x, z] = shadeDir(), p = o.pos || o, n = o.r + b.r + .4; a.go = [p.x + x * n, p.z + z * n, .3, 1]; } if (chance(.04)) { pop(b, ['저 줄었어요?', '녹는 중이에요', '덥다…', '부채 있어요?']); P.burst(b.pos.x, b.pos.y + b.h, b.pos.z, 3, 1, 0xa9d9ee, .05); }
  },
  flee() {}, angry(b, a) { // 엉뚱한 쪽을 노려보고 던진다
    const t = a.d.t; if (t.dead) return 1; a.eye = t; a.fy = face(b, t.pos.x, t.pos.z); if (P.T - a.t0 > a.d.w && !a.d.done) { a.d.done = 1; throwAt(b, t); if (chance(.5)) pop(b, ['받아라!', '너죠?', '흥!', '에잇'], 1); a.until = P.T + 1; }
  },
  watch(b, a) { // 구경: 둥글게 모여 웃거나 박수 친다
    const { x, z, how, r } = a.d; a.eye = [x, z]; if (!a.go) { const g = atan2(b.pos.x - x, b.pos.z - z); a.go = [x + sin(g) * r, z + cos(g) * r, .5, 1]; } if (far(b, a.go[0], a.go[1]) < .9 || P.T - a.t0 > 4) act(b, how, rnd(2.6, 1.6), { eye: [x, z] });
  },
  grope(b, a) { if (awakeMan(b)) return 1; lostBody(b, a); }, ev() {}
};

const CHAT = [['오늘 춥네요', '좋죠'], ['코가 삐뚤어요', '원래 그래요'], ['저 녹았어요?', '조금요'], ['봄이 뭐예요?', '무서운 거요'], ['당근 드세요?', '코인데요'], ['몇 단이세요?', '비밀이에요'], ['우리 어제 봤죠?', '전 오늘 태어남'], ['발이 없어요', '저도요'], ['뒤에 누구 있어요?', '펭귄이요']];
function chat(b) { const o = nearest(men, b, 9, free); if (!o || o.ai.act === 'chat') return 0; const c = pick(CHAT); act(b, 'chat', 6, { o, eye: o, line: c[0], at: P.T + 1.6 }); act(o, 'chat', 6.5, { o: b, eye: b, line: c[1], at: P.T + 3.8 }); return 1; }
function job(b, a, kid, kd) { // 모자가 직업이다
  const h = wears(b, 'hat');
  if (h === 'bucket') { if (kid && kd < 4.5 && ready(a, 'hi', 18)) { act(b, 'salute', 2.2, { eye: kid }).fy = face(b, kid.pos.x, kid.pos.z); pop(b, ['충성!', '이상 없습니다', '순찰 중입니다'], 1); return 1; } if (chance(.55)) { const g = a.beat = (a.beat || 0) + 1.3; act(b, 'wander', 9).go = [a.hx + sin(g) * 7, a.hz + cos(g) * 7, .6, .9]; return 1; } }
  if (h === 'top' && men.length > 2 && ready(a, 'baton', 26)) { act(b, 'conduct', 8); pop(b, ['하나, 둘!', '자, 음악!', '반짝반짝~'], 1); return 1; }
  if (h === 'santa') for (const k of ['nose', 'arms', 'scarf', 'buttons']) if (wears(b, k)) { const o = nearest(men, b, 16, m => awakeMan(m) && free(m) && !wears(m, k)); if (o && ready(a, 'give', 24)) { act(b, 'give', 12, { o, k }); return 1; } }
  if (h === 'beanie' && kid && kd < 22 && chance(.6)) { act(b, 'follow', rnd(14, 7), { o: kid }); return 1; }
  if (h === 'pot') { const o = nearest(loose, b, 20, q => q.what === 'nose' || q.what === 'fishy') || nearest(P.players, b, 14, k => k.hold?.what === 'nose'); if (o && chance(.7)) { act(b, 'cook', 9, { o }); return 1; } }
  if (h === 'cone' && ready(a, 'stop', 30)) { const l = men.filter(m => m !== b && gap(m, b) < 10 && free(m)).slice(0, 5); if (l.length) { act(b, 'stop', 9, { eye: l[0] }); b.ai.fy = b.yaw; pop(b, ['잠시만요!', '정지! 삑!', '공사 중이에요'], 1); P.sound('squeak', b.pos.x, b.pos.z); l.forEach((o, i) => act(o, 'line', 9, { o: b, i, w: 'stop' })); later(9, () => { if (!b.dead) pop(b, '지나가세요', 1); }); return 1; } }
  const king = h !== 'crown' && nearest(men, b, 5.5, m => wears(m, 'hat') === 'crown'); if (king && ready(a, 'bow', 20)) { act(b, 'bow', 2, { eye: king }).fy = face(b, king.pos.x, king.pos.z); pop(b, ['전하…', '굽신', '왕이시다']); return 1; }
}
function decide(b, a) {
  const T = P.T, kid = nearKid(b, 40), kd = kid ? gap(b, kid) : 99, rest = d => act(b, 'idle', rnd(d, 1.2), { eye: kd < 9 ? kid : nearest(P.bodies, b, 7, q => q.kind !== 'item') });
  if (T < a.stay || playing() || kd < 4 && kid.hold) return rest(2);
  if (P.heat > .42 && ready(a, 'cool', 25) && chance(.65)) { let o = nearest(men, b, 14, m => m.mass > b.mass * 1.25); if (!o) { let r = 14; for (const c of P.cols) if (c.t === 'cyl' && c.h > 1.6 && c.r < 1.5 && far(b, c.x, c.z) < r) { r = far(b, c.x, c.z); o = c; } } act(b, 'cool', rnd(22, 12), { o }); return pop(b, ['그늘…', '앗 뜨거', '땀이 나요']); }
  const sneak = () => { const i = men.filter(m => m.ai.act === 'sneak' && m.ai.d.k === kid).length; if (i < 5) act(b, 'sneak', rnd(28, 14), { k: kid, i }); return i < 5; };
  if (kd < 18 && !kid.bot && !kid.ride && !sees(kid, b) && chance(.8) && ready(a, 'sneak', 8) && sneak()) return; // 안 볼 때가 기회다
  if (job(b, a, kid, kd)) return;
  const box = nearest(loose, b, 16, q => q.what === 'gift' && T - q.born > 35); if (box && chance(.35)) return act(b, 'unwrap', 12, { o: box });
  const miss = lacks(b), want = [...miss, ...['scarf', 'buttons'].filter(k => !wears(b, k))]; if (want.length) {
    let o = nearest(loose, b, 15, q => want.includes(q.what) && T - q.born > 2 && !P.players.some(k => gap(k, q) < 1.6)); const bare = miss.includes('nose') && !subOf(b); if (!o && bare) o = nearest(loose, b, 12, q => q.what === 'fishy');
    if (o && chance(.75)) return act(b, 'seek', 12, { o });
    if (miss.length && T > theft && chance(.4)) { const k = pick(miss), v = nearest(men, b, 13, m => wears(m, k) && free(m)); if (v) { theft = T + 14; return act(b, 'steal', 13, { v, k }); } }
    if (bare && chance(.15)) { setSub(b, pick(['snownose', 'icicle'])); P.sound('pat', b.pos.x, b.pos.z); act(b, 'happy', 1.3); return pop(b, ['임시 코예요', '코 비슷한 거예요', '차가운 코네요']); } if (miss.length && chance(.12)) pop(b, miss[0] === 'nose' ? ['코 본 사람?', '냄새가 안 나요'] : miss[0] === 'hat' ? ['머리가 허전해요', '모자 있어요?'] : ['박수를 못 쳐요', '팔이 어디 갔지']);
  }
  if (kid && kd > 19 && chance(.45) && men.filter(m => gap(m, kid) < 17).length < 6) { const p = clear(kid.pos.x, kid.pos.z, 5, 11, b.r); if (p) { a.hx = p[0]; a.hz = p[1]; return act(b, 'wander', 22).go = [...p, .6, 1]; } } // 사람 구경하러 온다
  const r = Math.random(); if (kd < 18 && !kid.ride && ready(a, 'sneak', 12) && r < .5 && sneak()) return;
  if (r < .2 && chat(b)) return; if (r > .92 && far(b, POND.x, POND.z) < 34) return act(b, 'slide', 26, { g: atan2(b.pos.x - POND.x, b.pos.z - POND.z) });
  if (r > .85) { const s = P.spots.filter(s => /saw|cannon|slide|sled|cocoa/i.test(s.id) && far(b, s.x, s.z) < 24 && s.z > -18 && !(s.y > heightAt(s.x, s.z) + 1)); if (s.length) return act(b, 'spot', 16, { s: pick(s) }); }
  if (r > .5) { if (far(b, a.hx, a.hz) > 26) { a.hx = b.pos.x; a.hz = b.pos.z; } const p = clear(a.hx, a.hz, 1, 8, b.r); if (p) return act(b, 'wander', 9).go = [...p, .5, .85]; } rest(4);
}
function threat(b) { // 굴러오는 큰 눈덩이나 썰매가 나를 향하나
  for (const d of dang) { if (d === b || d.dead) continue; const v = hypot(d.vel.x, d.vel.z), ux = d.vel.x / v, uz = d.vel.z / v, x = b.pos.x - d.pos.x, z = b.pos.z - d.pos.z, al = x * ux + z * uz, side = x * uz - z * ux; if (al > 0 && al < v * 1.5 + 2 && abs(side) < d.r + b.r + .8) return [uz * (side < 0 ? -1 : 1), -ux * (side < 0 ? -1 : 1), d]; } return null;
}
const inView = b => { const c = P.cam.position, k = P.me.pos, x = k.x - c.x, z = k.z - c.z, l = x * x + z * z || 1, t = ((b.pos.x - c.x) * x + (b.pos.z - c.z) * z) / l; return t > -.05 && t < .85 && far(b, c.x + x * t, c.z + z * t) < b.r + .35; };
function think(b) {
  const a = b.ai, T = P.T; a.next = T + .25; if (a.rise) return; if (b.dizzy > .4) { a.go = null; return; }
  if (!awakeMan(b)) { if (a.act !== 'grope') { act(b, 'grope', 999); a.lost ||= T; } ACT.grope(b, a); return steer(b, a); }
  const t = a.act !== 'flee' && threat(b); if (t) { act(b, 'flee', 1.3, { eye: t[2] }).go = [b.pos.x + t[0] * 6, b.pos.z + t[1] * 6, .3, 1]; pop(b, ['으악!', '비켜요!', '저 아니에요!', '엄마야!'], chance(.5)); return; }
  if (D.run?.cast.includes(b) && !['flee', 'angry'].includes(a.act)) { if (a.act !== 'ev') act(b, 'ev', 999); a.until = T + 2; EV[D.cur].order?.(b, a, D.run.cast.indexOf(b), D.run); return steer(b, a); }
  if (!a.go && P.me && inView(b)) { const y = P.look.yaw, s = (b.pos.x - P.me.pos.x) * cos(y) - (b.pos.z - P.me.pos.z) * sin(y) < 0 ? -1 : 1; return act(b, 'wander', 3).go = [b.pos.x + cos(y) * s * 2.4, b.pos.z - sin(y) * s * 2.4, .3, 1]; } // 화면을 가리면 비켜 준다
  if (T >= a.until || !ACT[a.act] || ACT[a.act](b, a) === 1) decide(b, a); steer(b, a);
}

// --- 떨어진 머리와 남은 몸 ---
const home = new WeakMap(); // 머리(장식 꾸러미) → 원래 몸 번호
function lostBody(b, a) { // 더듬더듬
  a.lost ||= P.T; const h = singles.find(q => q.ai?.home === b.id), T = P.T;
  if (h && gap(b, h) < 5) { if (b.tiers.length > 1) a.go = null; else b.in.x = b.in.z = 0; if (chance(.05)) pop(b, '…?'); } else if (T > (a.gropeT || 0)) { a.gropeT = T + rnd(2.4, 1); const g = rnd(TAU); a.gx = b.pos.x + sin(g) * 3; a.gz = b.pos.z + cos(g) * 3; a.go = [a.gx, a.gz, .3, .5]; if (chance(.4)) pop(b, ['(더듬더듬)', '(어디지)', '(누구세요)']); }
  if (T - a.lost > 50 && !h) { Object.assign(headOf(b).acc, { eyes: 1, mouth: 1 }); a.lost = 0; a.act = ''; b.grow = 0; pop(b, '그냥 이러고 살래요', 1); P.burst(b.pos.x, b.pos.y + b.h, b.pos.z, 10, 2); }
}
function regroup(b, o) { // o 를 b 위에 얹는다. 크기가 안 맞으면 맞춘다
  const r = headOf(b).r; o.tiers[0].r = clamp(o.tiers[0].r, r * .4, r * .92); size(o); o.lastBy = 0; const blind = !o.tiers[0].acc.eyes, ok = stack(b, o); if (ok && blind) { const h = headOf(b).acc; delete h.eyes; delete h.mouth; b.ai.lost = P.T; b.bubT = 0; } return ok; // 가운데 단에는 얼굴이 생기지 않는다
}
function thinkOne(b) { // 혼자 굴러다니는 한 단
  const a = b.ai, T = P.T, eyes = headOf(b).acc.eyes; a.next = T + .12; b.in.x = b.in.z = 0; if (b.held || b.cool > .2) return; if (!b.ground) return;
  if (!eyes && a.lost && a.home === undefined) { lostBody(b, a); if (a.go && T < a.gropeT) rollTo(b, a.gx, a.gz, .9); return; }
  const own = a.home !== undefined && P.body(a.home); let to = own?.tiers && !headOf(own).acc.eyes && !own.held ? own : null; a.t1 ||= T; const age = T - a.t1;
  if (to && a.ord > to.tiers.length && age < 14) { const mid = singles.find(q => q !== b && q.ai?.home === a.home && q.ai.ord < a.ord); if (mid) { rollTo(b, to.pos.x + 1.2, to.pos.z + 1.2, 1.6); return; } } // 가운데 단이 먼저
  if (!eyes && own?.tiers && isMan(own) && !own.held && !own.still && a.ord < own.tiers.length + 1 && age < 25) { // 머리가 먼저 올라탔으면 사이로 비집고 들어간다
    rollTo(b, own.pos.x, own.pos.z, 2.4); if (age > 2 && gap(b, own) < b.r + own.r + .22) { const i = min(a.ord, own.tiers.length - 1), t = b.tiers[0]; t.r = clamp(t.r, own.tiers[i].r, own.tiers[i - 1].r * .96); own.tiers.splice(i, 0, t); b.tiers = [{ r: .1, acc: {}, dmg: 0 }]; drop(b); size(own); own.tiltV += 2; P.sound('boing', own.pos.x, own.pos.z); pop(own, ['허리를 찾았다', '키가 돌아왔어요', '영차'], 1); } return;
  }
  if (!eyes && !to) { a.home = undefined; a.lost = 0; b.ai = null; return; } // 돌아갈 몸이 없는 단은 그냥 눈덩이
  if (!to && age > 5 && !playing()) to = nearest([...men, ...singles], b, 22, q => !headOf(q).acc.eyes && !q.held) || nearest(P.bodies, b, 14, q => q.kind === 'snow' && !q.still && !q.held && !q.shot && !q.giant && q.tiers.length === 1 && !headOf(q).acc.eyes && q.r > b.r * 1.05 && q.r < 1 && hypot(q.vel.x, q.vel.z) < .4 && !P.players.some(k => gap(k, q) < 4));
  if (to) { rollTo(b, to.pos.x, to.pos.z, 2.6); if (gap(b, to) < b.r + to.r + .22 && age > 2) { P.sound('boing', b.pos.x, b.pos.z, .7); regroup(to, b); return; } }
  else if (eyes) { const k = nearKid(b, 12); if (k && gap(b, k) > 1.8) rollTo(b, k.pos.x, k.pos.z, 1.4); if (age > 40) { b.tiers.unshift({ r: clamp(b.r * 1.45, .25, .6), acc: {}, dmg: 0 }); size(b); a.home = undefined; a.t1 = 0; b.spd = 2.1; b.spin.identity(); P.burst(b.pos.x, b.pos.y + .3, b.pos.z, 18, 2.5); P.sound('poof', b.pos.x, b.pos.z); act(b, 'happy', 2); pop(b, '몸이 자랐어요!', 1); return; } }
  if (eyes && ready(a, 'cry', rnd(7, 4))) { pop(b, to && own === to ? ['몸아, 여기야!', '거기 서 봐요', '왼쪽! 아니 오른쪽!', '내 몸이 도망가요'] : ['데굴데굴 어지러워', '몸 구해요', '들어 주실래요?', '목이 허전해요']); hop(b, 2.4); }
}
const upQ = new THREE.Quaternion(); function calmFace(b, dt) { // 천천히 구를 땐 얼굴을 바로 세운다
  if (!b.held && b.ground && headOf(b).acc.eyes && hypot(b.vel.x, b.vel.z) < 1) { const k = nearKid(b, 12); b.spin.slerp(upQ.setFromAxisAngle(UP, k ? face(b, k.pos.x, k.pos.z) : b.yaw), 1 - Math.exp(-5 * dt)); }
}

// --- 무슨 일이 있었나: 다 같이 반응한다 ---
function react(how, x, z, r, o = {}) { // how: gaze laugh clap flee dance happy. o: {eye, but, n, ring, say}
  let n = 0; for (const m of men) { if (m === o.but || far(m, x, z) > r || !free(m) || n >= (o.n || 7) || D.run?.cast.includes(m)) continue; const i = n++; later(rnd(.7, .12), () => { if (m.dead || !isMan(m) || !free(m)) return; if (o.ring && !playing()) act(m, 'watch', 9, { x, z, how, r: o.ring }); else { act(m, how, rnd(2.2, 1.3), { eye: o.eye || [x, z] }); if (how === 'flee') { const g = face(m, x, z) + Math.PI; m.ai.go = [m.pos.x + sin(g) * 6, m.pos.z + cos(g) * 6, .4, 1]; } } if (o.say && i < 2) pop(m, o.say); }); } return n;
}
let lastReact = {}; const once = (k, s) => (lastReact[k] || 0) < P.T && (lastReact[k] = P.T + s, true);
on('throw', e => { const k = asKid(e.by); if (!k) return; if (once('throw', .8)) react('gaze', k.pos.x, k.pos.z, 11, { eye: e.body, n: 5 }); if (dog && gap(dog, k) < 24 && !dog.hold && e.body.r < .3 && dog.ai?.act !== 'fetch') { act(dog, 'fetch', 7, { o: e.body, k }); P.sound('bark', dog.pos.x, dog.pos.z); } if (e.body.what === 'gift') e.body.thrown = 1; });
on('hit', e => {
  const t = e.to; if (t.dead) return; const by = asKid(e.by);
  if (t.npc) { P.sound(t.npc === 'dog' ? 'bark' : t.npc === 'santa' ? 'hoho' : 'quack', t.pos.x, t.pos.z); if (t.npc === 'penguin') { t.dizzy = 1.4; loot(t, by); pop(t, ['꽥!', '꾸엑', '…꽥?'], 1); } if (t.npc === 'dog') { mind(t); act(t, 'shake', 1.1); } if (t.npc === 'santa') hitSanta(t, by); return; }
  if (t.kind === 'kid') { if (once('kid', 2)) react('laugh', t.pos.x, t.pos.z, 11, { eye: t, n: 5, say: ['푸하하', '명중!', '아프겠다…'] }); return; }
  if (!isMan(t) || t.still || t.noai || !awakeMan(t)) return; const a = mind(t); if (once('smack', 2)) react(chance(.6) ? 'laugh' : 'gaze', t.pos.x, t.pos.z, 9, { but: t, eye: t, n: 4, say: ['싸움이다', '어머', '킥킥'] });
  if (a.act === 'angry' || P.bodies.length > 72) return; const war = D.cur === 'blame', men2 = !by && !war; if (!chance(war ? .95 : men2 ? .5 : .85)) { act(t, 'sad', 1.8); return pop(t, ['차가워요', '왜요?', '아야']); }
  const l = P.bodies.filter(q => q !== t && !q.held && (q.kind === 'kid' || q.npc && !q.ghost || isMan(q) && !q.still) && gap(q, t) < 15).sort((p, q) => gap(p, t) - gap(q, t)), wrong = l.find(q => q.id !== e.by), c = chance(.62) && wrong ? wrong : P.body(e.by) || l[0]; if (c && c !== t) act(t, 'angry', 5, { t: c, w: rnd(1.1, .6) });
});
on('break', e => {
  const b = e.man, x = b.pos.x, z = b.pos.z;
  if (!b.dead && !e.gone && b.tiers && !b.noai && !b.still && !b.giant) { const a = mind(b); a.lost = P.T; a.gropeT = 0; b.grow = headOf(b).r; a.act = ''; e.parts.forEach((p, i) => { const q = mind(p); q.home = b.id; q.ord = e.i + i; p.grow = p.r; home.set(p.tiers[0].acc, b.id); q.cd.cry = P.T + 1.2; }); }
  if (once('break', 1.5)) react(chance(.5) ? 'gaze' : 'flee', x, z, 10, { but: b, n: 5, say: ['헉!', '머리가!', '못 본 걸로…'] });
});
on('stack', e => {
  const b = e.man; if (b.still || b.noai) return; const a = mind(b), k = asKid(e.by), h = home.get(headOf(b).acc), was = a.lost; a.lost = 0; b.grow = 0; a.hx = b.pos.x; a.hz = b.pos.z; act(b, 'happy', 2); if (k) a.stay = P.T + 9;
  if (h !== undefined && h !== b.id && was !== undefined && (was || k)) { pop(b, ['몸이 바뀌었어요!', '새 몸이다! 최고', '어? 더 좋은데요?'], 1); P.sound('win', b.pos.x, b.pos.z, .5); if (k) award(k, 'wronghead'); } else if (h === b.id) pop(b, ['휴, 다시 붙었다', '앞이 보여요', '목이 좀 삐뚤…'], 1); else pop(b, ['안녕하세요', '태어났어요', '여긴 어디죠?'], 1);
  home.set(headOf(b).acc, b.id); if (once('stack', 2)) react('clap', b.pos.x, b.pos.z, 12, { but: b, eye: b, say: ['와아', '새 친구다', '짝짝짝'] });
});
on('dress', e => { if (!e.man.tiers) return; const k = asKid(e.by); if (e.what === 'nose') setSub(e.man); if (!k) return; if (isMan(e.man) && !e.man.still && !e.man.noai) { act(e.man, 'happy', 2, { eye: k }); mind(e.man).stay = P.T + 7; hop(e.man, 2.6); } if (once('dress', 2)) react('clap', e.man.pos.x, e.man.pos.z, 10, { but: e.man, eye: e.man, n: 4, say: ['부럽다', '저도 주세요', '멋쟁이네'] }); });
on('scoop', e => { if (once('scoop', 5)) react('gaze', e.by.pos.x, e.by.pos.z, 7, { eye: e.by, n: 4, say: ['설마 저한테?', '눈 뭉친다…', '침착하자'] }); });
on('jump', e => { if (!e.kid.bot && once('jump', 1.2)) for (const m of men) if (free(m) && gap(m, e.kid) < 7 && chance(.6)) later(1, () => { if (!m.dead) hop(m, 4); }); });
on('form', e => { const k = e.kid; if (e.form === 'head' || e.form === 'flop' || e.form === 'ice') { if (once('fall', 4)) react('laugh', k.pos.x, k.pos.z, 15, { eye: k, ring: 2.6, say: e.form === 'head' ? ['저건 뭐예요?', '심은 거예요?', '뽑을까요?'] : ['푸하하', '괜찮아요?'] }); } });
on('crash', e => { if (once('crash', 4)) react('laugh', e.kid.pos.x, e.kid.pos.z, 18, { eye: e.kid, ring: 2.8, say: ['꽈당!', '10점!'] }); });
on('ride', e => { if (e.ride && once('ride', 3)) react('gaze', e.kid.pos.x, e.kid.pos.z, 9, { eye: e.kid, say: ['면허 있어요?', '비켜 있자'] }); });
on('grab', e => { const b = e.body, k = asKid(e.by); if (b.tiers) b.grow = 0; if (b.what === 'gift') later(1.1, () => openGift(b, k)); if (b.loot) { if (b.what === 'hat') award(k, 'hatthief'); b.loot = 0; } });
on('introhat', e => P.penguinSteal(e.kid)); // 첫 1분 안내에서 부른다
on('hat', () => { for (const o of P.bodies.filter(o => o.kind === 'item' && o.v === 'none')) drop(o); });
on('notice', e => { const h = { crash: 'laugh', fall: 'laugh', food: 'gaze', music: 'dance', party: 'clap', gift: 'clap', throw: 'gaze', scare: 'flee' }[e.type] || 'gaze'; if (!once('n' + e.type, 2.5)) return; react(h, e.x, e.z, e.r || 14, h === 'flee' || h === 'gaze' && e.type !== 'food' ? {} : { ring: 3.2 }); if (e.type === 'food') for (const p of pens) if (far(p, e.x, e.z) < 25 && !p.hold) act(p, 'visit', 7).go = [e.x + rnd(1, -1), e.z + rnd(1, -1), .7, 1]; if (dog && e.type !== 'scare' && far(dog, e.x, e.z) < 20 && !dog.hold) { P.sound('bark', dog.pos.x, dog.pos.z, .6); act(dog, 'visit', 5).go = [e.x, e.z, 1.6, 1]; } });
const emoOn = new Map(); function kids(dt) { // 아이들의 1초 전 모습과 몸짓
  for (const k of P.players) {
    let h = trailOf.get(k.id); if (!h) trailOf.set(k.id, h = []); h.push({ x: k.pos.x, z: k.pos.z, yaw: k.yaw, hop: k.vel.y > 3 }); if (h.length > 16) h.shift();
    const e = k.emo && k.emoT > P.T ? k.emo : null; if (e && e !== emoOn.get(k.id) && !k.bot) { const l = men.filter(m => free(m) && gap(m, k) < 15 && !D.run?.cast.includes(m)).sort((p, q) => gap(p, k) - gap(q, k)).slice(0, 7); for (const m of l) { act(m, 'copy', 3.6, { e, at: P.T + rnd(1.2, .8), eye: k }).fy = face(m, k.pos.x, k.pos.z); m.st = 'copyn'; } if (l.length > 2) later(1.8, () => { if (l.filter(m => m.ai?.act === 'copy').length > 2) award(k, 'copycat'); }); } emoOn.set(k.id, e);
    if (k.hat !== 'none') k.bare = 0; else if (!k.bare) k.bare = P.T + 50; // 놀이터를 이어받아도 맨머리로 남지 않게
    else if (P.T > k.bare) { k.bare = 0; k.hat = 'beanie'; P.to(k, 'wearHat', 'beanie'); P.tell(k, '주머니에 모자가 하나 더 있었어요'); }
  }
  if (trailOf.size > 40) trailOf.clear();
}

// --- 동물 ---
const limb = (key, parts, x, y, z) => { const m = toy('life' + key, parts); m.position.set(x, y, z); return m; };
const DK = '#5a6592', WH = '#fff6ea', OR = '#f0a04e', EY = '#45416a';
P.NPC.penguin = { r: .27, h: .82, mass: 9, spd: 2.9,
  build(b) {
    const g = b.rig = new THREE.Group(); b.mesh.add(g); g.add(toy('lifepen', [['ball', [.28, 16], DK, [0, .36, 0], [0, 0, 0], [1, 1.12, .95]], ['ball', [.24, 14], WH, [0, .34, .075], [0, 0, 0], [.92, 1.08, .92]], ['ball', [.2, 14], DK, [0, .7, .02]], ['ball', [.15, 12], WH, [-.01, .68, .075], [0, 0, 0], [1.05, .85, .95]], ['cone', [.055, .16, 7], OR, [.01, .66, .26], [1.65, 0, .08]], ['ball', [.024, 8], EY, [-.075, .74, .19]], ['ball', [.029, 8], EY, [.08, .75, .185]], ['ball', [.1, 8], OR, [-.12, .05, .08], [0, .3, 0], [1, .45, 1.5]], ['ball', [.1, 8], OR, [.13, .05, .07], [0, -.4, 0], [1, .45, 1.5]], ['cone', [.09, .16, 5], DK, [0, .16, -.27], [-2.1, 0, 0]]], { line: true }));
    const w = [['ball', [.13, 8], DK, [0, -.15, 0], [0, 0, 0], [.35, 1.35, .8]]]; b.wL = limb('wing', w, -.26, .54, 0); b.wR = limb('wing', w, .26, .54, 0); g.add(b.wL, b.wR);
  },
  draw(b, dt) {
    const g = b.rig, sp = hypot(b.vel.x, b.vel.z), p = b.wp = (b.wp || b.id) + sp * dt * 5.5, belly = b.st === 'belly', w = min(1, sp / 1.5), t = P.T; g.rotation.set(damp(g.rotation.x, belly ? 1.4 : b.st === 'stuck' ? 2.6 : sp > 2.4 ? .28 : 0, 9, dt), 0, belly ? sin(t * 5 + b.id) * .1 : sin(p) * .2 * w + sin(t * 1.4 + b.id * 2) * .03 + (b.dizzy > 0 ? sin(t * 10) * .25 : 0)); g.position.y = belly ? .22 : abs(sin(p)) * .04 * w; g.position.z = belly ? -.35 : 0;
    const f = belly ? 1.1 + sin(t * 9) * .2 : b.hold || b.n || !b.ground || b.dizzy > 0 ? 1.5 + sin(t * 22) * .5 : .25 + sin(p * 2) * .15 * w; b.wL.rotation.z = -f; b.wR.rotation.z = f;
    if (b.hatN !== b.n) { b.hatN = b.n; if (b.hatM) g.remove(b.hatM); b.hatM = null; const h = HATS[HATK[b.n - 1]]; if (h) { b.hatM = new THREE.Mesh(kit('khat' + HATK[b.n - 1], h), matToy); b.hatM.scale.setScalar(.25); b.hatM.position.set(0, .7, 0); b.hatM.rotation.z = .15; g.add(b.hatM); } }
  } };
function loot(b, kid) { // 훔친 것을 놓친다
  if (b.hold) { const o = letGo(b); o.vel.set(rnd(2, -2), 3.5, rnd(2, -2)); o.cool = 1; o.born = P.T; o.loot = 1; }
  if (b.n) { const v = HATK[b.n - 1]; b.n = 0; if (kid && kid.hat === 'none') { P.to(kid, 'wearHat', v); kid.hat = v; kid.bare = 0; award(kid, 'hatthief'); P.sound('win', kid.pos.x, kid.pos.z, .5); } else spill('hat', v, b.pos.x, b.pos.y + .8, b.pos.z).loot = 1; } if (b.ai) b.ai.act = '';
}
function penSteal(p, v, k) { if (p && v) { loot(p); act(p, 'steal', 16, { v, k }); } }
let penT = 0, penGoal = null;
function thinkPen(b, i, lead) {
  const a = mind(b), T = P.T, has = b.hold || b.n && b.n - 1 !== 0 && a.lootT; a.next = T + .2; if (b.st === 'stuck') return; if (b.dizzy > .3) { a.go = null; return; } const ice = iceAt(b.pos.x, b.pos.z), sp = hypot(b.vel.x, b.vel.z);
  if (b.st === 'belly') { if (T < a.belly && ice) { b.yaw += .05; return; } b.st = ''; } b.spd = has || a.act === 'steal' ? 4.3 : 2.9;
  if (a.act === 'steal') {
    const v = a.d.v, k = a.d.k, kid = v.kind === 'kid', d = gap(b, v); if (v.dead || T > a.until || (kid ? v.hat === 'none' || v.ride || v.form : !wears(v, k))) a.act = ''; else {
      a.go = [v.pos.x, v.pos.z, .1, 1]; b.st = d < 7 ? 'steal' : ''; if (d < b.r + v.r + .55 && b.ground) hop(b, 5.2); if (d < b.r + v.r + .3) {
        a.lootT = T; P.sound('quack', b.pos.x, b.pos.z); pop(b, ['꽥!', '꽥꽥(내 거)', '꾸왁'], 1); if (kid) { b.n = HATK.indexOf(v.hat) + 1 || 4; P.to(v, 'wearHat', 'none'); v.hat = 'none'; v.bare = T + 50; P.tell(v, '펭귄이 모자를 물고 튀어요!'); react('laugh', v.pos.x, v.pos.z, 13, { eye: b, say: ['도둑이다!', '머리 귀엽네요'] }); }
        else { const x = takeOff(v, k); if (k === 'hat') b.n = HATK.indexOf(x) + 1; else hands(b, makeItem(k, b.pos.x, b.pos.y + .5, b.pos.z)); robbed(v, b, k); } act(b, 'loot', 40);
      } return steer(b, a);
    }
  }
  if (a.act === 'loot') {
    if (!b.hold && !b.n) { a.act = ''; return; } a.lootT ||= T; const k = nearest(P.players, b, 1.15); if (k && T - a.lootT > .8) { b.dizzy = 1.2; P.sound('quack', b.pos.x, b.pos.z); pop(b, ['꽥…(들킴)', '꾸엑'], 1); return loot(b, k); }
    const c = nearest(P.players, b, 6) || nearest(men, b, 4, m => m.ai?.act === 'chase'); if (c && T > (a.dodge || 0)) { a.dodge = T + .8; const g = face(c, b.pos.x, b.pos.z) + rnd(.7, -.7); a.go = ice ? [POND.x + sin(g) * 11, POND.z + cos(g) * 11, .5, 1] : [POND.x + rnd(6, -6), POND.z + rnd(6, -6), 1, 1]; } else if (!a.go || far(b, a.go[0], a.go[1]) < 1.2) a.go = [POND.x + rnd(9, -9), POND.z + rnd(9, -9), 1, 1];
    b.st = 'run'; if (T - a.lootT > (b.n ? 38 : 16) && ice) { pop(b, ['꽥(질렸음)', '꾸르르'], 1); return loot(b); }
  } else if (a.act === 'visit' && T < a.until) { /* 구경하러 가는 중 */ }
  else {
    b.st = ''; const f = nearest(loose, b, 11, o => o.what === 'fishy'); if (f) { a.go = [f.pos.x, f.pos.z, .2, 1]; b.spd = 4; if (gap(b, f) < .6) { P.burst(f.pos.x, f.pos.y + .2, f.pos.z, 5, 1.5, 0x7fb4c9, .05); drop(f); P.sound('quack', b.pos.x, b.pos.z); pop(b, ['냠', '꺼억'], 1); } return steer(b, a); }
    if (b === lead) { const m = nearest(men, b, 20, q => wears(q, 'hat') === 'fish'); if (m) a.go = [m.pos.x, m.pos.z, 1.2, .8]; else if (!penGoal || T > penGoal[2] || far(b, penGoal[0], penGoal[1]) < 1.3) { const k = nearKid(b, 26), r = Math.random(), g = rnd(TAU); const p = r < .3 && k ? [k.pos.x + sin(g) * 4, k.pos.z + cos(g) * 4] : r < .75 ? [POND.x + sin(g) * 11, POND.z + cos(g) * 11] : clear(POND.x, POND.z, 17, 27) || [POND.x, POND.z]; penGoal = [...p, T + 14]; if (chance(.4)) { P.sound('quack', b.pos.x, b.pos.z, .6); pop(b, b.n === 1 ? ['꽥! (앞으로)', '꽥! (차렷)'] : ['꽥', '꽥꽥']); } } if (!m) a.go = [penGoal[0], penGoal[1], 1, .72]; }
    else { const l = pens.filter(p => p !== lead && p.ai?.act !== 'loot' && p.ai?.act !== 'steal'), q = l.indexOf(b), o = q > 0 ? l[q - 1] : lead; const d = gap(b, o); a.go = [o.pos.x, o.pos.z, .72, d > 2.2 ? 1 : .8]; if (d < .8) a.fy = o.yaw; }
  }
  if (ice && sp > 1.5 && a.go && far(b, a.go[0], a.go[1]) > 3 && chance(.14)) { b.st = 'belly'; a.belly = T + rnd(2, 1.1); b.slip = a.belly; const k = 4.6 / sp; b.vel.x *= k; b.vel.z *= k; P.sound('slide', b.pos.x, b.pos.z, .5); } steer(b, a);
}
P.NPC.dog = { r: .34, h: .72, mass: 13, spd: 5.4,
  build(b) {
    const g = b.rig = new THREE.Group(), c = '#e9c79f', d = '#b98a66'; b.mesh.add(g); g.add(toy('lifedog', [['ball', [.33, 16], c, [0, .37, -.05], [0, 0, 0], [1, .95, 1.1]], ['ball', [.24, 12], WH, [0, .3, .06], [0, 0, 0], [.95, .8, 1]], ...[[-.17, .16], [.17, .14], [-.16, -.24], [.17, -.24]].map(([x, z]) => ['cyl', [.075, .085, .18, 8], c, [x, .1, z]]), ['ball', [.17, 10], d, [.14, .52, -.15], [0, 0, 0], [1, .6, 1.2]], ['ring', [.2, .035], '#d8696b', [0, .53, .17], [1.05, 0, 0]]], { line: true }));
    b.hd = toy('lifedoghead', [['ball', [.25, 16], c, [0, .06, .05]], ['ball', [.13, 12], WH, [0, -.02, .25], [0, 0, 0], [1.1, .8, .9]], ['ball', [.045, 8], EY, [.005, .035, .36], [0, 0, 0], [1.3, .9, 1]], ['ball', [.03, 8], EY, [-.09, .11, .27]], ['ball', [.035, 8], EY, [.1, .12, .262]], ['ball', [.12, 10], d, [-.23, .06, 0], [0, 0, .25], [.45, 1.15, .8]], ['ball', [.12, 10], d, [.22, .17, 0], [0, 0, 1], [.45, 1.1, .8]], ['ball', [.05, 8], '#ef9f9a', [.03, -.11, .3], [.3, 0, 0], [.9, .35, 1.3]]]); b.hd.position.set(0, .66, .22); g.add(b.hd); b.tail = limb('tail', [['cap', [.05, .14], d, [0, .1, 0]]], 0, .5, -.36); g.add(b.tail);
  },
  draw(b, dt) { const g = b.rig, sp = hypot(b.vel.x, b.vel.z), p = b.wp = (b.wp || 0) + sp * dt * 3.2, w = min(1, sp / 3), t = P.T, sh = b.st === 'shake' ? sin(t * 45) * .35 : 0; g.position.y = abs(sin(p)) * .11 * w; g.rotation.set(b.st === 'sit' ? -.35 : sin(p) * .12 * w, 0, sh); b.hd.rotation.set(b.st === 'sniff' ? .55 + sin(t * 12) * .1 : 0, sh, b.st === 'huh' ? .45 : sin(t * 1.3) * .08); b.tail.rotation.set(-.6, 0, sin(t * (b.hold || sp > 1 ? 20 : 9)) * .7); } };
function thinkDog(b) {
  const a = mind(b), T = P.T, k = nearKid(b, 40); a.next = T + .12; b.spd = a.act === 'fetch' || a.act === 'loot' ? 5.6 : 3.6; if (b.dizzy > .3) { a.go = null; return; }
  if (a.act === 'fetch') { const o = a.d.o; if (o.dead) { act(b, 'sniff', 1.8).go = [a.d.x ?? b.pos.x, a.d.z ?? b.pos.z, .6, 1]; later(1.9, () => { if (!b.dead && b.st === 'sniff') { act(b, 'huh', 1.6); pop(b, ['멍?', '분명 여기였멍', '녹았멍?'], 1); } }); return; } a.d.x = o.pos.x; a.d.z = o.pos.z; if (o.held || T > a.until) { a.act = ''; return; } a.go = [o.pos.x + o.vel.x * .3, o.pos.z + o.vel.z * .3, .2, 1]; if (gap(b, o) < 1 && o.pos.y - b.pos.y < 1.2) { if (o.kind === 'snow') { if (o.pos.y > b.pos.y + .8) return hop(b, 4); P.burst(o.pos.x, o.pos.y, o.pos.z, 8, 1.6); drop(o); P.sound('splat', b.pos.x, b.pos.z, .5); act(b, 'huh', 2); pop(b, ['입에 있었는데?', '사라졌멍', '시원하멍'], 1); } else if (!o.shot && o.what !== 'gift') { hands(b, o); act(b, 'loot', 14, { k: a.d.k }); } } return steer(b, a); }
  if (a.act === 'loot') { const o = b.hold; if (!o) { a.act = ''; return; } const q = a.d.k; if (q && !q.dead) { a.go = [q.pos.x, q.pos.z, 1.2, 1]; if (gap(b, q) < 1.7) { letGo(b); o.vel.set(0, 2, 0); o.cool = .5; o.born = T; act(b, 'sit', 2.5).fy = face(b, q.pos.x, q.pos.z); pop(b, ['멍! (칭찬)', '물어 왔멍'], 1); P.sound('bark', b.pos.x, b.pos.z); return; } } if (T > a.until) letGo(b); return steer(b, a); }
  if (a.act === 'arm') { const v = a.d.v; if (v.dead || T > a.until || !wears(v, 'arms')) a.act = ''; else { a.go = [v.pos.x, v.pos.z, .1, 1]; if (gap(b, v) < b.r + v.r + .3) { takeOff(v, 'arms'); hands(b, makeItem('arms', b.pos.x, b.pos.y, b.pos.z)); robbed(v, b, 'arms'); pop(b, ['막대기다!', '좋은 막대기멍'], 1); act(b, 'loot', 14, { k }); } return steer(b, a); } }
  if (T < a.until) { if (b.st === 'shake' && chance(.6)) P.burst(b.pos.x, b.pos.y + .4, b.pos.z, 5, 2.4, 0xf4f8ff, .06); return steer(b, a); }
  const thief = nearest(pens, b, 12, p => p.ai?.act === 'loot'), stick = !playing() && nearest(loose, b, 14, o => o.what === 'arms' && T - o.born > 6), v = !playing() && nearest(men, b, 16, m => wears(m, 'arms') && free(m));
  if (thief && chance(.5)) { act(b, 'visit', 1.5).go = [thief.pos.x, thief.pos.z, .1, 1]; if (gap(b, thief) < 1.1) { loot(thief); thief.dizzy = 1; P.sound('bark', b.pos.x, b.pos.z); } } else if (stick && k && ready(a, 'stick', 25)) act(b, 'fetch', 8, { o: stick, k }); else if (v && ready(a, 'arm', rnd(80, 50))) act(b, 'arm', 9, { v });
  else if (ready(a, 'shake', rnd(30, 16))) { act(b, 'shake', 1); P.sound('whoosh', b.pos.x, b.pos.z, .3); } else if (k && gap(b, k) > 4.5) { const g = rnd(TAU); act(b, 'visit', 2.5).go = [k.pos.x + sin(g) * 2.4, k.pos.z + cos(g) * 2.4, .7, gap(b, k) > 9 ? 1.4 : .9]; } else { act(b, 'sit', rnd(3.5, 1.5)).fy = k ? face(b, k.pos.x, k.pos.z) : null; if (chance(.2)) { pop(b, ['멍', '던져 주멍', '헥헥']); P.sound('bark', b.pos.x, b.pos.z, .4); } } steer(b, a);
}
P.NPC.bird = { r: .1, h: .25, mass: .5, spd: 0, build(b) { b.rig = toy('lifebird', [['ball', [.12, 12], '#f0b35c', [0, .12, 0], [0, 0, 0], [1, .95, 1.15]], ['ball', [.08, 10], WH, [0, .1, .06]], ['cone', [.025, .07, 5], '#d8696b', [0, .14, .16], [1.6, 0, 0]], ['ball', [.014, 6], EY, [-.05, .17, .1]], ['ball', [.017, 6], EY, [.055, .175, .098]], ['cone', [.05, .16, 4], '#d6934a', [0, .14, -.18], [-1.9, 0, 0]]]); b.mesh.add(b.rig); b.wL = limb('birdw', [['ball', [.09, 8], '#d6934a', [0, 0, 0], [0, 0, 0], [1.4, .2, .9]]], 0, .15, -.01); b.rig.add(b.wL); }, draw(b) { const f = b.st === 'fly'; b.wL.scale.set(f ? 1.6 + sin(P.T * 40) * .5 : .95, 1, 1); b.wL.position.y = f ? .15 + sin(P.T * 40) * .04 : .13; b.rig.rotation.x = f ? -.2 : max(0, sin(P.T * 2.1 + 1) - .8) * 3; } };
function stepBird(b, dt) { // 눈사람 머리 위가 제일 좋다
  const a = mind(b), T = P.T; let m = a.m; b.ghost = b.still = true; b.fix ??= b.pos.y;
  if (!m || m.dead || !isMan(m)) { m = a.m = pick(men) || null; a.up = 0; if (!m) return; } const y = m.pos.y + m.h + (wears(m, 'hat') ? headOf(m).r * .75 : -.02), d = far(b, m.pos.x, m.pos.z);
  if (a.up) { b.pos.x = m.pos.x + sin(m.lean * 2 || 0) * cos(m.yaw) * m.h * .5; b.pos.z = m.pos.z - sin(m.lean * 2 || 0) * sin(m.yaw) * m.h * .5; b.fix = b.pos.y = y; b.vel.set(0, 0, 0); b.yaw = m.yaw + (m.look || 0); b.st = ''; if (T > a.until || ['flee', 'angry'].includes(m.ai?.act) || m.dizzy > 0) { a.up = 0; a.m = pick(men.filter(q => q !== m)) || m; a.until = T + .8; P.sound('squeak', b.pos.x, b.pos.z, .4); } }
  else { b.st = 'fly'; const g = face(b, m.pos.x, m.pos.z), v = min(6, d * 2 + .6); b.vel.set(sin(g) * v, 0, cos(g) * v); if (d > .1) { b.pos.x += b.vel.x * dt; b.pos.z += b.vel.z * dt; b.yaw = turn(b.yaw, g, dt * 6); } b.fix = b.pos.y = damp(b.pos.y, y + min(3, d * .5), 3, dt); if (d < .2 && T > a.until && abs(b.pos.y - y) < .3) { a.up = 1; a.until = T + rnd(34, 14); if (chance(.4)) pop(m, ['머리에 뭐 있죠?', '간지러워요', '움직이면 안 돼…']); } }
}

// --- 산타 ---
const V_ = { ph: '', t: 0, next: 170, gifts: 0 }; P.santa = { x: 22, z: 24, on: false }; let landAt = [22, 24];
const SANTA = [['ball', [.45, 18], '#d8606a', [0, .55, 0], [0, 0, 0], [1, 1.02, .95]], ['ring', [.43, .06], '#5d5470', [0, .5, 0], [1.57, 0, 0]], ['box', [.17, .13, .05], '#f3c95e', [.02, .5, .46]], ['ball', [.06, 8], WH, [0, .72, .43]], ['ball', [.27, 16], SKIN, [0, 1.1, .03]], ['ball', [.26, 14], WH, [0, .95, .13], [0, 0, 0], [1.05, .95, .8]], ['ball', [.1, 8], WH, [-.09, 1.03, .29], [0, 0, .3], [1.3, .55, .6]], ['ball', [.1, 8], WH, [.1, 1.04, .285], [0, 0, -.3], [1.3, .55, .6]], ['ball', [.055, 8], '#ee9d8d', [0, 1.09, .31]], ['ball', [.028, 8], EY, [-.1, 1.17, .255]], ['ball', [.033, 8], EY, [.1, 1.18, .25]], ['ring', [.24, .07], WH, [0, 1.25, 0], [1.6, 0, 0]], ['cone', [.24, .5, 12], '#d8606a', [.05, 1.48, 0], [0, 0, -.28]], ['ball', [.08, 8], WH, [.15, 1.72, 0]], ['ball', [.3, 14], '#b98a66', [.12, .85, -.5], [0, 0, 0], [1, 1.2, .9]], ['cone', [.13, .18, 8], '#b98a66', [.12, 1.25, -.48], [Math.PI, 0, 0]], ['ball', [.14, 8], '#5b4a55', [-.18, .08, .08], [0, 0, 0], [.9, .6, 1.4]], ['ball', [.14, 8], '#5b4a55', [.18, .08, .06], [0, 0, 0], [.9, .6, 1.4]]];
P.NPC.santa = { r: .46, h: 1.45, mass: 60, spd: 2.7,
  build(b) {
    const g = b.rig = new THREE.Group(), R = '#d8606a'; b.mesh.add(g); g.add(toy('lifesanta', SANTA, { line: true }));
    const m = [['cap', [.095, .24], R, [0, -.17, 0]], ['ring', [.09, .035], WH, [0, -.32, 0], [1.57, 0, 0]], ['ball', [.11, 10], '#6d679f', [0, -.4, 0]]]; b.aL = limb('sarm', m, -.43, .82, .02); b.aR = limb('sarm', m, .43, .82, .02); g.add(b.aL, b.aR);
  },
  draw(b, dt) { const sp = hypot(b.vel.x, b.vel.z), p = b.wp = (b.wp || 0) + sp * dt * 4, w = min(1, sp / 2), t = P.T, fx = b.st === 'fix'; b.rig.rotation.set(fx ? .15 : 0, 0, sin(p) * .15 * w + (b.dizzy > 0 ? sin(t * 9) * .15 : 0)); b.rig.position.y = abs(sin(p)) * .07 * w; b.aL.rotation.set(fx ? -1.5 + sin(t * 14) * .3 : sin(p) * .6 * w, 0, -.45); b.aR.rotation.set(fx ? -1.5 - sin(t * 14) * .3 : b.st === 'wave' ? 0 : -sin(p) * .6 * w, 0, b.st === 'wave' ? 2.4 + sin(t * 9) * .3 : .45); } };
P.NPC.sleigh = { r: 1, h: 1, mass: 300, spd: 0,
  build(b) {
    const R = '#d8606a', G = '#f3c95e'; b.mesh.add(toy('lifesleigh', [['box', [1.1, .5, 1.5], R, [0, .55, -.2]], ['box', [1.1, .75, .14], R, [0, .95, -.95], [-.2, 0, 0]], ['cyl', [.36, .36, 1.1, 14], R, [0, .62, .62], [0, 0, 1.57]], ['box', [1.16, .08, 1.5], G, [0, .82, -.2]], ...[-.45, .45].flatMap(x => [['box', [.08, .08, 2.1], G, [x, .06, 0]], ['ring', [.24, .04, Math.PI], G, [x, .3, 1.05], [0, 1.57, -1.57]], ['cyl', [.03, .03, .3], G, [x, .2, -.5]], ['cyl', [.03, .03, .3], G, [x, .2, .4]]]), ['ball', [.42, 14], '#b98a66', [.1, 1.05, -.5], [0, 0, 0], [1, 1.1, .9]], ['box', [.3, .26, .3], '#7fa8e0', [-.3, 1, -.15], [0, .4, .2]], ['box', [.24, .22, .24], '#8cc49a', [.32, .98, .02], [0, .2, -.2]]], { line: true }));
    const deer = x => [['ball', [.3, 14], '#b98a66', [x, .72, 2.4], [0, 0, 0], [.85, .85, 1.35]], ['ball', [.2, 12], '#c79a74', [x + .02, 1.22, 2.86], [0, 0, 0], [.95, 1, 1.15]], ['cyl', [.1, .14, .45, 8], '#b98a66', [x, .98, 2.72], [.5, 0, 0]], ['ball', [x < 0 ? .085 : .06, 10], x < 0 ? '#e2505a' : EY, [x + .02, 1.2, 3.1]], ['ball', [.025, 8], EY, [x - .08, 1.3, 3.02]], ['ball', [.03, 8], EY, [x + .12, 1.31, 3.01]], ...[-1, 1].flatMap(d => [['cyl', [.022, .03, .38, 5], '#8d6a55', [x + d * .13, 1.55, 2.8], [0, 0, -d * .35]], ['cyl', [.018, .022, .2, 5], '#8d6a55', [x + d * .24, 1.62, 2.8], [0, 0, -d * 1.1]], ...[2.12, 2.65].map((z, i) => ['cyl', [.055, .06, .5, 7], '#a87d5b', [x + d * .14, .27, z + d * .04], [i ? .15 : -.15, 0, 0]])]), ['ring', [.2, .04], x < 0 ? R : '#7fa8e0', [x, 1.0, 2.72], [1.1, 0, 0]], ['cyl', [.018, .018, 1.5, 4], '#5d5470', [x * .9, .75, 1.5], [1.57, 0, 0]]];
    b.dr = toy('lifedeer', [...deer(-.45), ...deer(.45)], { line: true }); b.mesh.add(b.dr); b.sit = new THREE.Mesh(kit('lifesanta', SANTA), matToy); b.sit.position.set(-.05, .55, .1); b.mesh.add(b.sit); b.mesh.rotation.order = 'YXZ';
  },
  draw(b) { const f = b.st === 'fly'; b.sit.visible = f; b.mesh.rotation.x = f ? clamp(-b.vel.y * .04, -.5, .4) : 0; b.dr.position.y = f ? sin(P.T * 8) * .13 : 0; b.dr.rotation.x = f ? sin(P.T * 8) * .05 : 0; } };
const broken = () => men.filter(b => !awakeMan(b) || b.tiers.some(t => t.dmg > .35) || lacks(b).length > 1).concat(singles.filter(b => b.ai?.lost && P.T - b.ai.lost > 4 && !headOf(b).acc.eyes));
function mend(b) { // 고쳐 준다. 가끔 엉뚱하게
  for (const t of b.tiers) t.dmg = 0; const h = singles.find(q => q.ai?.home === b.id && !q.held);
  if (!headOf(b).acc.eyes) { let o = h; if (!o) { o = makeBall(b.pos.x, b.pos.y + b.h + .1, b.pos.z, headOf(b).r * .75); } regroup(b, o); }
  let odd = false; if (!lacks(b).length && chance(.3)) { puton(b, 'hat', pick(HATK)); odd = true; } for (const k of lacks(b)) { if (k === 'nose' && chance(.35)) { setSub(b, pick(SUBS)); odd = true; } else puton(b, k, k === 'hat' ? pick(HATK) : 1); } P.burst(b.pos.x, b.pos.y + b.h, b.pos.z, 16, 2.4, 0xffe9a8, .06); P.sound('chime', b.pos.x, b.pos.z); act(b, 'happy', 2.4); return odd;
}
const giftAt = (x, y, z) => { if (loose.filter(o => o.what === 'gift').length > 5) return null; const g = makeItem('gift', x, y, z); g.r = .28; g.vel.set(rnd(2, -2), 3, rnd(2, -2)); return g; };
function hitSanta(b, k) { b.dizzy = max(b.dizzy, .8); pop(b, ['미안해요. 아닌데?', '호호…호?', '선물 명단에서 뺌', '수염은 반칙이에요'], 1); if (ready(mind(b), 'oops', 2.5)) chance(.6) ? giftAt(b.pos.x, b.pos.y + 1.2, b.pos.z) : spill('nose', 1, b.pos.x, b.pos.y + 1.2, b.pos.z); award(k, 'sorrysanta'); }
function openGift(g, k) {
  if (g.dead) return; const x = g.pos.x, y = g.pos.y, z = g.pos.z, r = Math.random(); drop(g); P.burst(x, y + .3, z, 22, 3.2, pick([0xffd98a, 0xf6b9ae, 0xa9d9ee]), .07); P.sound('gift', x, z); react('clap', x, z, 13, { ring: 2.6, say: ['우와', '저도 하나만', '뭐예요 뭐예요'] });
  if (r < .36 && k) { P.sound('boing', x, z); P.tell(k, '깜짝 상자였어요'); const g = k.yaw, o = makeBall(k.pos.x + sin(g) * 1.3, k.pos.y + .9, k.pos.z + cos(g) * 1.3, .15); o.vel.set(-sin(g) * 9, 2, -cos(g) * 9); Object.assign(o, { shot: true, by: 0 }); }
  else if (r < .72) { spill('hat', pick(HATK), x, y + .3, z); if (k) P.tell(k, '모자가 나왔어요'); } else { for (let i = 0; i < 2; i++) spill('nose', 1, x, y + .3, z); spill('buttons', 1, x, y + .3, z); if (k) P.tell(k, '당근 한 묶음이에요'); } award(k, 'gift');
}
function stepSanta(dt) {
  const v = V_, T = P.T; if (!v.ph) { if (once('count', 2) && !D.cur && !playing()) { v.next -= 2; if (v.next < 100 && broken().length > 2) v.next = min(v.next, 4); if (v.next <= 0) comeSanta(); } return; } v.t += dt;
  if (!sleigh) { if (santa) drop(santa); v.ph = ''; v.next = 170; return; } sleigh.still = true; const [lx, lz] = landAt, h = heightAt(lx, lz);
  if (v.ph === 'in' || v.ph === 'out') {
    const inn = v.ph === 'in', k = clamp(v.t / 7, 0, 1), e = inn ? 1 - (1 - k) ** 2 : k * k, x = inn ? lerp(-34, lx, e) : lerp(lx, 62, e), z = inn ? lerp(-50, lz, e ** 1.3) : lerp(lz, -50, e ** 1.2), y = inn ? lerp(34, h, smooth(0, 1, k)) : lerp(h, 38, e), b = sleigh; b.ghost = true; b.st = 'fly'; const d = max(dt, 1e-3); b.vel.set((x - b.pos.x) / d, (y - b.pos.y) / d, (z - b.pos.z) / d); if (hypot(b.vel.x, b.vel.z) > .3) b.yaw = turn(b.yaw, atan2(b.vel.x, b.vel.z), dt * 5); b.fix = y; b.pos.set(x, y, z);
    if (T > (v.bell || 0)) { v.bell = T + .45; P.sound('bell', x, z, .5); } if (k < 1) return; b.vel.set(0, 0, 0);
    if (inn) { v.ph = 'work'; v.t = 0; v.gifts = 3; v.todo = 6; b.ghost = false; b.st = ''; P.burst(lx, h + .3, lz, 26, 3.5); P.sound('thud', lx, lz); santa = makeNpc('santa', lx + cos(b.yaw) * 1.7, lz - sin(b.yaw) * 1.7); hop(santa, 4); pop(santa, '호호호! 수리 왔어요', 1, 3); P.sound('hoho', lx, lz); react('clap', lx, lz, 24, { ring: 4, say: ['산타다!', '저 착했어요', '양말이 없는데'] }); } else { drop(b); v.ph = ''; v.next = 180; } return;
  }
  const b = santa; if (!b) { v.ph = 'out'; v.t = 0; return; } const a = mind(b); motor(b, dt); if (T < a.next) return; a.next = T + .2;
  if (v.ph === 'work') {
    if (v.t > 48 || v.todo <= 0) { v.ph = 'back'; v.t = 0; b.st = ''; pop(b, ['다음 동네 가요~', '굴뚝이 부르네요'], 1); return; }
    let t = a.t; if (!t || t.dead) { t = a.t = nearest(broken(), b, 45) || (v.todo > 3 && nearest(men, b, 40, m => !m.mended)) || null; a.fix = 0; if (!t) { v.todo = 0; for (; v.gifts > 0; v.gifts--) giftAt(b.pos.x, b.pos.y + 1, b.pos.z); return; } t.mended = 1; }
    a.go = [t.pos.x, t.pos.z, t.r + b.r + .35, 1]; if (gap(b, t) < t.r + b.r + .7) { a.fy = face(b, t.pos.x, t.pos.z); if (!a.fix) { a.fix = T + 1.5; b.st = 'fix'; if (isMan(t)) act(t, 'idle', 2, { eye: b }); pop(b, ['어디 봅시다', '뚝딱뚝딱', '나사가 남네?'], 1); P.sound('bonk', b.pos.x, b.pos.z, .5); } else if (T > a.fix) { const odd = mend(t); pop(b, odd ? ['이게 맞나?', '비슷하죠 뭐', '환불은 안 돼요'] : ['새것 같네요!', '호호, 완벽해요'], 1); b.st = ''; a.t = null; v.todo--; if (v.gifts > 0) { v.gifts--; giftAt(b.pos.x, b.pos.y + 1, b.pos.z); } } } else if (v.t > (a.lim || 0)) { a.lim = v.t + 14; if (a.was === t) { a.t = null; v.todo--; } a.was = t; } steer(b, a); return;
  }
  a.go = [lx, lz, 1.3, 1]; b.spd = 3.4; steer(b, a); if (far(b, lx, lz) < 1.9 || v.t > 16) { P.burst(b.pos.x, b.pos.y + .7, b.pos.z, 12, 2); drop(b); P.sound('hoho', lx, lz); v.ph = 'out'; v.t = 0; }
}
function comeSanta() { const v = V_; if (v.ph) return; for (const p of [[22, 24], [24, 26], [18, 27], [27, 21], [-14, 27]]) { landAt = p; if (!blocked(p[0], p[1], 2, heightAt(...p))) break; } v.ph = 'in'; v.t = 0; sleigh = makeNpc('sleigh', -34, -50); Object.assign(sleigh, { still: true, ghost: true, st: 'fly', fix: 34, yaw: .7 }); sleigh.pos.y = 34; for (const m of men) m.mended = 0; P.say('딸랑딸랑… 산타 할아버지가 와요!'); }

// --- 소동 감독: 한 번에 하나씩 ---
const D = P.director = { current: null, cur: null, t: 0, next: 55, last: '', run: null, start(n) { if (!EV[n] || D.cur || playing() || !P.host) return false; const r = { cast: [] }; D.run = r; if (EV[n].go(r) === false) { D.run = null; return false; } D.cur = D.current = D.last = n; D.t = 0; return true; }, stop() { if (!D.cur) return; const n = D.cur, r = D.run; D.cur = D.current = D.run = null; D.next = rnd(110, 60); if (r) { for (const b of r.cast) if (b.ai && !b.dead) { b.ai.act = ''; b.ai.fall = 0; b.ai.pose = null; } EV[n].end?.(r); } } };
const cue = (t, s, k) => { P.say(t); const b = k || P.me; P.sound(s, b.pos.x, b.pos.z, .8); }, star = () => pick(P.players.filter(k => !k.bot)) || P.me, awakes = () => men.filter(b => awakeMan(b) && !b.ai?.rise && !b.held);
const EV = {
  heist: { dur: 34, can: () => pens.length > 2 && men.filter(m => wears(m, 'nose')).length > 1, go(r) { r.done = new Set(); cue('펭귄들이 당근 코를 노려요!', 'quack', pens[0]); pop(pens[0], '꽥! (작전 개시)', 1); },
    step(r) { if (!once('heist', .5)) return; for (const p of pens) if (!p.hold && p.ai?.act !== 'steal' && p.dizzy <= 0) { const m = nearest(men, p, 60, q => wears(q, 'nose') && !r.done.has(q)); if (m) { r.done.add(m); penSteal(p, m, 'nose'); } else if (D.t > 6 && !pens.some(q => q.hold || q.ai?.act === 'steal')) D.t = 99; } }, end() { for (const p of pens) if (p.hold) loot(p); cue('당근은 연못에 버리고 갔대요', 'quack', pens[0]); } },
  domino: { dur: 30, can: () => awakes().length > 3 && !P.isNight(), go(r) {
      const k = star(), l = awakes().sort((a, b) => gap(a, k) - gap(b, k)).slice(0, 8); if (l.length < 3) return false; const g = k === P.me ? P.look.yaw : k.yaw; let p = null; for (const d of [9, 7, 12]) for (const o of [0, .6, -.6, 1.3, -1.3, 2.4]) { const x = k.pos.x + sin(g + o) * d, z = k.pos.z + cos(g + o) * d; if (!p && abs(x) < 44 && z > -14 && z < 48 && [-4, -2, 0, 2, 4].every(s => { const u = x + cos(g + o) * s, w = z - sin(g + o) * s; return !iceAt(u, w) && !blocked(u, w, .7, heightAt(u, w)); })) p = [x, z, g + o]; } if (!p) return false;
      r.cast = l; r.yaw = p[2] + Math.PI; r.x = p[0]; r.z = p[1]; r.at = 0; r.off = []; let s = 0; l.forEach((b, i) => { if (i) s += (l[i - 1].r + b.r) * 1.04; r.off.push(s); }); r.off = r.off.map(o => o - s / 2); cue('눈사람들이 바짝 붙어 줄을 서요', 'ding', k); },
    order(b, a, i, r) { const y = r.yaw, o = r.off[i]; a.go = r.at ? null : [r.x + cos(y) * o, r.z - sin(y) * o, .16, 1]; a.fy = y; b.st = a.fall ? 'fall' : 'line'; if (!r.at && chance(.03)) pop(b, ['더 붙어요', '밀지 마요', '기념사진인가?', '간격이 좁네요']); },
    step(r) { const c = r.cast.filter(b => !b.dead), y = r.yaw; if (!r.at) { if (D.t > 14 || D.t > 3 && c.every(b => b.ai && far(b, r.x + cos(y) * r.off[r.cast.indexOf(b)], r.z - sin(y) * r.off[r.cast.indexOf(b)]) < .4)) { r.at = D.t + 1.2; if (c[0]) pop(c[0], ['에… 에취!', '어… 어어?', '발이 꼬였…'], 1); } return; }
      c.forEach((b, i) => { const t = r.at + i * .2; if (D.t > t && !b.ai.fall) { b.ai.fall = P.T; b.ai.pose = 'fall'; P.sound('bonk', b.pos.x, b.pos.z, .8); if (i === c.length - 1) { later(.25, () => { if (!b.dead && isMan(b)) { knock(b, b.tiers.length - 1, new V(cos(y) * 5, 3.5, -sin(y) * 5)); b.dizzy = 0; } }); } } }); if (D.t > r.at + c.length * .2 + 2.4) D.t = 99; },
    end(r) { r.cast.forEach((b, i) => { if (!b.dead && isMan(b)) { act(b, i ? 'laugh' : 'sad', 2.4); if (i < 3) later(i * .7, () => { if (!b.dead) pop(b, i ? ['누가 밀었어요!', '또 해요!'] : '저 아니에요', 1); }); } }); } },
  melt: { dur: 30, can: () => P.heat > .5 && awakes().length > 3, go(r) { const l = awakes().sort((a, b) => b.h * b.r - a.h * a.r); if (l.length < 3) return false; r.big = l[0]; r.cast = l.slice(0, 9).sort((a, b) => (a !== l[0]) - (b !== l[0]) || gap(a, l[0]) - gap(b, l[0])); r.x = l[0].pos.x; r.z = l[0].pos.z; cue('너무 더워요! 큰 눈사람 그늘로!', 'pop', l[0]); },
    order(b, a, i, r) { const o = r.big; if (o.dead) return D.t = 99; if (!i) { a.go = [r.x, r.z, .3, .7]; b.st = 'proud'; if (D.t > 13 && !r.mv) { r.mv = 1; r.x += 3.5; pop(b, '잠깐 운동 좀', 1); } if (chance(.02)) pop(b, ['그늘 값 주세요', '제가 좀 크죠']); return; } const [x, z] = shadeDir(), n = o.r + b.r + .15 + (i - 1) * 1; a.go = [o.pos.x + x * n, o.pos.z + z * n, .25, 1]; a.eye = o; b.st = 'cool'; a.pose = 'cool'; if (chance(.03)) pop(b, ['가지 마요!', '발만 넣을게요', '한 칸만 더', '시원하다…']); } },
  giant: { dur: 20, can: () => P.bodies.length < 64, go(r) { const b = r.b = makeBall(rnd(1.5, -1.5), heightAt(0, -39) + .3, -39, 1.35); b.giant = true; b.grow = 1.35; b.vel.set(0, 0, 4); r.stuck = []; cue('산에서 뭔가 엄청 큰 게 굴러와요!', 'whoosh', b); P.emit('notice', { type: 'scare', x: 0, z: -14, r: 16 }); },
    step(r, dt) { const b = r.b; if (b.dead) return D.t = 99; const v = hypot(b.vel.x, b.vel.z); if (D.t < 5) { b.in.z = .7; b.in.x = clamp(-b.pos.x * .15, -.5, .5); } else b.in.x = b.in.z = 0;
      if (v > 2 && once('rumble', .3)) { P.sound('roll', b.pos.x, b.pos.z, 1); P.fx('lifeshake', b.pos.x, b.pos.z, .5); P.burst(b.pos.x, b.pos.y + .2, b.pos.z, 6, 3); }
      for (const o of P.bodies) if (o !== b && !o.held && !o.still && !o.ghost && far(o, b.pos.x, b.pos.z) < b.r + o.r + .15 && abs(o.pos.y - b.pos.y) < 2.4) { if (o.kind === 'kid') { if (ready(mind(o), 'roll', 3)) { P.kick(o, b.vel.x * .7, 5, b.vel.z * .7); P.form(o, 'flop', 2); } } else if (r.stuck.length < 9 && v > 1.5 && (o.kind === 'item' || o.npc === 'penguin' || o.npc === 'dog' || o.kind === 'snow' && o.r < .3 && o.tiers.length === 1)) { o.ghost = true; if (o.npc) { o.st = 'stuck'; pop(o, ['꽥?!', '어지럽…'], 1); } const p = new V(o.pos.x - b.pos.x, clamp(o.pos.y - b.pos.y - b.r, -.9, .9), o.pos.z - b.pos.z).normalize().multiplyScalar(b.r * .92).applyQuaternion(b.spin.clone().invert()); r.stuck.push([o, p]); P.sound('pat', o.pos.x, o.pos.z); } }
      for (const [o, p] of r.stuck) if (!o.dead) { tmp.copy(p).applyQuaternion(b.spin); o.pos.set(b.pos.x + tmp.x, b.pos.y + b.r + tmp.y - o.h * .4, b.pos.z + tmp.z); o.vel.copy(b.vel); o.ground = false; } if (D.t > 4 && (v < .9 || b.pos.z > 21) || D.t > 18) D.t = 99; },
    end(r) { const b = r.b; for (const [o] of r.stuck) if (!o.dead) { o.ghost = false; if (o.npc) { o.st = ''; o.dizzy = 2; o.ai = null; } o.vel.set(rnd(5, -5), rnd(8, 5), rnd(5, -5)); o.pos.y += .4; } if (b.dead) return; const x = b.pos.x, z = b.pos.z; P.fx('lifeshake', x, z, .9); P.burst(x, b.pos.y + 1.2, z, 60, 6, 0xf4f8ff, .16); P.sound('boom', x, z); shatter(b); react('clap', x, z, 26, { ring: 4, say: ['한 번 더!', '살았다…'] }); } },
  storm: { dur: 17, can: () => men.filter(m => wears(m, 'hat')).length > 2, go(r) { r.h = []; r.own = new Map(); r.cast = awakes().filter(m => wears(m, 'hat')).slice(0, 9); if (r.cast.length < 2) return false; const c = r.cast[0]; r.x = r.cast.reduce((s, b) => s + b.pos.x, 0) / r.cast.length; r.z = r.cast.reduce((s, b) => s + b.pos.z, 0) / r.cast.length; P.gust = 1; cue('휘이잉! 모자 조심해요!', 'whoosh', c); later(1, () => { if (D.run !== r) return; for (const b of r.cast) { if (b.dead) continue; const v = takeOff(b, 'hat'); if (!v) continue; const o = spill('hat', v, b.pos.x, b.pos.y + b.h, b.pos.z); o.float = .25; o.vel.y = 6; r.h.push(o); r.own.set(b, v); pop(b, ['내 모자!', '어어?', '머리가 가벼워'], chance(.5)); } }); },
    step(r, dt) { if (D.t < 7) { P.gust = max(P.gust, .8); for (const o of r.h) if (!o.dead && !o.held) { const x = o.pos.x - r.x, z = o.pos.z - r.z, d = hypot(x, z) || 1; o.vel.x = damp(o.vel.x, -z / d * 6 - x * .5, 2, dt); o.vel.z = damp(o.vel.z, x / d * 6 - z * .5, 2, dt); if (o.pos.y - heightAt(o.pos.x, o.pos.z) < 1.6) o.vel.y = max(o.vel.y, 2.4); } } else if (!r.set) { r.set = 1; for (const o of r.h) o.float = 0; } if (r.set && r.cast.every(b => b.dead || wears(b, 'hat')) || r.set && r.h.every(o => o.dead)) D.t = 99; },
    order(b, a, i, r) { if (D.t < 1) return; if (wears(b, 'hat')) { a.go = null; b.st = 'happy'; a.pose = 'happy'; return; } if (D.t < 7) { b.st = 'flee'; const o = r.h[i % (r.h.length || 1)]; if (o && !o.dead) { a.eye = o; a.go = [o.pos.x, o.pos.z, 1, .8]; } if (chance(.15)) hop(b, 3); return; } let o = a.pickHat; if (!o || o.dead || o.held) { const l = r.h.filter(h => !h.dead && !h.held && !men.some(m => m !== b && m.ai?.pickHat === h)); o = a.pickHat = l.find(h => h.v !== r.own.get(b)) || l[0]; } if (!o) return; a.go = [o.pos.x, o.pos.z, b.r + .1, 1]; a.eye = o; if (gap(b, o) < b.r + .5) { const v = o.v; drop(o); puton(b, 'hat', v); hop(b, 3); pop(b, v === r.own.get(b) ? '내 거 맞네' : ['이거 제 거예요?', '취향이 바뀌었어요', '좀 크네요', '저 승진했나요?'], 1); a.pickHat = null; } }, end(r) { for (const o of r.h) o.float = 0; } },
  parade: { dur: 52, can: () => P.isNight() && P.tod < .84 && awakes().length > 2, go(r) { const l = awakes(); if (l.length < 3) return false; const c = l.find(m => wears(m, 'hat') === 'top') || l[0]; r.cast = [c, ...l.filter(m => m !== c).sort((a, b) => gap(a, c) - gap(b, c))].slice(0, 9); r.g = atan2(c.pos.x - POND.x, c.pos.z - POND.z); r.w = new Map(); cue('한밤의 행진이 시작돼요. 따라 걸어요!', 'chime', c); pop(c, '모두 나를 따르세요', 1); },
    order(b, a, i, r) { const R = 17.6; if (!i) { const near_ = abs(hypot(b.pos.x - POND.x, b.pos.z - POND.z) - R) < 3; if (near_) r.g = atan2(b.pos.x - POND.x, b.pos.z - POND.z) + .22; a.go = [POND.x + sin(r.g) * R, POND.z + cos(r.g) * R, .2, .5]; } else { const o = r.cast.slice(0, i).reverse().find(q => !q.dead); if (!o) return D.t = 99; const d = gap(b, o); a.go = [o.pos.x, o.pos.z, b.r + o.r + .35, d > 4 ? 1 : .75]; a.fy = o.yaw; } b.st = 'parade'; a.pose = 'parade'; if (chance(.012)) pop(b, ['척, 척, 척', '왼발? 발이 없는데', '앞이 안 보여요', '반짝반짝']); },
    step(r, dt) { if (once('beat', .42)) P.sound('chime', r.cast[0].pos.x, r.cast[0].pos.z, .5); for (const k of P.players) if (!k.bot && hypot(k.vel.x, k.vel.z) > .5 && r.cast.some(b => !b.dead && gap(b, k) < 4)) { const t = (r.w.get(k.id) || 0) + dt; r.w.set(k.id, t); if (t > 10 && t - dt <= 10) { award(k, 'parade'); pop(r.cast[0], '훌륭한 행진이에요', 1); } } if (r.cast[0].dead || !isMan(r.cast[0])) D.t = 99; }, end(r) { react('clap', POND.x, POND.z, 40); } },
  blame: { dur: 24, can: () => awakes().length > 3 && P.bodies.length < 62, go(r) { const k = star(), l = awakes().sort((a, b) => gap(a, k) - gap(b, k)); if (l.length < 3) return false; const b = l[0], t = nearest(men, b, 30, awakeMan); cue('누가 먼저 던졌죠? 네 탓 싸움이에요!', 'splat', b); act(b, 'angry', 5, { t, w: .8 }); pop(b, '누가 웃었어요?', 1); },
    step(r) { if (once('stir', 2.2)) { const l = awakes().filter(free); const b = pick(l), t = b && nearest(men, b, 16, awakeMan); if (t) act(b, 'angry', 4, { t, w: .7 }); } }, end() { let i = 0; for (const b of awakes()) { act(b, 'bow', 2.6); if (i++ < 3) later(i * .5, () => { if (!b.dead) pop(b, ['미안해요…', '오해였어요', '제가 그랬어요'], 1); }); for (const t of b.tiers) t.dmg *= .3; } } },
  statue: { dur: 22, can: () => awakes().length > 2, go(r) { const k = r.k = star(); r.cast = awakes().filter(m => gap(m, k) < 40).sort((a, b) => gap(a, k) - gap(b, k)).slice(0, 8); if (r.cast.length < 2) return false; r.g = k === P.me ? P.look.yaw : k.yaw; r.x = k.pos.x; r.z = k.pos.z; P.tell(k, '눈사람들이 나를 따라 해요. 움직여 봐요!'); P.sound('ding', k.pos.x, k.pos.z); },
    order(b, a, i, r) { const k = r.k, n = r.cast.length, s = (i - (n - 1) / 2) * .26; if (k.dead) return D.t = 99; if (far(k, r.x, r.z) > 9) { r.g = k === P.me ? P.look.yaw : k.yaw; r.x = k.pos.x; r.z = k.pos.z; } const x = r.x + sin(r.g + s) * 6.2, z = r.z + cos(r.g + s) * 6.2; a.next = P.T + .1; if (!a.d.on && far(b, x, z) > 1 && D.t < 9) { a.go = [x, z, .5, 1]; return; } a.d.on = 1; const h = past(k, .2 + i * .06), kv = hypot(k.vel.x, k.vel.z), e = k.emo && k.emoT > P.T ? k.emo : null; a.fy = h.yaw; a.go = kv > .5 ? [b.pos.x + k.vel.x, b.pos.z + k.vel.z, .2, .8] : null; if (h.hop) hop(b, 4.4); a.d.e = e; a.d.at = 0; a.pose = e ? 'copy' : null; b.st = e && e !== 'cry' || !k.ground ? 'copy' : 'copyn'; }, end(r) { r.cast.forEach((b, i) => { if (!b.dead && isMan(b)) { act(b, 'laugh', 2); if (i < 2) pop(b, ['힘드네요', '사람은 어려워요'], 1); } }); } }
};
P.FX.lifeshake = (x, z, a) => { const k = P.me; if (k) P.shake = max(P.shake || 0, clamp(+a || 0, 0, 1) * clamp(1 - hypot(k.pos.x - x, k.pos.z - z) / 24, 0, 1)); };
function direct(dt) {
  if (D.cur) { if (!D.run || playing()) return D.stop(); D.t += dt; EV[D.cur].step?.(D.run, dt); if (D.t > EV[D.cur].dur) D.stop(); return; }
  if (playing() || V_.ph) return; D.next -= dt; if (D.next > 0) return; D.next = 12; const w = { heist: 1.2, domino: 1.3, melt: 3, giant: 1, storm: 1, parade: 4, blame: .9, statue: 1 }, l = Object.keys(EV).filter(k => k !== D.last && EV[k].can()); let s = l.reduce((n, k) => n + w[k], 0) * Math.random(); for (const k of l) if ((s -= w[k]) <= 0) { D.start(k); break; }
}

// --- 식구 수와 크기 돌보기 ---
function sprout() { // 안 보이는 데서 작은 눈사람이 쏙
  for (let i = 0; i < 8; i++) { const c = pick([[0, 28], [-18, 20], [18, 14], [-24, 6], [22, 30], [-6, 38]]), p = clear(c[0], c[1], 0, 9); if (!p) continue; const q = { pos: { x: p[0], z: p[1] } }; if (P.players.some(k => !k.bot && (gap(k, q) < 9 || gap(k, q) < 34 && sees(k, q)))) continue;
    const r = rnd(.56, .4), b = makeMan(p[0], p[1], chance(.15) ? [r, r * .82, r * .66, r * .52] : chance(.15) ? [r, r * .75] : [r, r * .76, r * .56], {}); for (const [k, n] of [['nose', .75], ['arms', .7], ['scarf', .5], ['buttons', .5]]) if (chance(n)) wear(b, k); if (chance(.75)) wear(b, 'hat', pick(HATK)); const a = mind(b); a.rise = b.tiers.map(t => t.r); b.tiers.forEach(t => { t.r *= .2; }); size(b); a.kk = .2; return b; } return null;
}
let tidyT = 0, slowT = 0, kidT = 0;
function care() { // 1초에 네 번: 녹고 자라고 아문다
  dang.length = 0; for (const b of P.bodies) { const v = hypot(b.vel.x, b.vel.z); if (!b.held && (b.kind === 'snow' && b.tiers.length === 1 && b.r > .38 && v > 4 || b.kind === 'kid' && (b.ride || b.form === 'ball') && v > 5.5)) dang.push(b); }
  for (const b of men) {
    const a = mind(b); if (a.rise) { a.kk = min(1, a.kk + .07); b.tiers.forEach((t, i) => { t.r = (a.rise[i] || t.r) * a.kk; }); size(b); if (chance(.6)) P.burst(b.pos.x, b.pos.y + .1, b.pos.z, 5, 1.6); if (a.kk >= 1) { a.rise = null; act(b, 'happy', 1.6); pop(b, ['뽁', '여기 어디예요?', '방금 태어났어요']); } continue; }
    a.full = max(a.full || 0, b.r); const s = P.heat > .4 ? (a.act === 'cool' ? -.0003 : -.001) : P.isNight() || P.snowing > .6 ? .0008 : 0, k = b.r / a.full; if (s && (s < 0 ? k > .74 : k < 1)) { for (const t of b.tiers) t.r *= 1 + s; size(b); } for (const t of b.tiers) if (t.dmg > 0) t.dmg = max(0, t.dmg - .0025);
  }
  for (const o of loose) if (o.what === 'gift' && o.thrown && o.ground && o.vel.length() < 4) openGift(o, asKid(o.lastBy));
}
function tidy() { // 3초에 한 번
  while (pens.length < 5) { const g = rnd(TAU), b = makeNpc('penguin', POND.x + sin(g) * 8, POND.z + cos(g) * 8, { yaw: g }); pens.push(b); } if (!dog) makeNpc('dog', rnd(6, -6), 32); if (!bird && men.length) { const m = pick(men), b = makeNpc('bird', m.pos.x + 3, m.pos.z); b.pos.y += 3; b.fix = b.pos.y; b.ghost = b.still = true; }
  const n = men.length + singles.filter(b => headOf(b).acc.eyes).length; if (n < 4 && !playing()) sprout();
  if (n > 14 && !playing()) { const b = men.find(m => m.tiers.length < 4 && !seen(m) && !P.players.some(k => gap(k, m) < 24) && m.ai?.act !== 'ev' && !(m.ai?.stay > 0)); if (b) drop(b); }
  if (P.bodies.length > 60) { const o = P.bodies.find(b => !b.held && !b.still && P.T - b.born > 60 && (b.kind === 'item' && (b.what in LOOKS || b.what === 'hat' || b.what === 'gift') || b.kind === 'snow' && b.tiers.length === 1 && b.r < .22 && !headOf(b).acc.eyes) && !seen(b)); if (o) drop(o); }
  if (P.T > penT && !playing() && !D.cur && pens.length) { penT = P.T + rnd(46, 28); const p = pick(pens.filter(q => q !== leadOf() && !q.hold && !q.n)); if (p) { const k = P.T > 45 && chance(.4) && nearest(P.players, p, 26, q => q.hat !== 'none' && !q.hat0 && !q.form && !q.ride && P.T > (q.robT || 0)); if (k) { k.robT = P.T + 110; penSteal(p, k, 'hat'); } else { const m = nearest(men, p, 30, q => wears(q, 'nose') || wears(q, 'hat')); if (m) penSteal(p, m, wears(m, 'nose') && (chance(.65) || !wears(m, 'hat')) ? 'nose' : 'hat'); } } }
}
const leadOf = () => pens.find(p => p.n === 1) || pens.find(p => p.ai?.act !== 'loot' && p.ai?.act !== 'steal') || pens[0];
P.penguinSteal = k => { const p = pens.length && nearest(pens, k, 99); if (p) { k.robT = P.T + 110; penSteal(p, k, 'hat'); } return p || null; };
function scan() {
  men.length = singles.length = pens.length = loose.length = 0; dog = santa = sleigh = bird = null;
  for (const b of P.bodies) if (b.kind === 'snow') { if (b.still || b.noai || b.giant || b.shot) continue; if (b.tiers.length > 1) { if (!b.held) { mind(b); men.push(b); } } else if (b.tiers[0].acc.eyes || b.ai?.lost || b.ai?.home !== undefined) { mind(b); singles.push(b); } }
    else if (b.kind === 'npc') { if (b.npc === 'penguin') pens.push(b); else if (b.npc === 'dog') dog = b; else if (b.npc === 'santa') santa = b; else if (b.npc === 'sleigh') sleigh = b; else if (b.npc === 'bird') bird = b; } else if (b.kind === 'item' && !b.held && !b.still && !b.shot) loose.push(b);
}

// --- 머리 위 표시(땀, 음표, 느낌표…)와 행진 등불. 상태 글자만 보고 그린다 ---
const STS = ['flee', 'angry', 'chase', 'salute', 'dance', 'conduct', 'parade', 'cool', 'sad', 'grope', 'happy', 'clap', 'steal', 'still', 'laugh', 'slide', 'stop', 'copy', 'fall'], ICON = { flee: 'ex', angry: 'ex', chase: 'ex', salute: 'ex', dance: 'note', conduct: 'note', parade: 'note', cool: 'sweat', sad: 'sweat', grope: 'q', huh: 'q', sniff: 'q', happy: 'heart', clap: 'heart', steal: 'dots', still: 'dots' }, marks = [], mats = {};
function iconMat(k) {
  if (mats[k]) return mats[k]; const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.translate(48, 48); g.lineJoin = g.lineCap = 'round';
  if (k === 'glow') { const r = g.createRadialGradient(0, 0, 2, 0, 0, 46); r.addColorStop(0, '#ffb95ccc'); r.addColorStop(.18, '#ff9d3c88'); r.addColorStop(.5, '#ff8a2a2a'); r.addColorStop(1, '#ff8a2a00'); g.fillStyle = r; g.fillRect(-48, -48, 96, 96); }
  else { const p = new Path2D(); let col = '#e2606a'; if (k === 'ex') { p.moveTo(-3, -32); p.lineTo(9, -31); p.lineTo(3, 8); p.lineTo(-4, 8); p.closePath(); p.moveTo(6, 25); p.arc(-1, 25, 7, 0, TAU); } else if (k === 'sweat') { col = '#7fc0e6'; p.moveTo(3, -32); p.quadraticCurveTo(26, 4, 17, 18); p.arc(0, 16, 18, .1, Math.PI); p.quadraticCurveTo(-18, 0, 3, -32); } else if (k === 'heart') { col = '#f08f9a'; p.moveTo(0, 28); p.bezierCurveTo(-46, -4, -20, -38, 0, -12); p.bezierCurveTo(22, -36, 44, -2, 0, 28); } else if (k === 'dots') { col = '#8f8cc0'; for (const x of [-23, 0, 23]) { p.moveTo(x + 8, x / 8); p.arc(x, x / 8, 8, 0, TAU); } } else if (k === 'note') { col = '#8d7fd0'; p.ellipse(-9, 20, 14, 10, -.4, 0, TAU); p.moveTo(4, 18); p.lineTo(4, -32); p.lineTo(26, -20); p.lineTo(25, -8); p.lineTo(10, -16); p.lineTo(10, 18); p.closePath(); }
    g.strokeStyle = '#fff8ec'; g.lineWidth = 12; if (k === 'q') { g.font = '74px Jua, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#5e8fc4'; g.rotate(.15); g.strokeText('?', 0, 4); g.fillText('?', 0, 4); } else { g.stroke(p); g.fillStyle = col; g.fill(p); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return mats[k] = new THREE.SpriteMaterial({ map: t, depthWrite: false, transparent: true, toneMapped: false, fog: k !== 'glow', blending: k === 'glow' ? THREE.AdditiveBlending : THREE.NormalBlending });
}
let used = 0; const mark = (k, x, y, z, s) => { const m = marks[used] ||= P.scene.add(new THREE.Sprite(iconMat(k))) && P.scene.children.at(-1); used++; m.material = iconMat(k); m.visible = true; m.position.set(x, y, z); m.scale.setScalar(s); };
P.mod({ id: 'life',
  init() { for (const k of ['ex', 'note', 'sweat', 'q', 'heart', 'dots', 'glow']) iconMat(k); },
  step(dt) {
    const T = P.T; scan(); for (let i = jobs.length - 1; i >= 0; i--) if (jobs[i][0] <= T) { const f = jobs[i][1]; jobs.splice(i, 1); f(); }
    if (T > kidT) { kidT = T + .1; kids(); } if (T > slowT) { slowT = T + .25; care(); } if (T > tidyT) { tidyT = T + 3; tidy(); }
    for (const b of men) { if (b.dead || b.tiers.length < 2) continue; if (T >= b.ai.next) think(b); if (!b.dead) motor(b, dt); }
    for (const b of singles) { if (b.dead || b.tiers.length > 1) continue; mind(b); if (T >= b.ai.next) thinkOne(b); if (!b.dead && b.tiers.length === 1) calmFace(b, dt); }
    const lead = leadOf(); pens.forEach((b, i) => { if (b.dead) return; if (T >= mind(b).next) thinkPen(b, i, lead); motor(b, dt); }); if (dog && dog.st !== 'stuck') { if (T >= mind(dog).next) thinkDog(dog); motor(dog, dt); } if (bird) stepBird(bird, dt);
    stepSanta(dt); direct(dt);
  },
  draw() {
    used = 0; const c = P.cam.position; let s = null; if (!P.host) for (const b of P.bodies) if (b.tiers) setSub(b, SUBS[b.subI - 1]); // 받은 몸은 장식 꾸러미가 매번 새것이다
    for (const b of P.bodies) {
      if (b.tiers || b.npc) b.mesh.visible = hypot(c.x - b.pos.x, c.z - b.pos.z) > b.r + .55 || c.y > b.pos.y + b.h + .5; // 카메라가 몸속에 들어가면 숨긴다
      if (b.npc === 'santa') s = b; if (b.held?.kind === 'npc') { const k = b.held, y = k.yaw, d = k.npc === 'dog' ? .62 : .36; b.pos.set(k.pos.x + sin(y) * d, k.pos.y + (k.npc === 'dog' ? .5 : .55), k.pos.z + cos(y) * d); b.yaw = y + Math.PI / 2; }
      if (!b.st || b.kind !== 'snow' && b.kind !== 'npc' || used > 15) continue; const d = c.distanceTo(b.pos); if (d > 32) continue; const y = b.pos.y + b.h;
      if (b.st === 'parade') { const w = b.yaw + (b.look || 0), r = b.tiers ? headOf(b).r : .2; mark('glow', b.pos.x + sin(w) * (r + .25), y - r, b.pos.z + cos(w) * (r + .25), 1.5 + sin(P.T * 6 + b.id) * .12); }
      const k = ICON[b.st]; if (k && !(b.bubT > P.T) && d < 24 && used < 14) { const f = (P.T * .8 + b.id * .37) % 1; if (k === 'sweat') mark(k, b.pos.x + .35, y - .1 - f * .35, b.pos.z, .26 * (1 - f * .4)); else mark(k, b.pos.x + (k === 'note' ? sin(P.T * 3 + b.id) * .25 : 0), y + .3 + (k === 'note' || k === 'heart' ? f * .35 : abs(sin(P.T * 6)) * .06), b.pos.z, k === 'ex' || k === 'q' ? .42 : .32); }
    }
    for (let i = used; i < marks.length; i++) marks[i].visible = false; P.santa.on = !!s; if (s) { P.santa.x = s.pos.x; P.santa.z = s.pos.z; }
  },
  pack: () => ({ m: P.bodies.flatMap(b => { const s = b.tiers ? STS.indexOf(b.st) + 1 : 0, q = b.tiers ? SUBS.indexOf(subOf(b)) + 1 : 0; return s || q ? [b.id, s * 4 + q] : []; }).slice(0, 44), e: D.cur, t: +D.t.toFixed(1), n: Math.round(D.next), s: V_.ph, st: +V_.t.toFixed(1), sn: Math.round(V_.next), g: V_.gifts, o: V_.todo | 0, l: landAt }),
  unpack(j) { if (!j) return; if (Array.isArray(j.m)) { const m = new Map(); for (let i = 0; i + 1 < j.m.length && i < 60; i += 2) m.set(j.m[i], j.m[i + 1] | 0); for (const b of P.bodies) if (b.tiers) { const v = m.get(b.id) || 0; b.st = STS[(v >> 2) - 1] || ''; b.subI = v & 3; } } const num = (v, a, b, d) => Number.isFinite(v) ? clamp(v, a, b) : d; D.cur = D.current = typeof j.e === 'string' && Object.hasOwn(EV, j.e) ? j.e : null; D.run = null; D.t = num(j.t, 0, 99, 0); D.next = num(j.n, 0, 200, 60); V_.ph = ['in', 'work', 'back', 'out'].includes(j.s) ? j.s : ''; V_.t = num(j.st, 0, 99, 0); V_.next = num(j.sn, -9, 300, 170); V_.gifts = num(j.g, 0, 3, 0); V_.todo = num(j.o, 0, 9, 3); if (Array.isArray(j.l)) landAt = [num(j.l[0], -50, 50, 22), num(j.l[1], -50, 50, 24)]; }
});
P.callSanta = comeSanta; // 시험용이자, 다른 파일이 부르고 싶을 때
}
