'use strict';
// 같이 놀기: 아티팩트의 room 기능으로 지금 페이지를 연 사람들을 잇는다. 따로 켤 서버가 없다.
// 한 명(주인)의 브라우저만 눈밭을 계산해 15Hz 로 알리고, 나머지(손님)는 손놀림만 보내고 받은 대로 그린다.
// 주인이 나가거나 창을 가리면 손님 하나가 지금까지 받은 눈밭을 그대로 이어받는다.
// 받은 값은 모두 남이 보낸 것이므로 숫자는 num() 으로 가두고, 글은 캔버스나 textContent 로만 쓴다.
const TINTS = ['#ee8f93', '#7fa8e0', '#8cc49a', '#f3c063', '#b79be0', '#ef9f6b', '#76c5c9', '#d98fc0'];
const PARTS = ['arms', 'eyes', 'nose', 'mouth', 'scarf', 'hat', 'buttons'], RST = ['fly', 'out', 'fix', 'back', 'leave'];
const BTNS = ['time2', 'blizzard', 'gust', 'fight', 'go', 'join', 'reset'], WIDE = ['time2', 'blizzard', 'gust', 'fight', 'reset'];
const num = (v, lo, hi, d = 0) => Number.isFinite(v) ? clamp(v, lo, hi) : d, int = (v, k = 1) => Math.round((v || 0) * k), list = v => Array.isArray(v) ? v : [];
const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
const ENC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', HALF = Math.ceil(N / 2);
// 눈 높이 한 칸을 글자 둘로(0.05px 단위)
const packH = a => a.map(v => { const n = clamp(int(v, 20), 0, 4095); return ENC[n >> 6] + ENC[n & 63]; }).join('');
const readH = (s, at) => { for (let i = 0; i * 2 + 1 < s.length && at + i < N; i++) { const n = ENC.indexOf(s[i * 2]) * 64 + ENC.indexOf(s[i * 2 + 1]); if (n >= 0) h[at + i] = n / 20; } };
const packS = s => [s.id, int(s.x), int(s.y - GY), int(s.vx), int(s.tilt, 100), int(s.flip, 100),
  (s.dir > 0) | (s.air && 2) | (s.ski && 4) | (s.walk && 8) | (s.auto?.carry && 16) | (s.hide && 32) | ((s.dz > 0) && 64) | (((s.key || s.auto) && 128) || 0) | (s.auto?.st === 'top' && 256), int(s.sq, 10),
  ...s.balls.flatMap(b => [int(b.r, 10), int(b.rot, 50), PARTS.reduce((m, k, i) => m | (b.acc[k] ? 1 << i : 0), 0), int(b.dmg, 20), int(b.cap, 4), int(b.k, 10), int(b.ox), int(b.oy), int(b.full, 10)])];
function readS(a) {
  const f = a[6] | 0, balls = [];
  for (let i = 8; i + 8 < a.length && balls.length < 15; i += 9) balls.push({ r: num(a[i], 50, 900, 200) / 10, rot: num(a[i + 1], -1e7, 1e7) / 50, acc: Object.fromEntries(PARTS.filter((_, j) => a[i + 2] >> j & 1).map(k => [k, 1])), dmg: num(a[i + 3], 0, 40) / 20, cap: num(a[i + 4], 0, 60) / 4, k: num(a[i + 5], 0, 90) / 10, ox: num(a[i + 6], -3000, 3000), oy: num(a[i + 7], -3000, 3000), full: num(a[i + 8], 0, 900) / 10 });
  return balls.length && { id: num(a[0], 0, 1e9), x: num(a[1], 0, W), y: num(a[2], -3000, 300), vx: num(a[3], -1500, 1500), tilt: num(a[4], -999, 999) / 100, flip: num(a[5], -999, 999) / 100, dir: f & 1 ? 1 : -1, air: !!(f & 2), ski: !!(f & 4), walk: !!(f & 8), hide: !!(f & 32), dz: f & 64 ? .3 : 0, key: f & 128 ? 1 : 0, auto: f & 16 ? { st: 'climb', carry: true } : f & 256 ? { st: 'top' } : null, sq: num(a[7], 0, 200) / 10, balls };
}

async function connect() {
  const room = await window.claude?.use?.('room').catch(() => null); if (!room) return;
  let nick = ''; try { nick = localStorage.getItem('snownick') || ''; } catch {}
  const crowd = new Map(), t0 = Date.now(), bytes = new TextEncoder();
  let host = false, lead = null, epoch = 0, seen = 0, who = null, wide = false, dead = false;
  let out = [], outN = 0, log = [], logN = 0, lastLog = -1, lastV = -1, ver = 0, turn = 0, from = 0, tick = 0, fx = [], sent = '', beat = 0, framed = 0, match = null, cd = 0, hudOn = false, visiting = false, lastRank = null;
  Object.assign(me, { id: '', n: nick || ['멍한 루돌프', '졸린 펭귄', '배고픈 당근', '느긋한 곰', '엉뚱한 토끼', '추운 고구마'][Math.floor(R(6))], c: -1, z: false, hp: 0, score: 0, back: 0 });
  const awake = () => !mini && !document.hidden, all = () => [me, ...crowd.values()], fresh = p => Date.now() - p.at < 4000, able = p => fresh(p) && !p.z;
  const note = (k, to, ...v) => { log.push([++logN, k, to, ...v, Date.now()]); if (log.length > 8) log.shift(); };
  const ev = (...v) => { out.push([++outN, ...v, Date.now()]); if (out.length > 14) out.shift(); push(); };
  const fresher = (l, ms) => l.filter(e => Date.now() - e.at(-1) < ms);
  const mine = () => match && stacks.find(s => s.pid === me.id);
  const slide01 = id => clamp(+$(id).value || 0, -100, 100);

  // --- 내 손 알리기 ---
  function push() {
    if (dead) return;
    out = fresher(out, 3000); me.z = !awake(); const s = mine();
    const q = { n: me.n, c: me.c, z: me.z ? 1 : 0, h: host ? epoch : 0, b: beat, p: [int(ptr.x), int(ptr.y - GY), ptr.down && !mini && !ptr.mode ? 1 : 0], k: (keys.ArrowLeft ? 1 : 0) | (keys.ArrowRight ? 2 : 0) | (keys[' '] ? 4 : 0), i: sel?.id || 0, e: host ? [] : out, f: s && !host ? [s.id, int(s.x), int(s.y - GY), int(s.vx), (s.dir > 0 ? 1 : 0) | (s.air ? 2 : 0)] : null };
    if (!host) q.w = null;
    const j = JSON.stringify(q); if (j === sent) return; sent = j; room.presence(q).catch(() => {});
  }
  // --- 주인: 눈밭 전체를 4KB 안에 나눠 담아 알리기 ---
  function shout() {
    turn++; log = fresher(log, 2500);
    const w = { v: ++ver, t: [int(T, 20), int(tod, 1e4), int(wind, 100), int(mt, 1000), slide01('snow'), slide01('wind'), blz > 0 ? 1 : 0, int(tree.shake, 20), tree.mode], d: stacks.map(s => s.id), l: log,
      a: santa ? [int(santa.x), int(santa.y - GY)] : 0, g: gift ? [int(gift.x), int(gift.y - GY)] : 0, r: rescue && rescue.px !== undefined ? [int(rescue.px), int(rescue.py - GY), int(rescue.rot, 100), RST.indexOf(rescue.st), int(rescue.mx), rescue.side] : 0,
      o: players.filter(p => p.held).map(p => [p.id, p.held.id]), i: items.slice(-10).map(o => [PARTS.indexOf(o.k), int(o.x), int(o.y - GY), int(o.rot, 10), int(o.r), int(o.t, 10)]) };
    if (match) { w.m = int(match.t, 10); w.f = players.filter(p => p.in).map(p => [stacks.find(s => s.pid === p.id)?.id || 0, p.id, p.hp, p.score]); }
    const k = [0, 1, 2, 0, 1, 3][turn % 6];
    if (k < 2) w.h = [k, packH(k ? h.slice(HALF) : h.slice(0, HALF))];
    else if (k === 2) { w.R = roof.d.map(v => int(v)); w.L = tree.load.map(v => int(v, 20)); w.P = puddles.map(p => [int(p.x), int(p.w)]); }
    else w.O = ornaments.map(o => [int(o.x), int(o.y), LIGHTS.indexOf(o.c)]);
    fx = fx.sort(() => R() - .5).slice(0, 24); w.x = fx.map(f => [int(f.x), int(f.y - GY), int(f.vx), int(f.vy), int(f.s), f.c === 'water' ? 1 : f.c ? 2 : 0]); fx = [];
    let left = 3500 - bytes.encode(JSON.stringify(w)).length; if (left < 700) { left += JSON.stringify(w.x).length; w.x = []; }
    w.s = []; const n = stacks.length; let q = 0;
    for (; q < n; q++) { const a = packS(stacks[(from + q) % n]); left -= JSON.stringify(a).length + 1; if (left < 0 && q) break; w.s.push(a); }
    from = n ? (from + q) % n : 0; // 다 못 담으면 다음번에 이어서
    room.presence({ w }).catch(() => {});
  }
  // --- 손님: 받은 눈밭 그리기 준비 ---
  function apply(w) {
    if (!w || w.v === lastV) return; const first = lastV < 0; lastV = w.v;
    if (first && !lead.known) { lead.known = true; visiting = true; stacks = []; items = []; flakes = []; santa = gift = rescue = held = sel = follow = null; say(`${lead.n}님의 눈밭에 들어왔어요`); }
    const t = list(w.t), nt = num(t[0], 0, 1e12) / 20; T = Math.abs(nt - T) > .5 ? nt : T + (nt - T) * .1;
    tod = num(t[1], 0, 9999) / 1e4; wind = num(t[2], -140, 140) / 100; blz = t[6] ? 1 : 0; heat = blz ? 0 : heatAt(tod); tree.shake = num(t[7], 0, 20) / 20; tree.mode = num(t[8], 0, 2) | 0;
    const m2 = num(t[3], 0, 1000) / 1000; if (m2 !== mt) { mt = m2; shape(); }
    if (T - (net.slid ?? -9) > 1) { $('snow').value = num(t[4], 0, 100); $('wind').value = num(t[5], -100, 100); }
    $('time2').textContent = tod < .5 ? '밤으로' : '아침으로';
    if (Array.isArray(w.h)) readH(str(w.h[1], N * 2), w.h[0] ? HALF : 0);
    if (w.R) roof.d = roof.d.map((v, i) => num(w.R[i], 0, 60, v)); if (w.L) tree.load = tree.load.map((v, i) => num(w.L[i], 0, 40) / 20);
    if (w.P) puddles = list(w.P).slice(0, 40).map(p => ({ x: num(p[0], 0, W), w: num(p[1], 0, 70) }));
    if (w.O) ornaments = list(w.O).slice(0, 60).map(o => ({ x: num(o[0], -W, W), y: num(o[1], -900, 100), c: LIGHTS[o[2]] || LIGHTS[0] }));
    santa = w.a ? { x: num(w.a[0], -999, 9999), y: GY + num(w.a[1], -3000, 0) } : null; gift = w.g ? { x: num(w.g[0], 0, W), y: GY + num(w.g[1], -3000, 100) } : null;
    rescue = w.r ? { px: num(w.r[0], -3000, 9000), py: GY + num(w.r[1], -3000, 300), rot: num(w.r[2], -100, 100) / 100, st: RST[w.r[3]] || 'fly', mx: num(w.r[4], 0, W), side: w.r[5] > 0 ? 1 : -1, parts: [] } : null;
    items = list(w.i).slice(0, 10).filter(o => PARTS[o[0]]).map(o => ({ k: PARTS[o[0]], x: num(o[1], -99, W + 99), y: GY + num(o[2], -3000, 300), rot: num(o[3], -1e6, 1e6) / 10, r: num(o[4], 5, 90, 20), t: num(o[5], 0, 200, 50) / 10 }));
    for (const f of list(w.x).slice(0, 24)) flakes.push({ x: num(f[0], 0, W), y: GY + num(f[1], -3000, 300), vx: num(f[2], -900, 900), vy: num(f[3], -900, 900), s: num(f[4], 1, 12, 3), m: 0, k: 2, c: [undefined, 'water', '#ffd97a'][f[5]] });
    // 눈싸움
    const fs = new Map(list(w.f).slice(0, 12).map(f => [f[1], f])); match = w.m ? { t: num(w.m, 0, 999) / 10 } : null;
    for (const p of all()) { const f = fs.get(p.id); p.in = !!f; p.sid = f ? f[0] : 0; p.hp = f ? num(f[2], 0, 9) : 0; p.score = f ? num(f[3], 0, 999) : 0; }
    // 눈덩이: 있던 것은 지금 모습에서 새 모습으로 부드럽게 옮긴다
    const live = new Set(list(w.d)); stacks = stacks.filter(s => live.has(s.id));
    for (const a of list(w.s).slice(0, 60)) {
      const n = readS(list(a)); if (!n) continue; const rot = n.balls.map(b => b.rot); let o = stacks.find(s => s.id === n.id);
      if (!o) { n.y += GY; o = Object.assign(mk(n.x, n.y, n.balls), n); }
      else if (o.mine || (o === held && ptr.down)) { const k = o.balls.length === n.balls.length ? o.balls : n.balls; if (k !== o.balls || o === held) o.balls.splice(0, 99, ...n.balls); if (n.dz) o.dz = n.dz; continue; }
      else { const p = { x: o.x, y: o.y - GY, tilt: o.tilt, flip: o.flip, rot: o.balls.map(b => b.rot) }; Object.assign(o, n); o.x = p.x; o.y = p.y + GY; o.tilt = p.tilt; o.flip = p.flip; o.a = p; o.z = { x: n.x, y: n.y, tilt: n.tilt, flip: n.flip, rot }; o.u = 0; }
      uid = Math.max(uid, n.id);
    }
    for (const s of stacks) { const p = all().find(p => p.sid === s.id); s.pid = p ? p.id : undefined; s.mine = p === me; }
    for (const [id, sid] of list(w.o).map(list)) if (id === me.id && ptr.down) { const s = stacks.find(s => s.id === sid); if (s && s !== held) { held = sel = s; s.gx = ptr.x - s.x; s.gy = ptr.y - s.y; s.a = null; } }
    if (sel && !live.has(sel.id)) sel = stacks.find(s => doll(s) && Math.abs(s.x - sel.x) < 60) || null; if (held && !live.has(held.id)) held = null;
    for (const e of list(w.l).map(list)) if (e[0] > lastLog) {
      if (first) continue; const [, k, to, a, b, c] = e; if (to && to !== me.id) continue;
      if (k === 'm') say(str(a, 80)); else if (k === 'b') { const s = stacks.find(s => s.id === a); if (s) { s.bub = str(b, 40); s.bubT = T + num(c, 0, 6); } } else if (k === 'f') follow = stacks.find(s => s.id === a) || null; else if (k === 'r') ranks(list(a));
    }
    lastLog = Math.max(first ? -1 : lastLog, ...list(w.l).map(e => num(e?.[0], 0, 1e9)), 0);
  }
  function glide(dt) {
    for (const s of stacks) if (s.a && !s.mine && s !== held) {
      s.u = Math.min(1, s.u + dt / .085); const { a, z, u } = s, L = (p, q, far) => Math.abs(q - p) > far ? q : p + (q - p) * u;
      s.x = L(a.x, z.x, 300); s.y = GY + L(a.y, z.y, 300); s.tilt = L(a.tilt, z.tilt, 2); s.flip = L(a.flip, z.flip, 3); s.balls.forEach((b, i) => { b.rot = L(a.rot[i] ?? z.rot[i], z.rot[i], 3); });
    }
    const n = snowAmt() * 170 / 760 * dt * (VW + 160); // 내리는 눈은 각자 화면에서 만든다
    for (let k = Math.floor(n) + (R() < n % 1); k > 0 && flakes.length < 3000; k--) flakes.push({ x: cam + R(VW + 80, -80), y: -10, vx: wind * 200, vy: 60, m: 0, s: R(3.4, 1.2), k: R() < .4 ? 1 : 0 });
    if (ptr.down && tool === 'pour' && !ptr.mode) for (let i = 0; i < 7; i++) flakes.push({ x: ptr.x + R(16, -16), y: ptr.y, vx: R(30, -30), vy: 60, m: 0, s: R(5, 2), k: 2 });
    for (const f of flakes) drift(f, dt);
    flakes = flakes.filter(f => f.x > cam - 200 && f.x < cam + VW + 200 && !(f.vy > 0 && f.y >= surf(f.x)));
  }

  // --- 주인: 친구 손으로 눈밭 만지기 ---
  function as(p, f) {
    const keep = [follow, camTo, cam]; swap = { held, sel, tool, ptr }; ({ held, sel, tool, ptr } = p); who = p; follow = null;
    try { f(); } finally { const go = follow; Object.assign(p, { held, sel, tool }); ({ held, sel, tool, ptr } = swap); swap = who = null; [follow, camTo, cam] = keep; if (go) note('f', p.id, go.id); }
  }
  function obey(p, e) {
    const [, k, a, b, c] = e;
    if (k === 'd') { if (match || p.held) return; const x = num(a, 0, W), y = GY + num(b, -3000, 300); p.ptr = { x, sx: x, y, vx: 0, vy: 0, down: true, last: T }; if (TOOLS.some(t => t[0] === c)) p.tool = c; as(p, () => act(x, y)); }
    else if (k === 'u') as(p, () => { ptr.vx = num(a, -4000, 4000); ptr.vy = num(b, -4000, 4000); ptr.down = false; release(!!c); });
    else if (k === 'b') { if (BTNS.includes(a)) press(a, p); }
    else if (k === 'v') { $('snow').value = num(a, 0, 100); $('wind').value = num(b, -100, 100); }
    else if (k === 't') toss(p, num(a, 0, W), GY + num(b, -3000, 300));
    else if (k === 'g') tell(`${p.n}님 ${str(a, 12)} ${num(b, 0, 1e6) | 0}점!`);
  }
  const tell = t => { wide = true; say(t); wide = false; };
  let wipe = -9;
  function press(id, p) { // 누구든 누르면 모두의 눈밭에 듣는 버튼
    if (id === 'reset' && crowd.size && T - wipe > 4) { wipe = T; return p ? note('m', p.id, '모두의 눈밭이 지워져요. 한 번 더 누르면 새로 시작해요') : say('모두의 눈밭이 지워져요. 한 번 더 누르면 새로 시작해요'); }
    if (id === 'fight' && (match || players.filter(q => q === me ? awake() : able(q)).length > 1)) return begin(p || me);
    if (id === 'reset') match = null;
    if (!p) { wide = WIDE.includes(id); base[id](); wide = false; } else as(p, () => { base[id](); if (id === 'join' && sel) follow = sel; });
    if (p && WIDE.includes(id)) { const m = log.findLast(e => e[1] === 'm' && e[2] === p.id); if (m) { m[2] = 0; say(m[3]); } }
  }
  function read(p, q, at) { // 친구가 알린 손놀림
    p.n = str(q.n, 10) || '친구'; p.c = num(q.c, 0, 7) | 0; p.z = !!q.z; p.h = num(q.h, 0, 1e9) | 0; if (at !== p.u) { p.u = at; p.at = Date.now(); } /* 남의 시계는 믿지 않는다 */ seen = Math.max(seen, p.h); p.w = q.w;
    const a = list(q.p); p.x = num(a[0], 0, W); p.y = num(a[1], -3000, 300); p.keys = { ArrowLeft: q.k & 1, ArrowRight: q.k & 2, ' ': q.k & 4 }; p.f = list(q.f);
    const es = list(q.e).map(list).filter(e => Number.isFinite(e[0]) && e[0] > p.seq); if (es.length) p.seq = es.at(-1)[0];
    if (!host) return;
    for (const e of es.slice(0, 14)) obey(p, e);
    if (!match) { const s = stacks.find(s => s.id === q.i); if (s && !p.held) p.sel = s; }
    if (p.ptr.down) { if (a[2]) { p.ptr.x = p.ptr.sx = p.x; p.ptr.y = GY + p.y; } else as(p, () => { ptr.down = false; release(false); }); }
  }

  // --- 눈싸움 대결 ---
  const LIFE = 4;
  function begin(p) {
    if (match) return; fight = 0; match = { t: 63.5 }; for (const q of players) { q.held = null; q.ptr.down = false; Object.assign(q, { in: false, score: 0, back: 0 }); }
    tell(`${p.n}님이 눈싸움을 걸었어요! 준비…`);
  }
  function toss(p, x, y) {
    const s = match && match.t <= 60 && stacks.find(s => s.pid === p.id); if (!s || T - (p.shot ?? -9) < .28 || stacks.length > 90) return; p.shot = T;
    const c = centers(s).at(-1), far = Math.max(1, Math.hypot(x - c.x, y - c.y) / 900), dx = (x - c.x) / far, dy = (y - c.y) / far, tm = clamp(Math.hypot(dx, dy) / 850, .16, 1.1);
    s.dir = Math.sign(dx) || 1; s.sq = 3; const n = mk(c.x + s.dir * 12, c.y, [ball(10)]); n.vx = dx / tm; n.vy = dy / tm - G * tm / 2; n.shot = true; n.from = p.id;
  }
  function hit(b, t, i) { // 눈뭉치 b 가 선수 t 의 i단에 맞았다. 머리는 두 배
    const p = players.find(p => p.id === t.pid), q = players.find(q => q.id === b.from), head = i === t.balls.length - 1, c = centers(b)[0]; puff(c.x, c.y, 16, 4, 240); drop(b);
    if (!p || T < (t.safe || 0)) return; const v = head ? 2 : 1; p.hp -= v; if (q) q.score += v; t.dz = .8; t.sq = 7; t.balls[i].dmg = Math.min(.95, t.balls[i].dmg + .4); bub(t, head ? '내 머리!' : ['앗 차가!', '아야!', '꽁!'][Math.floor(R(3))], .8);
    if (p.hp > 0) return; if (q) q.score += 3; const cs = centers(t);
    cs.forEach((c, j) => { puff(c.x, c.y, 24, t.balls[j].r, 260); for (const k of ['hat', 'nose']) if (t.balls[j].acc[k]) debris(k, c, b.vx); }); drop(t); p.back = 2; tell(q ? `${q.n}님이 ${p.n}님을 눈가루로 만들었어요!` : `${p.n}님 퍼석!`);
  }
  function referee(dt) {
    for (const s of stacks) if (s.pid && (!match || !players.some(p => p.id === s.pid && (p === me ? awake() : able(p))))) { const c = centers(s)[1] || s; puff(c.x, c.y, 20, 4, 180); drop(s); }
    if (!match) return; const was = Math.ceil(match.t); match.t -= dt; const now = Math.ceil(match.t);
    if (was !== now && now >= 60 && now < 63) tell(now > 60 ? String(now - 60) : '던져!');
    if (match.t <= 0) { const l = players.filter(p => p.in).sort((a, b) => b.score - a.score).map(p => [p.n, p.score]); match = null; for (const p of players) p.in = false; note('r', 0, l); ranks(l); return; }
    for (const p of players) {
      if (p === me ? !awake() : !able(p)) { p.in = false; continue; }
      p.in = true; let s = stacks.find(s => s.pid === p.id);
      if (!s && (p.back -= dt) <= 0) {
        const i = players.indexOf(p), x = p.last ? R(1250, 280) : 330 + i * 820 / Math.max(1, players.length - 1); p.last = 1;
        s = mk(x, groundAt(x, 38) - 60, [ball(38), ball(29), ball(22)]); dress(s); s.pid = p.id; s.far = p !== me; s.safe = T + 1.5; s.dir = x < 740 ? 1 : -1; p.hp = LIFE; p.sel = s; p.f = [];
      }
    }
  }
  function ranks(l) {
    if (mini) return; $('ranks').replaceChildren(...l.slice(0, 12).map(([n, s]) => { const e = document.createElement('li'); e.textContent = `${str(n, 10)} ${num(s, 0, 999)}점`; return e; }));
    for (const k in keys) delete keys[k]; if (!$('rank').open) $('rank').showModal();
  }
  function hud() {
    if (mini) { hudOn = false; $('pad').hidden = true; return; }
    if (!match) { if (hudOn) { hudOn = false; $('hud').hidden = $('pad').hidden = true; $('quit').hidden = false; document.querySelector('h1').hidden = false; follow = null; } return; }
    if (!hudOn) { hudOn = true; $('hud').hidden = false; $('quit').hidden = document.querySelector('h1').hidden = true; $('pad').hidden = !matchMedia('(pointer:coarse)').matches; say(matchMedia('(pointer:coarse)').matches ? '화면을 눌러 던지고, 아래 버튼으로 움직여요' : '눌러서 던지고, 방향키와 스페이스로 피해요'); }
    $('score').textContent = me.score + '점'; $('life').textContent = '♥'.repeat(Math.max(0, me.hp)); $('time').textContent = Math.min(60, Math.ceil(match.t)) + '초';
  }

  // --- 누가 눈밭을 맡을까 ---
  function lead_() {
    const now = Date.now(), cl = [...crowd.values()].filter(p => p.h && fresh(p)).sort((a, b) => b.h - a.h || (a.id < b.id ? -1 : 1))[0], up = [...crowd.values()].filter(able);
    if (host) {
      if (cl && (cl.h > epoch || (cl.h === epoch && cl.id < me.id))) return guest(cl);
      if (!awake() && up.some(p => now - p.since > 3000 && p.since)) { host = false; lead = null; push(); room.presence({ w: null }).catch(() => {}); } // 자리를 비우니 넘긴다
      return;
    }
    if (cl) { if (lead !== cl) guest(cl); return; }
    if (now - t0 < 2500 || !awake() || up.some(p => p.id < me.id)) return;
    const took = !!lead; host = true; lead = null; epoch = Math.max(seen, epoch) + 1; players = all(); santa = gift = rescue = null; rescueQ = []; fight = 0; blz = blz ? 5 : 0; next = 8; fx = []; wind = clamp(wind, -1, 1);
    for (const s of [...stacks]) { if (s.pid && match) { s.far = s.pid !== me.id; s.a = null; s.mine = false; s.cool = 0; s.air = false; continue; } // 대결은 점수와 하트 그대로 이어진다
      if (s.pid || (s.balls.length === 1 && s.balls[0].r < 11)) { drop(s); continue; } if (s.auto) s.ski = false; Object.assign(s, { auto: null, hide: false, a: null, mine: false, cool: 0, wait: 0, lean: 0, lv: 0, hit: 0, flipT: 0 }); }
    for (const p of crowd.values()) { p.held = null; p.ptr.down = false; }
    if (took || visiting) say('눈밭을 이어받았어요. 계속 놀아요'); push();
  }
  function guest(p) { host = false; lead = p; lastV = lastLog = -1; players = [me]; held = null; if (!visiting) save(); push(); }

  function faces() {
    $('friends').hidden = false; $('line').textContent = room.connected?.() === false ? '지금은 친구와 이어져 있지 않아요. 혼자 노는 중이에요.' : crowd.size ? `${crowd.size + 1}명이 함께 놀고 있어요.` : '이어질 준비가 됐어요. 아직 혼자예요.'; $('friends').textContent = crowd.size ? `친구 ${crowd.size}명` : '친구 부르기';
    if ($('crew').open) $('who').replaceChildren(...all().map(p => { const e = document.createElement('li'); e.textContent = p.n + (p === me ? ' (나)' : p.z ? ' (잠깐 자리 비움)' : ''); e.style.color = TINTS[p.c] || ''; return e; }));
  }
  const fail = () => { if (dead) return; dead = true; const v = visiting; net = null; players = [me]; match = null; hudOn && ($('hud').hidden = $('pad').hidden = true); document.querySelector('h1').hidden = !!mini; if (v) { start(); load(); say('연결이 끊겨 내 눈밭으로 돌아왔어요'); } for (const b of BTNS) $(b).onclick = base[b]; $('friends').textContent = '친구 부르기'; $('who').replaceChildren(); $('line').textContent = '지금은 친구와 이어질 수 없어요. 혼자 노는 중이에요.'; $('friends').hidden = false; $('friends').onclick = () => $('crew').showModal(); };
  room.onPeers(({ peers, joined, left }) => {
    for (const q of peers) {
      if (q.sameTab) { me.id = q.peer; continue; } if (q.kind !== 'viewer') continue;
      let p = crowd.get(q.peer);
      if (!p) { if (crowd.size >= 11) continue; p = { id: q.peer, seq: 0, since: Date.now(), held: null, sel: null, tool: 'hand', ptr: { x: 0, y: 0, sx: 0, vx: 0, vy: 0, down: false }, keys: {}, hp: 0, score: 0, back: 0, f: [], x: 0, y: -999 }; crowd.set(q.peer, p); if (host) players = all(); }
      try { read(p, q.presence, q.updatedAt); } catch (e) { console.warn('친구 신호를 읽지 못했어요', e); }
    }
    for (const q of left) { const p = crowd.get(q.peer); if (!p) continue; crowd.delete(q.peer); if (host) { if (p.held) p.held.vy = 0; players = all(); } if (p.hi) say(`${p.n}님이 나갔어요`); if (lead === p) lead_(); }
    if (me.id && (me.c < 0 || (crowd.size < TINTS.length && [...crowd.values()].some(p => p.c === me.c && p.id < me.id)))) { // 색이 겹치면 한쪽이 바꾼다
      const used = new Set([...crowd.values()].map(p => p.c)); me.c = Math.max(0, TINTS.findIndex((_, i) => !used.has(i))); }
    for (const p of crowd.values()) if (!p.hi && p.n && p.h !== undefined && p.at && peers.some(q => q.peer === p.id && q.presence.n)) { p.hi = true; if (Date.now() - t0 > 4000) say(`${p.n}님이 놀러 왔어요!`); }
    if (lead && !mini && !host) try { apply(lead.w); } catch (e) { console.warn('눈밭을 읽지 못했어요', e); }
    faces();
  }, fail);

  room.onConnection?.(faces, () => {});
  // 버튼과 막대: 손님이면 주인에게 부탁한다
  const base = Object.fromEntries(BTNS.map(id => [id, $(id).onclick]));
  for (const id of BTNS) $(id).onclick = () => lead ? ev('b', id) : press(id);
  for (const id of ['snow', 'wind']) $(id).addEventListener('input', () => { if (lead && net) { net.slid = T; ev('v', +$('snow').value, +$('wind').value); } });
  $('friends').onclick = () => { $('nick').value = me.n; $('crew').showModal(); faces(); };
  $('nick').oninput = () => { me.n = $('nick').value.trim().slice(0, 10) || '친구'; try { localStorage.setItem('snownick', me.n); } catch {} faces(); };
  $('crewok').onclick = () => $('crew').close(); $('rankok').onclick = () => $('rank').close(); $('rematch').onclick = () => { $('rank').close(); $('fight').click(); };
  for (const b of $('pad').children) { const k = b.dataset.k, off = () => { delete keys[k]; }; b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); keys[k] = 1; }; b.onpointerup = b.onpointercancel = off; }

  net = {
    get visiting() { return visiting; },
    say(t) { if (!host) return false; if (who) { note('m', who.id, t); return true; } if (wide) note('m', 0, t); return false; },
    bub(s, t, d) { if (host) note('b', 0, s.id, t, d); },
    tint: s => s.pid && TINTS[all().find(p => p.id === s.pid)?.c],
    press(x, y) {
      if (match) { const s = mine(); if (s) { if (lead) { if (T - cd > .28) { cd = T; s.sq = 3; s.dir = Math.sign(x - s.x) || 1; ev('t', int(x), int(y - GY)); } } else toss(me, x, y); } return true; }
      if (!lead) return act(x, y);
      const f = find(x, y), k = treeHit(x, y); if (!f && tool !== 'pour' && !(tool === 'hand' && y > surf(x) - 8) && !(k >= 0 && (tool === 'hand' || tool === 'orna'))) return false;
      if (f) sel = f[0]; if (tool === 'hand') cv.style.cursor = 'grabbing'; ev('d', int(x), int(y - GY), tool); return true;
    },
    release(quick) { if (!lead) return release(quick); if (match) return; ev('u', int(ptr.vx), int(ptr.vy), quick ? 1 : 0); if (held) held.a = null; held = null; if (tool === 'hand') cv.style.cursor = 'grab'; },
    hit,
    far(s, dt) { const p = players.find(p => p.id === s.pid); if (p?.f[0] !== s.id) return; const x = num(p.f[1], 20, W - 20, s.x), y = GY + num(p.f[2], -3000, 300); s.x += (x - s.x) * .35; s.y += (y - s.y) * .35; s.vx = num(p.f[3], -900, 900); s.dir = p.f[4] & 1 ? 1 : -1; s.air = !!(p.f[4] & 2); s.key = Math.abs(s.vx) > 30 ? 1 : 0; },
    brag(name, s) { if (!crowd.size) return; if (lead) ev('g', name, s); else tell(`${me.n}님 ${name} ${s}점!`); },
    step(dt) {
      framed = Date.now(); const s = mine(); if (s) { sel = s; follow = s; }
      if (lead) {
        T += dt; windX += wind * dt; if (match) match.t -= dt;
        if (held && ptr.down) stepStack(held, dt); if (s) { stepStack(s, dt); }
        glide(dt); stepCam(); if (++tick % 2 === 0) push();
      } else {
        wide = true; step(dt); if (host) { referee(dt); for (const f of flakes) if (f.k === 2 && !f.n) { f.n = 1; if (fx.length < 300) fx.push(f); } } wide = false;
        if (host && ++tick % 4 === 0 && crowd.size) { push(); shout(); }
      }
      if (tick % 6 === 0) hud();
    },
    draw() { // 친구 장갑, 선수 이름과 하트
      g.textAlign = 'center'; g.lineJoin = 'round'; const tag = (t, x, y, c, z = 17) => { g.font = `${z}px Jua, sans-serif`; g.lineWidth = 5; g.strokeStyle = '#4d4a78'; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); };
      if (match) { for (const p of all()) { const s = stacks.find(s => s.pid === p.id); if (!s || !inView(s.x)) continue; const c = centers(s).at(-1), y = c.y - c.r * 1.9 - (s.bubT > T ? 44 : 8); tag(p.n, c.x, y - 18, TINTS[p.c] || '#fff'); tag('♥'.repeat(Math.max(0, p.hp)), c.x, y, '#ff8a92', 15); } return; }
      for (const p of crowd.values()) if (!p.z && p.x > 0 && p.y > -990 && inView(p.x, 40)) {
        const y = GY + p.y, c = TINTS[p.c]; g.save(); g.translate(p.x, y); g.rotate(-.25); g.beginPath(); g.ellipse(9, 3, 5, 8, .7, 0, TAU); fill(g, c, 3); g.beginPath(); g.roundRect(-10, -12, 18, 24, 9); fill(g, c, 3); g.beginPath(); g.roundRect(-10, 8, 18, 8, 3); fill(g, '#fff', 3); g.restore(); tag(p.n, p.x, y + 34, c, 15);
      }
    },
    map(x, k) {
      if (match) { [...all()].filter(p => p.in).sort((a, b) => b.score - a.score).slice(0, 6).forEach((p, i) => { g.textAlign = 'right'; g.font = '18px Jua, sans-serif'; g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = '#4d4a78'; const t = `${p.n} ${p.score}`; g.strokeText(t, VW - 16, 98 + i * 24); g.fillStyle = TINTS[p.c] || '#fff'; g.fillText(t, VW - 16, 98 + i * 24); }); return; }
      for (const p of crowd.values()) if (!p.z && p.x > 0 && p.y > -990) circ(x + p.x * k, 20, 3.5, TINTS[p.c]);
    },
    get peek() { return { host, lead: lead?.id, me: me.id, epoch, crowd: crowd.size, match, visiting }; }
  };
  setInterval(() => { beat++; lead_(); if (Date.now() - framed > 600 && host && crowd.size) shout(); push(); hud(); }, 500);
  document.addEventListener('visibilitychange', () => { push(); lead_(); }); push(); faces();
}
connect();
