'use strict';
// 큰 놀이 기구: 썰매장과 오르막 담요, 쿵 시소, 사람 대포, 점프대 심사, 데굴데굴 볼링, 종탑과 눈사태, 구멍, 큰 바람개비
// 계산은 주인만 한다. 안에 갇힌 아이를 붙들기, 담요와 바람에 밀리기는 그 아이를 맡은 브라우저가 S 를 보고 한다
{
  const WOOD = '#b98a66', BARK = '#8d6a55', CREAM = '#fff3e2', RED = '#d9696b', BLUE = '#7fa8e0', SUN = '#f3c063', INK = '#45416a', PLUM = '#6d679f', GREEN = '#8cc49a', H = Math.PI / 2;
  const S = { sl: .3, sw: 0, sk: 1, skV: 0, skT: 0, aim: 0, fuse: 0, load: [], pins: [0, 0, 0, 0, 0, 0], pinT: 0, bell: 0, bellV: 0, fan: 0, tun: [], cards: [0, 0, 0], cardT: 0 };
  const G = (x, z) => ground(x, z) + .45, mine = b => P.host ? !b.remote : b === P.me, sq = (b, x, z) => Math.hypot(b.pos.x - x, b.pos.z - z), notice = (type, x, z, r, by) => P.emit('notice', { type, x, z, r, by });
  const isKid = b => b.kind === 'kid', room = n => P.bodies.length + n < 62, idOf = b => isKid(b) ? b.id : b.lastBy ?? b.by, kidOf = id => P.players.find(k => k.id === id);

  // --- 한 덩어리로 합칠 나무 부품들 ---
  const W = [], LAMPS = [], SIGNS = [], e0 = new THREE.Euler(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), va = new V();
  const beam = (a, b, r, c) => { va.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = va.length(); e0.setFromQuaternion(qa.setFromUnitVectors(UP, va.normalize())); return ['cyl', [r, r * 1.08, l, 7], c, a.map((v, i) => (v + b[i]) / 2), [e0.x, e0.y, e0.z]]; };
  const unit = (l, r, y, z = 0) => l.map(([k, a, c, p = [0, 0, 0], t, s = 1]) => [k, a, c, [p[0] * r, p[1] * r + y, p[2] * r + z], t, typeof s === 'number' ? s * r : s.map(v => v * r)]);
  const place = (l, x, y, z, yaw = 0) => { qb.setFromAxisAngle(UP, yaw); for (const [k, a, c, p = [0, 0, 0], r = [0, 0, 0], s] of l) { va.set(...p).applyQuaternion(qb); e0.set(...r); e0.setFromQuaternion(qa.setFromEuler(e0).premultiply(qb)); W.push([k, a, c, [x + va.x, y + va.y, z + va.z], [e0.x, e0.y, e0.z], s]); } };
  const sign = (text, sub, x, z, yaw, up = 1.35) => { const y = ground(x, z); SIGNS.push([text, sub, x, y + up, z, yaw]); place([['cyl', [.06, .07, up + .1, 7], BARK, [-.5, up / 2, -.07], [0, 0, .04]], ['cyl', [.06, .07, up, 7], BARK, [.5, up / 2, -.07], [0, 0, -.03]], ['box', [1.72, .74, .08], WOOD, [0, up, -.05], [0, 0, .03]], ['box', [1.7, .1, .16], SNOWC, [.02, up + .39, -.05], [0, 0, .03]]], x, y, z, yaw); };
  const lamp = (x, z, h = 2.3) => { const y = ground(x, z); LAMPS.push([x, y + h, z]); place([['cyl', [.05, .08, h, 7], PLUM, [0, h / 2 - .1, 0], [0, 0, .03]], ['cone', [.26, .2, 8], RED, [0, h + .2, 0]], ['ball', [.1, 8], SNOWC, [0, h + .31, 0]]], x, y, z); };
  const flag = (x, z, c, h = 1.7) => place([['cyl', [.035, .045, h, 6], CREAM, [0, h / 2, 0]], ['cone', [.24, .6, 3], c, [.3, h - .2, 0], [0, 0, -H], [1, 1, .15]]], x, ground(x, z), z, rnd(.4, -.4));

  // --- 던지기와 나는 몸 지켜보기 ---
  const fling = (b, x, y, z, vx, vy, vz) => { if (isKid(b)) { P.warp(b, x, y, z); P.kick(b, vx, vy, vz); } else { b.pos.set(x, y, z); b.vel.set(vx, vy, vz); b.ground = false; b.cool = .3; } };
  let air = [];
  const fly = (b, tag) => { air = air.filter(f => f.b !== b); air.push({ b, tag, t: 0, x: b.pos.x, z: b.pos.z, y: b.pos.y, sled: !!b.ride }); };
  function stepAir(dt) {
    for (const f of [...air]) { const b = f.b, p = b.pos; f.t += dt; const gone = b.dead || b.held || f.t > 9; if (!gone && (f.t < .3 || !(b.ground && !b.remote) && p.y - heightAt(p.x, p.z) > .22)) continue; air.splice(air.indexOf(f), 1); if (!gone) landed(f, b, Math.hypot(p.x - f.x, p.z - f.z)); }
  }
  function landed(f, b, d) {
    const { x, y, z } = b.pos, icy = iceAt(x, z), k = isKid(b); if (f.tag === 'jump') judge(b, d, f);
    if (f.tag === 'fall') { if (f.y - y < 4) return; P.stick(b, 'longfall'); P.fx('dig', x, z, 1.2, .7); P.burst(x, y + .4, z, 34, 6, 0xf4f8ff, .16); P.sound('poof', x, z); P.form(b, 'head', 2.6); notice('fall', x, z, 16, b.id); return; }
    if (f.tag === 'jump' && !(k && d > 9 && !f.sled)) return;
    P.burst(x, y + .3, z, 18, 4); P.sound('thud', x, z); if (!k) return; if (b.form === 'ball' && f.tag !== 'jump') return;
    if (icy || f.tag !== 'jump' && Math.random() < .5) P.form(b, 'flop', 1.8); else { P.form(b, 'head', 2.4); P.stick(b, 'faceplant'); P.fx('dig', x, z, .7, .3); } notice('fall', x, z, 14, b.id);
  }
  P.FX.rFace = (id, a) => { const b = P.body(id); if (b && Number.isFinite(a)) b.yaw = a; };
  P.FX.rQuake = (x, z, k) => { P.shake = Math.max(P.shake || 0, clamp(+k || 0, 0, 1) * clamp(1.2 - Math.hypot(P.me.pos.x - x, P.me.pos.z - z) / 45, 0, 1)); };

  // === 1. 썰매장과 오르막 담요 ===
  const RACKS = [{ x: -10, z: -19.5, yaw: 0 }, { x: -3.6, z: -47, yaw: 0 }], BZ0 = -18.6, BZ1 = -43.6, BX = -6, BL = BZ0 - BZ1;
  const beltG = z => Math.max(ground(BX - .8, z), ground(BX, z), ground(BX + .8, z)), beltY = z => (beltG(z - 1) + beltG(z) + beltG(z + 1)) / 3 + .92 - .8 * Math.max(smooth(BZ0 - 1.8, BZ0, z), smooth(BZ1 + 1.6, BZ1, z));
  const belt = { t: 'box', x: BX, z: (BZ0 + BZ1) / 2, y: 0, hx: .7, hz: BL / 2, h: 16, yaw: 0, top: (x, z) => beltY((BZ0 + BZ1) / 2 + z) };
  function rackInit(r) {
    r.y = Math.max(...[[-1.7, -.9], [1.7, -.9], [-1.7, .9], [1.7, .9]].map(([a, b]) => ground(r.x + a, r.z + b))) + .62; P.col({ t: 'box', x: r.x, z: r.z, y: r.y - 1.4, hx: 1.75, hz: .95, h: 1.4, yaw: 0 });
    place([...[-1.3, -.45, .45, 1.3].map((x, i) => ['box', [.78, .12, 1.9], i % 2 ? WOOD : '#c79a74', [x, -.06, 0], [0, i * .02 - .03, 0]]), ...[-1.5, 1.5].flatMap(x => [['cyl', [.1, .1, 1.5, 7], BARK, [x, -.7, -.7]], ['cyl', [.1, .1, 1.5, 7], BARK, [x, -.7, .7]], beam([x, -.2, -.85], [x * .96, 1.25, -.95], .07, BARK)]), beam([-1.7, 1.02, -.93], [1.7, 1.1, -.93], .06, WOOD), ['ball', [.16, 8], SNOWC, [-1.45, 1.32, -.95]], ['ball', [.14, 8], SNOWC, [1.46, 1.3, -.95]]], r.x, r.y, r.z);
  }
  const sledsNear = r => P.bodies.filter(b => b.what === 'sled' && sq(b, r.x, r.z) < 2.6);
  let tick2 = 0;
  function tendSleds() { // 1초에 두 번. 버려진 썰매를 먼저 다시 쓴다
    const all = P.bodies.filter(b => b.what === 'sled'); let idle = [];
    for (const s of all) { const far = RACKS.every(r => sq(s, r.x, r.z) > 2.6); s.idle = !s.held && far && s.vel.lengthSq() < .5 && !P.players.some(k => sq(k, s.pos.x, s.pos.z) < 5) ? (s.idle || 0) + .5 : 0; if (s.idle > 7) idle.push(s); }
    for (const r of RACKS) { const l = sledsNear(r); if (l.length > 1) continue; const i = [-1.1, 0, 1.1].find(i => !l.some(s => Math.abs(s.pos.x - r.x - i) < .9)) ?? 0; let s = idle.shift(); if (s) P.burst(s.pos.x, s.pos.y + .3, s.pos.z, 8, 2); else if (all.length < 6) all.push(s = makeItem('sled', r.x, r.y, r.z)); else continue; s.pos.set(r.x + i, r.y + .25, r.z); s.vel.set(0, 0, 0); s.yaw = rnd(.12, -.12); s.idle = 0; P.burst(r.x + i, r.y + .3, r.z, 8, 2); }
    if (all.length > 6 && idle[0]) { P.burst(idle[0].pos.x, idle[0].pos.y + .3, idle[0].pos.z, 8, 2); drop(idle[0]); }
  }
  function tumble(k, nx, nz) { P.VERB.unride(k); P.kick(k, nx * 3, 5, nz * 3); P.form(k, 'head', 2.2); P.sound('bonk', k.pos.x, k.pos.z); P.stick(k, 'faceplant'); notice('crash', k.pos.x, k.pos.z, 18, k.id); }
  P.VERB.rCrash = (k, nx, nz) => { if (k.ride && Number.isFinite(nx + nz)) { tumble(k, clamp(nx, -1, 1), clamp(nz, -1, 1)); P.emit('crash', { kid: k, v: 8 }); } };
  P.on('crash', e => { if (P.host) { P.stick(e.kid, 'faceplant'); notice('crash', e.kid.pos.x, e.kid.pos.z, 18, e.kid.id); } });
  P.on('bump', e => {
    if (e.col) { if (!P.host && e.a === P.me && P.me.ride && e.v > 6.5) P.do('rCrash', e.nx, e.nz); return; }
    if (!P.host || !e.b) return;
    for (const [k, o] of [[e.a, e.b], [e.b, e.a]]) {
      if (o.ava && isKid(k) && e.v > 3) { P.form(k, 'lump', 4); P.burst(k.pos.x, k.pos.y + .8, k.pos.z, 20, 4); }
      if (!isKid(k) || o.dead || o.kind === 'item') continue; const d = va.set(k.vel.x, 0, k.vel.z).normalize(), dx = d.x, dz = d.z;
      if (k.ride && e.v > 5.5 && (o.mass > 12 || isKid(o))) { if (o.kind === 'snow' && isMan(o)) { o.lastBy = k.id; knock(o, 1, new V(dx * e.v, 4, dz * e.v)); if (e.v > 9) shatter(o); } else if (isKid(o)) P.form(o, 'flop', 1.6); tumble(k, -dx, -dz); }
      else if (k.form === 'ball' && e.v > 2.8) { if (o.kind === 'snow' && isMan(o)) { o.lastBy = k.id; knock(o, 1, new V(dx * e.v * 1.3, 5, dz * e.v * 1.3)); P.kick(k, dx * e.v * .5, 1, dz * e.v * .5); P.emit('bowled', { kid: k, man: o }); P.stick(k, 'humanball'); notice('crash', o.pos.x, o.pos.z, 16, k.id); } else if (isKid(o) && !o.form) P.form(o, 'flop', 1.6); }
    }
  });

  // === 2. 쿵 시소 ===
  const SAW = { x: -22, z: 30, yaw: Math.atan2(22, -25) }, ss = Math.sin(SAW.yaw), sc = Math.cos(SAW.yaw), SY = G(-22, 30) + .92, SL = .3, saw = (lx, lz) => [SAW.x + lx * sc + lz * ss, SAW.z - lx * ss + lz * sc], sackMax = 4.4;
  const plankY = lz => SY + lz * S.sl, plank = { t: 'box', x: SAW.x, z: SAW.z, y: SY - 1.4, hx: .62, hz: 3.15, h: 1.4, yaw: SAW.yaw, top: (lx, lz) => plankY(clamp(lz, -3.15, 3.15)) };
  const [ax, az] = saw(0, -2.6), [bx, bz] = saw(0, 2.65), [gx, gz] = saw(1.5, 2.9); let onSaw = new Map(), upV = 0;
  const sawLoc = b => { const dx = b.pos.x - SAW.x, dz = b.pos.z - SAW.z, lx = dx * sc - dz * ss, lz = dx * ss + dz * sc; return Math.abs(lx) < .95 && Math.abs(lz) < 3.4 && Math.abs(b.pos.y - plankY(lz)) < .35 && !b.held ? lz : null; };
  function launch(side, m, v, by) { // side 쪽 끝에 있는 것이 모두 난다
    let n = 0; for (const [b, lz] of onSaw) { if (b.dead || b.held || lz * side < .7) continue; const V0 = clamp(2.3 * Math.sqrt(m / Math.max(3, b.mass)) * v, 5, 23), a = rnd(.06, -.06), s = Math.sin(SAW.yaw + a), c = Math.cos(SAW.yaw + a), up = side < 0 ? .78 : .88, f = Math.sqrt(1 - up * up); n++;
      fling(b, b.pos.x, Math.max(plankY(lz), SY) + .5, b.pos.z, s * V0 * f, V0 * up, c * V0 * f); b.lastBy = by; if (V0 > 8) { fly(b, 'saw'); if (isKid(b)) { P.stick(b, 'catapult'); P.pop(b, pick(['으아아아', '어라?', '나 난다아']), 2); } } }
    if (n) { P.sound('boing', SAW.x, SAW.z); P.burst(SAW.x - side * ss * 2, SY + .4, SAW.z - side * sc * 2, 14, 4); notice('fall', SAW.x, SAW.z, 18, by); } S.sw = -side * -9;
  }
  function stepSaw(dt) { // 모두가 같은 몸 자리로 계산한다. 날리는 일만 주인
    let M = -14; const now = new Map(); for (const b of P.bodies) { if (Math.abs(b.pos.x - SAW.x) > 4 || Math.abs(b.pos.z - SAW.z) > 4) continue; const lz = sawLoc(b); if (lz === null) { b.sawV = b.vel.y; continue; } now.set(b, lz); M += b.mass * lz; }
    if (S.skT > 0) { S.skT -= dt; if (S.skT <= 0) S.skV = .01; } // 흔들리다 떨어진다
    else if (S.skV) { S.skV += GR * dt; S.sk -= S.skV * dt / sackMax; const y = SY + S.sk * sackMax, t = plankY(2.65); if (S.skV > 0 && y <= t) { S.sk = (t - SY) / sackMax; onSaw = now; if (P.host) { P.sound('thud', bx, bz); launch(-1, 60, S.skV, S.skBy); } S.sw = -9; S.skV = 0; S.skR = 1.6; } }
    else if (S.skR > 0) { S.skR -= dt; S.sk = plankY(2.65) / sackMax - SY / sackMax; M += 160; } else S.sk = Math.min(1, S.sk + dt * .28);
    if (P.host) { const was = onSaw; onSaw = now; for (const [b, lz] of now) if (!was.has(b)) { const v = -(b.sawV || 0); b.sawV = 0; if (v > 2.5 && Math.abs(lz) > .9 && lz * S.sl > 0 && b.mass * v > 25) { P.sound('thud', b.pos.x, b.pos.z); launch(-Math.sign(lz), b.mass, v, idOf(b)); break; } } }
    S.sw = clamp(S.sw + clamp(-M * .5, -40, 40) * dt, -9, 9) * Math.exp(-dt * 1.5); S.sl += S.sw * dt * .5; if (Math.abs(S.sl) > SL) { S.sl = clamp(S.sl, -SL, SL); S.sw *= -.18; }
  }
  P.FX.rSack = t => { S.skT = clamp(+t || 0, 0, 9); S.skV = 0; };
  const sackReady = () => S.sk > .97 && !S.skV && S.skT <= 0, dropSack = (k, t) => { if (!sackReady()) return P.tell(k, '자루가 아직 올라가는 중이에요'); S.skBy = k.id; P.fx('rSack', t); P.sound('creak', gx, gz); };
  P.spot({ id: 'rSawA', x: ax, z: az, r: 1.7, label: k => k.hold ? '올려놓기' : '시소 타기', use(k) { const y = plankY(-2.6) + .1, o = k.hold; if (o) { letGo(k); o.vel.set(0, 0, 0); o.pos.set(ax, y, az); o.cool = .5; } else { P.warp(k, ax, y, az); P.to(k, 'rFace', SAW.yaw); if (sackReady()) P.pop(k, '하나, 둘…', 1.2); dropSack(k, 1.3); } } });
  P.spot({ id: 'rSawB', x: bx + ss * .9, z: bz + sc * .9, r: 1.8, label: k => k.hold ? '쿵 내려놓기' : '자루 쿵!', use(k) { const o = k.hold; if (!o) return dropSack(k, .35); letGo(k); o.pos.set(bx, SY + 2.6, bz); o.vel.set(0, -6, 0); o.lastBy = k.id; o.cool = .5; } });

  // === 3. 사람 대포 ===
  const CAN = { x: 40, z: 4 }, CY = G(40, 4) + 1.25, AIMS = [['연못', 2, 5, 52], ['요새', -39, 5, 45], ['산꼭대기', 1, -44, 60], ['심사위원', -17, -8, 50], ['바로 위', 0, 0, 88]].map(([name, x, z, e]) => { const el = e * Math.PI / 180, yaw = Math.atan2(x - CAN.x, z - CAN.z), D = Math.hypot(x - CAN.x, z - CAN.z) - 2, dy = heightAt(x, z) - CY - 1; return e > 80 ? { name, el, yaw: -H, v: 21 } : { name, el, yaw, v: Math.sqrt(GR * D * D / (2 * Math.cos(el) ** 2 * (D * Math.tan(el) - dy))) }; });
  let cYaw = AIMS[0].yaw, cEl = AIMS[0].el, recoil = 0, cough = 0; const cdir = d => va.set(Math.sin(cYaw) * Math.cos(cEl) * d + CAN.x, Math.sin(cEl) * d + CY, Math.cos(cYaw) * Math.cos(cEl) * d + CAN.z);
  const nearMan = () => P.bodies.find(b => b.kind === 'snow' && !b.held && !b.still && sq(b, CAN.x + 2, CAN.z) < 1.9 && (isMan(b) || b.r > .22));
  function loadUp(b, k) { if (S.load.length > 3 || S.load.includes(b.id)) return; S.load.push(b.id); b.ghost = true; b.lastBy = k.id; if (!isKid(b)) b.still = true; else P.form(b, 'head', 6); /* 거꾸로 들어가 발만 나온다 */ S.fuse = Math.max(S.fuse, 2.8); P.sound('pat', CAN.x, CAN.z); P.sound('squeak', CAN.x, CAN.z); if (isKid(b)) P.pop(b, pick(['준비됐어요', '좀 좁네요', '발이 안 닿아요']), 2); }
  P.spot({ id: 'rCan', x: CAN.x + 2, z: CAN.z, r: 2, label: k => k.hold ? '대포에 넣기' : nearMan() ? '눈사람 넣기' : '들어가기', can: () => S.load.length < 4 && !(S.fuse > 0 && S.fuse < .6), use(k) { if (k.hold) return loadUp(letGo(k), k); loadUp(nearMan() || k, k); } });
  P.spot({ id: 'rAim', x: CAN.x + .3, z: CAN.z + 2.5, r: 1.35, label: () => '겨냥: ' + AIMS[S.aim].name, use(k) { S.aim = (S.aim + 1) % AIMS.length; P.tell(k, `이번엔 ${AIMS[S.aim].name} 쪽이에요`); P.sound('creak', CAN.x, CAN.z); } });
  P.FX.rBoom = ok => { if (ok) { recoil = 1; P.FX.rQuake(CAN.x, CAN.z, 1); } else cough = 1; };
  function fire() {
    const A = AIMS[S.aim], bad = Math.random() < .2, m = cdir(2.7).clone(), l = S.load.map(P.body).filter(Boolean); S.load = []; S.fuse = 0; P.fx('rBoom', bad ? 0 : 1); P.burst(m.x, m.y, m.z, bad ? 12 : 40, bad ? 1.6 : 7, bad ? 0x6d6880 : 0xfff3e2, bad ? .16 : .24); P.sound(bad ? 'cough' : 'boom', CAN.x, CAN.z);
    l.forEach((b, i) => { b.ghost = b.still = false; b.fix = undefined; const k = isKid(b), a = A.yaw + rnd(.03, -.03) + (i - (l.length - 1) / 2) * .07, v = bad ? 2.2 : A.v * (1 + rnd(.02, -.02)), e = bad ? .3 : A.el, c = Math.cos(e) * v;
      if (k) { if (bad) { P.form(b, 'flop', 1.5); P.pop(b, '콜록…', 2); } else { P.form(b, Math.random() < .6 ? 'ball' : null, 5.5); P.stick(b, 'cannon'); P.pop(b, pick(['으아아아', '안녕히이', '높다아아']), 2); } }
      fling(b, m.x, m.y - (bad ? .6 : .2), m.z, Math.sin(a) * c, Math.sin(e) * v, Math.cos(a) * c); b.from = 0; if (!k) { b.by = b.lastBy; b.born = P.T; if (b.r < .23 && !bad) b.shot = true; } if (!bad) fly(b, 'cannon'); });
    notice(bad ? 'fall' : 'throw', CAN.x, CAN.z, 24, l[0] && idOf(l[0]));
  }

  // === 4. 점프대 심사 ===
  const JX = -21.4, JZ = -9; let jumpT = 0;
  function watchLip() { for (const b of P.bodies) if ((isKid(b) || b.kind === 'snow') && !b.held) { const z = b.pos.z; if (b.lipZ < -17.2 && z >= -17.2 && Math.abs(b.pos.x + 16) < 3.6 && b.vel.z > 4.5 && z < -15 && b.pos.y < 9) fly(b, 'jump'); b.lipZ = z; } }
  function judge(b, d, f) {
    if (d < 2.5) return; const s = clamp(d * .62 + f.t * 1.2 - 1, 0, 10); S.cards = [Math.round(s), pick([0, 10, 3]), Math.round(clamp(s + rnd(2, -3), 0, 10))]; S.cardT = 5; P.emit('jumped', { kid: isKid(b) ? b : null, body: b, dist: d, air: f.t }); P.sound(s > 6 ? 'win' : 'ding', JX, JZ); notice('party', JX, JZ, 16, idOf(b));
    if (P.T > jumpT && !b.bot) { jumpT = P.T + 1; P.say(`${isKid(b) ? b.name : isMan(b) ? '눈사람 선수' : '눈덩이 선수'} ${d.toFixed(1)}m! ${S.cards.join('·')}점`); } if (f.sled) P.emote(b, 'cheer', 1.6);
  }

  // === 5. 데굴데굴 길과 핀 ===
  const gully = z => 15 - (z + 30) * .12, PX = 12.9, PZ = -11.4, PIN = [[0, -1.1], [-.52, -.1], [.52, -.1], [-1.04, .9], [0, .9], [1.04, .9]].map(([x, z]) => [PX + x, PZ + z]), pinK = PIN.map(() => 0); let pinBy = null;
  P.spot({ id: 'rRoll', x: gully(-44), z: -44, r: 2, label: '데굴데굴', can: k => !k.form && !k.ride, use(k) { if (k.hold) P.VERB.put(k); const x = gully(-43.4); P.form(k, 'ball', 12); P.warp(k, x, heightAt(x, -43.4) + .2, -43.4); P.kick(k, -.5, 1.5, 5); P.pop(k, '데굴…', 1.5); P.sound('poof', x, -43); } });
  function topple(i, a, n = 0) { if (S.pins[i]) return; S.pins[i] = +(a % TAU + TAU + 1).toFixed(2); P.sound('bonk', ...PIN[i], .7); P.burst(PIN[i][0], G(PX, PZ) + .3, PIN[i][1], 5, 2.5); if (n < 4) PIN.forEach((q, j) => { const x = q[0] - PIN[i][0], z = q[1] - PIN[i][1], d = Math.hypot(x, z); if (j !== i && d < 1.4 && (x * Math.sin(a) + z * Math.cos(a)) / d > .5 && Math.random() < .5) topple(j, Math.atan2(x, z) + rnd(.3, -.3), n + 1); }); }
  function stepPins(dt) {
    for (const b of P.bodies) { if (b.held || Math.abs(b.pos.x - PX) > 4 || Math.abs(b.pos.z - PZ) > 4 || isKid(b) && b.form !== 'ball' && b.form !== 'flop' && !b.ride) continue; const v = Math.hypot(b.vel.x, b.vel.z); if (v < 1.2) continue; PIN.forEach(([x, z], i) => { if (!S.pins[i] && sq(b, x, z) < b.r + .3) { if (!S.pinT) S.pinT = .01; pinBy = idOf(b); topple(i, Math.atan2(x - b.pos.x, z - b.pos.z) * .5 + Math.atan2(b.vel.x, b.vel.z) * .5); } }); }
    if (!S.pinT) return; const was = S.pinT; S.pinT += dt; const n = S.pins.filter(Boolean).length;
    if (was < 2.6 && S.pinT >= 2.6) { const k = kidOf(pinBy); if (n === 6) { P.say('스트라이크! 펭귄 핀이 다 누웠어요'); P.sound('win', PX, PZ); if (k) { P.stick(k, 'strike'); P.emote(k, 'cheer'); } P.burst(PX, G(PX, PZ) + 1, PZ, 30, 6, 0xf3c95e, .1); } else P.say(`핀 ${n}개! ${n > 3 ? '아깝네요' : '핀들이 안심했어요'}`); notice('party', PX, PZ, 16, pinBy); }
    if (was < 8 && S.pinT >= 8) for (const b of P.bodies) if (!isKid(b) && !b.held && !b.still && sq(b, PX, PZ) < 2.6) { b.vel.set(rnd(1, -1), 3, 6); b.ground = false; b.pos.y += .05; } // 핀 자리에 남은 눈덩이는 연못 쪽으로 치운다
    if (S.pinT > 6 && (S.pinT > 14 || !P.bodies.some(b => sq(b, PX, PZ) < 2.3))) { S.pins = S.pins.map(() => 0); S.pinT = 0; P.sound('squeak', PX, PZ); P.burst(PX, G(PX, PZ) + .2, PZ, 14, 2.5); }
  }

  // === 6. 종탑과 눈사태 ===
  const TX = 40, TZ = -28, TG = ground(TX, TZ), TY = TG + 7.6, BY = TY + 2.35, HEAP = [34.2, -28]; let rings = [], ava = 0, avaT = 0, avaBy = null, avaWait = 0;
  P.FX.rDong = k => { S.bellV += clamp(+k || 0, -9, 9); };
  function ring(by, k, hard) { P.fx('rDong', k); P.sound('bell', TX, TZ); notice('music', TX, TZ, 45, by); rings = rings.filter(t => P.T - t < 5); rings.push(P.T); if ((hard || rings.length > 2) && P.T > avaWait) { rings = []; avaWait = P.T + 35; ava = 4; avaT = 0; avaBy = by; const b = kidOf(by); if (b) P.stick(b, 'avalanche'); P.say('…방금 산이 움직였어요?'); P.fx('pile', 11, -45, 4, 26); P.emit('avalanche', { by }); notice('scare', 22, -38, 34, by); P.sound('crack', 14, -44); } }
  P.on('throw', ({ by: k, body: b }) => { // 아래에서 종 쪽으로 던지면 닿게 도와준다
    const x = TX - b.pos.x, z = TZ - b.pos.z, d = Math.hypot(x, z); if (!P.host || !b.shot || d < 3 || d > 17 || k.pos.y > TY - 1 || (x * b.vel.x + z * b.vel.z) / d / (Math.hypot(b.vel.x, b.vel.z) || 1) < .95 || P.near(k.pos.x + x * .35, k.pos.z + z * .35, d * .3, o => o !== k && o !== b && o.kind !== 'item')) return;
    const t = d / 12; b.vel.set(x / t, (BY - .3 - b.pos.y) / t + GR * t / 2, z / t);
  });
  function stepBell(dt) {
    for (const b of P.bodies) if (Math.abs(b.pos.x - TX) < 1.6 && b.pos.y > TY && Math.abs(b.pos.z - TZ) < 1.6 && !b.held && !(b.dong > P.T)) { const v = b.vel.length(), y = b.pos.y + (isKid(b) ? 0 : b.r); if (v < 5 || Math.abs(y - BY) > .9 || Math.hypot(b.pos.x - TX, b.pos.z - TZ) > .8 + b.r) continue; b.dong = P.T + .8; ring(idOf(b), Math.sign(b.vel.x || 1) * 3, b.mass * v > 120); if (b.shot && b.kind === 'snow') { P.burst(b.pos.x, y, b.pos.z, 14, 3.4); P.sound('splat', TX, TZ); drop(b); } else if (isKid(b)) P.kick(b, -b.vel.x * 1.4, 1, -b.vel.z * 1.4); else b.vel.multiplyScalar(-.4); break; }
    if (ava > 0) { ava -= dt; avaT -= dt; if (avaT <= 0) { avaT = .28; const z = rnd(-39, -50), x = rnd(13, 8); P.fx('pile', x + 5, z, 3, 9); P.fx('rQuake', 24, -38, .8); P.fx('loose', x + 5, z, 4.5); for (const d of [3, 9]) P.burst(x + d + rnd(3), heightAt(x + d, z) + .5, z, 16, 6, 0xf4f8ff, .42); P.sound('whoosh', 18, -42); if (room(6)) { const o = makeBall(x, heightAt(x, z) + .4, z, rnd(.75, .35)); o.vel.set(rnd(9, 6), 1, rnd(5, 0)); o.ava = P.T + 22; o.grow = .95; o.lastBy = avaBy; } } }
    for (const b of [...P.bodies]) if (b.ava && P.T < b.ava && b.vel.lengthSq() > 16 && Math.random() < dt * 5) P.burst(b.pos.x, b.pos.y + .2, b.pos.z, 5, 3, 0xf4f8ff, .22); else if (b.ava && P.T > b.ava) { b.ava = 0; if (!b.held && b.tiers.length === 1 && !b.tiers[0].acc.eyes) shatter(b); }
    for (const k of P.players) { const up = k.pos.y > TY - .4 && Math.abs(k.pos.x - TX) < 5 && Math.abs(k.pos.z - TZ) < 4; if (k.up && !up && k.pos.y < TY - .4 && k.pos.y > TG + 2) fly(k, 'fall'), air.at(-1).y = TY; k.up = up; }
  }
  P.spot({ id: 'rLad', x: TX, z: TZ + 2.3, y: TG + .5, r: 1.5, label: '올라가기', use(k) { P.warp(k, TX, TY + .1, TZ + 1.1); P.to(k, 'rFace', -H); P.sound('creak', TX, TZ); } });
  for (const [id, y, x, z, r] of [['rRopeG', TG + .5, TX + 2, TZ - 1.4, 1.5], ['rRopeT', TY, TX, TZ, 1.7]]) P.spot({ id, x, z, y, r, label: '종 치기', use(k) { ring(k.id, 2.6); if (id === 'rRopeG') P.kick(k, 0, 4.5, 0); } });

  // === 7. 구멍 ===
  const HOLES = [[6.6, -40.5], [-34, 38], [47, 8]], used = new Map(), extras = [];
  function dive(b, i) { if (b.held || S.tun.some(q => q[0] === b.id) || S.tun.length > 7) return; if (b.hold) P.VERB.put(b); const [x, z] = HOLES[i]; S.tun.push([b.id, i, 1.7]); b.ghost = true; P.sound('whoosh', x, z, .7); P.burst(x, heightAt(x, z) + .3, z, 8, 2.5); if (isKid(b)) { P.warp(b, x, heightAt(x, z), z); P.form(b, 'head', 1.9); } else b.still = true; }
  function surface(b, from) {
    const j = (from + pick([1, 2])) % 3, [x, z] = HOLES[j], y = heightAt(x, z) + .3, a = [2.2, 2.4, -1.9][j] + rnd(.7, -.7), v = rnd(4.4, 3); b.ghost = b.still = false; b.fix = undefined; b.tunT = P.T + 5;
    if (b.kind === 'snow' && isMan(b)) { b.tiers.reverse(); if (b.tiers.length > 2 && Math.random() < .4) b.tiers.push(b.tiers.shift()); size(b); b.dizzy = 2.5; b.tiltV = 1.5; }
    if (isKid(b)) { P.form(b, null); const n = (used.get(b.id) || 0) + 1; used.set(b.id, n); if (n === 2) P.stick(b, 'tunnel'); } fling(b, x, y, z, Math.sin(a) * v, 8.5, Math.cos(a) * v); P.pop(b, b.kind === 'snow' && isMan(b) ? pick(['뽁… 어?', '제 순서가 이상해요', '위가 아래예요']) : '뽁!', 2); P.sound('pat', x, z); P.sound('boing', x, z, .4); P.burst(x, y + .3, z, 16, 4); notice('fall', x, z, 12, idOf(b));
    if (Math.random() < .35 && room(8)) { while (extras.length > 3 || extras[0]?.dead) { const o = extras.shift(); if (!o.dead && !o.held && o.kind === 'item') drop(o); } const w = pick(['hat', 'nose', 'arms', 'buttons', 'ball', 'man']); let o; if (w === 'man') { o = makeMan(x, z, [.34, .25], { nose: 1 }); P.pop(o, '저도요', 2); } else if (w === 'ball') o = makeBall(x, y, z, .24); else { o = makeItem(w, x, y, z, w === 'hat' ? pick(Object.keys(HATS)) : undefined); extras.push(o); } o.pos.y = y; o.vel.set(-Math.sin(a) * 3, 9.5, -Math.cos(a) * 3); o.tunT = P.T + 6; o.cool = 1; }
  }
  const byHole = i => P.bodies.find(b => b.kind === 'snow' && !b.held && !b.ghost && !(b.tunT > P.T) && sq(b, ...HOLES[i]) < 1.3 + b.r);
  HOLES.forEach(([x, z], i) => P.spot({ id: 'rHole' + i, x, z, r: 1.6, label: k => k.hold ? '넣어 보기' : byHole(i) ? '밀어 넣기' : '들어가기', can: k => !k.form && !k.ride, use(k) { const b = letGo(k) || byHole(i) || k; b.lastBy = k.id; dive(b, i); } }));
  function stepHoles(dt) {
    for (const q of [...S.tun]) { q[2] -= dt; const b = P.body(q[0]); if (!b) S.tun.splice(S.tun.indexOf(q), 1); else if (q[2] <= 0) { S.tun.splice(S.tun.indexOf(q), 1); surface(b, q[1]); } }
    for (const b of P.bodies) for (let i = 0; i < 3; i++) { const [x, z] = HOLES[i]; if (Math.abs(b.pos.x - x) > .8 || Math.abs(b.pos.z - z) > .8 || b.held || b.ghost || b.tunT > P.T || b.r > 1.1 || b.pos.y - heightAt(x, z) > .7) continue; if (isKid(b) ? b.form === 'ball' || b.form === 'flop' || b.ride || b.vel.y < -5 : Math.hypot(b.vel.x, b.vel.z) > .4) { if (b.shot) b.shot = false; dive(b, i); } }
  }

  // === 8. 큰 바람개비 ===
  const FX = -24, FZ = -4, FA = Math.atan2(24, 9), fs = Math.sin(FA), fc = Math.cos(FA), FY = G(FX, FZ) + 2.5; let fanW = 0, hatT = 0;
  const inWind = b => { const dx = b.pos.x - FX, dz = b.pos.z - FZ, d = dx * fs + dz * fc, s = Math.abs(dx * fc - dz * fs); return d > .4 && d < 24 && s < 1.6 + d * .3 && b.pos.y < FY + 3 + d * .3 ? 1 - d / 25 : 0; };
  P.spot({ id: 'rFan', x: FX - fs * 1.2, z: FZ - fc * 1.2, r: 2, label: () => S.fan > 0 ? '바람 끄기' : '바람 켜기', use() { S.fan = S.fan > 0 ? 0 : 45; P.sound('creak', FX, FZ); if (S.fan) notice('party', FX, FZ, 14); } });
  function fanHats() { for (const b of P.bodies) { const k = inWind(b); if (k < .6 || Math.random() > .35) continue; let h = 0; if (b.kind === 'snow' && isMan(b)) h = takeOff(b, 'hat'); else if (isKid(b) && b.hat !== 'beanie' && !b.form) { h = b.hat; b.hat = 'beanie'; P.to(b, 'wearHat', 'beanie'); } if (h && room(2)) { const o = spill('hat', h, b.pos.x, b.pos.y + b.h, b.pos.z); o.vel.set(fs * 7, 5, fc * 7); P.pop(b, '내 모자…', 2); return; } } }

  // --- 아이와 몸을 맡은 쪽에서 매번: 담요, 바람, 안에 갇힌 자리 ---
  function carryAll(dt) {
    const wind = fanW > .3 ? fanW : 0;
    for (const b of P.host ? P.bodies : [P.me]) { if (!mine(b) || b.held) continue;
      if (b.on === belt) { b.vel.z += (-5 + b.in.z * 3 - b.vel.z) * .35; b.vel.x += (BX - b.pos.x) * dt * 14; if (b.ride) b.yaw = Math.PI; else if (b.form === 'flop') b.yaw = 0; /* 머리가 산 위쪽 */ }
      if (b.ground && !b.ava && b.pos.z < -12 && b.pos.z > -46 && (b.form === 'ball' || b.form === 'flop' || b.kind === 'snow' && !isMan(b))) { // 도랑과 점프대에서는 구르는 것이 멈추지 않게 살짝 민다
        const z = b.pos.z, d = gully(z) - b.pos.x; if (Math.abs(d) < 3.6) { b.vel.z += (b.vel.z < 9.5 ? 8 : 0) * dt; b.vel.x += (d * 7 - b.vel.x * 2.2) * dt; } else if (Math.abs(b.pos.x + 16) < 3 && z < -17) { b.vel.z += (b.vel.z < 13 ? 14 : 0) * dt; b.vel.x += ((-16 - b.pos.x) * 5 - b.vel.x * 2) * dt; }
      }
      if (wind) { const k = inWind(b); if (k) { const a = wind * k * (b.ground && !(b.form === 'ball') && b.kind !== 'snow' ? iceAt(b.pos.x, b.pos.z) ? 2.5 : 7 : 15) / (isKid(b) ? b.ground ? 1 : 1.3 : .8 + b.mass * .16) * dt; b.vel.x += fs * a; b.vel.z += fc * a; if (!b.ground) b.vel.y += a * .35; } }
    }
    S.load.forEach((id, i) => { const b = P.body(id); if (!b || !mine(b)) return; const k = isKid(b), m = cdir((k ? 2.25 : 2) + i * .3); b.pos.set(m.x, m.y - (k ? .5 : b.h * .5), m.z); b.vel.set(0, 0, 0); if (!k) b.fix = b.pos.y; });
    for (const [id, i, t] of S.tun) { const b = P.body(id); if (!b || !mine(b)) continue; const [x, z] = HOLES[i], y = heightAt(x, z); b.pos.set(x, y, z); b.vel.set(0, 0, 0); if (!isKid(b)) b.fix = b.pos.y = y - clamp(1.7 - t, 0, 1) * b.h; }
  }

  // --- 그림 ---
  let ribs, plankM, sackM, ropeM, barrel, spark, judges, cards, pinM, bellM, holeM, blades, streaks, halo, matSign; const O = new THREE.Object3D(), hid = new Set(), numG = [];
  const quad = (w, h, u, v, uw, vh) => { const g = new THREE.PlaneGeometry(w, h), a = g.attributes.uv; for (let i = 0; i < 4; i++) a.setXY(i, u + a.getX(i) * uw, v + a.getY(i) * vh); return g; };
  function paintSigns() { // 안내판 글씨와 점수판을 한 장에
    const q = document.createElement('canvas'); q.width = 512; q.height = 1024; const g = q.getContext('2d'), t = new THREE.CanvasTexture(q); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const draw = () => { g.fillStyle = '#fff3e2'; g.fillRect(0, 0, 512, 1024); g.textAlign = 'center'; g.textBaseline = 'middle'; SIGNS.forEach(([a, b], i) => { const x = i % 2 * 256 + 128, y = (i >> 1) * 91 + 45; g.fillStyle = '#4a3b52'; g.font = '40px Jua, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'; g.fillText(a, x, y - 15, 236); g.fillStyle = '#c25a5f'; g.font = '23px Jua, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'; g.fillText(b, x, y + 22, 236); });
      for (let n = 0; n < 11; n++) { const x = n % 4 * 128, y = 640 + (n >> 2) * 128; g.strokeStyle = '#d9696b'; g.lineWidth = 9; g.strokeRect(x + 9, y + 9, 110, 110); g.fillStyle = '#4a3b52'; g.save(); g.translate(x + 64, y + 69); g.rotate((n * 7 % 5 - 2) * .05); g.font = '82px Jua, "Apple SD Gothic Neo", sans-serif'; g.fillText(n, 0, 0, 96); g.restore(); } t.needsUpdate = true; };
    draw(); document.fonts?.load('40px Jua', SIGNS.map(s => s[0] + s[1]).join('') + '0123456789').then(draw, () => {}); matSign = new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide });
    const l = SIGNS.map(([, , x, y, z, yaw], i) => quad(1.6, .64, i % 2 / 2, 1 - ((i >> 1) * 91 + 91) / 1024, .5, 91 / 1024).rotateZ(.03).rotateY(yaw).translate(x, y, z)), m = new THREE.Mesh(THREE.mergeGeometries(l), matSign); m.receiveShadow = true; P.scene.add(m);
    for (let n = 0; n < 11; n++) numG.push(quad(.62, .62, n % 4 / 4, 1 - (768 + (n >> 2) * 128) / 1024, .25, .125).rotateY(H));
  }
  const put3 = (m, x, y, z) => { m.position.set(x, y, z); m.rotation.order = 'YXZ'; P.scene.add(m); return m; };
  const many = (key, parts, n) => { const m = crowd(key, parts, Array.from({ length: n }, () => ({ x: 0, y: 0, z: 0 }))); m.frustumCulled = false; return m; };
  const setAt = (m, i, x, y, z, rx, ry, rz, s = 1) => { O.position.set(x, y, z); O.rotation.set(rx, ry, rz, 'YXZ'); typeof s === 'number' ? O.scale.setScalar(s) : O.scale.set(...s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.instanceMatrix.needsUpdate = true; };
  const slope = z => Math.atan2(beltY(z - .3) - beltY(z + .3), .6);

  function build() {
    // 1 썰매장
    RACKS.forEach(rackInit); P.col(belt);
    for (let i = 0; i < 26; i++) { const z = BZ0 - (i + .5) * BL / 26, a = slope(z), l = BL / 26 / Math.cos(a) + .08; W.push(['box', [1.24, .1, l], '#6f6a9c', [BX, beltY(z) - .06, z], [a, 0, 0]], ...[-.7, .7].map(x => ['box', [.13, .24, l], i % 4 < 2 ? RED : CREAM, [BX + x, beltY(z) - .04, z], [a, 0, 0]])); if (i % 5 === 2) for (const x of [-.7, .7]) W.push(['cyl', [.07, .07, 1.4, 6], BARK, [BX + x, beltY(z) - .75, z]]); }
    for (const z of [BZ0 - 1.4, BZ1 + 1.2]) { const y = beltY(z); W.push(beam([BX - .95, y - .8, z], [BX - .9, y + 2, z], .08, WOOD), beam([BX + .95, y - .8, z], [BX + .9, y + 2.1, z], .08, WOOD), beam([BX - 1.1, y + 2, z], [BX + 1.1, y + 2.1, z], .08, WOOD), ['box', [2.3, .12, .3], SNOWC, [BX, y + 2.15, z], [0, 0, .04]]); [RED, SUN, BLUE, GREEN].forEach((c, i) => W.push(['cone', [.16, .3, 3], c, [BX - .72 + i * .48, y + 1.84 + i * .02, z], [Math.PI, 0, 0], [1, 1, .3]])); LAMPS.push([BX + 1.02, y + 1.8, z]); }
    ribs = many('ridesrib', [['box', [1.14, .07, .12], '#a9a4d0', [0, .02, 0]]], 20); ribs.castShadow = false;
    sign('썰매 타는 곳', '앞은 잘 안 보여요', -12.6, -18.2, .1); sign('오르막 담요', '누워서 가요', -4.1, -18, -.15); sign('← 점프대', '데굴데굴 길은 저쪽 →', -7.6, -46.2, .25); lamp(-12.2, -20.6); lamp(-5.9, -47.4);
    P.spot({ id: 'rBelt', x: BX, z: BZ0 - .2, r: 1.8, label: '올라가기', can: k => !k.form && !(k.on === belt), use(k) { const z = BZ0 - 2.2; P.warp(k, BX, beltY(z) + .1, z); if (!k.ride) P.form(k, 'flop', 11); P.to(k, 'rFace', k.ride ? Math.PI : 0); P.sound('creak', BX, z, .5); } });
    // 2 시소
    P.col(plank); P.col({ t: 'cyl', x: gx, z: gz, y: SY - 2, r: .16, h: 7.5 });
    place([['cone', [.75, 1.25, 4], RED, [0, -.68, 0], [0, .785, 0]], ['cyl', [.13, .13, 1.5, 9], SUN, [0, -.12, 0], [0, 0, H]], ['cyl', [.12, .16, 7.4, 8], WOOD, [1.5, 1.7, 2.9]], beam([1.65, 5.35, 2.95], [-.25, 5.45, 2.6], .1, WOOD), beam([1.5, 4.3, 2.9], [.6, 5.36, 2.75], .07, BARK), ['cyl', [.2, .2, .14, 12], SUN, [0, 5.32, 2.65], [0, 0, H]], ['ball', [.26, 8], SNOWC, [1.5, 5.45, 2.9], [0, 0, 0], [1, .6, 1]]], SAW.x, SY, SAW.z, SAW.yaw);
    plankM = put3(toy('ridesplank', [['box', [1.2, .13, 6.3], '#d9a97e', [0, -.07, 0]], ['box', [1.22, .14, .5], RED, [0, -.065, -2.9]], ['box', [1.22, .14, .5], BLUE, [0, -.065, 2.9]], ['box', [1.23, .05, .1], WOOD, [0, .01, -1.5]], ['box', [1.23, .05, .1], WOOD, [0, .01, 1.5]]], { line: true }), SAW.x, SY, SAW.z); plankM.rotation.y = SAW.yaw;
    sackM = put3(toy('ridessack', [['ball', [.62, 16], '#c9a27a', [0, .55, 0], [0, 0, 0], [1.05, .92, 1]], ['cone', [.34, .4, 9], '#c9a27a', [.04, 1.2, 0], [Math.PI, 0, .1]], ['ring', [.2, .06], RED, [.02, 1.06, 0], [H, 0, 0]], ['box', [.34, .3, .05], '#e6c79a', [.26, .32, .56], [.25, .4, .12]], ['ball', [.05, 8], INK, [-.2, .72, .58]], ['ball', [.06, 8], INK, [.12, .75, .59]], ['ring', [.08, .018, Math.PI], INK, [-.03, .55, .65], [0, 0, .1]]], { line: true }), bx, 0, bz); sackM.rotation.y = SAW.yaw;
    ropeM = put3(toy('ridesrope', [['cyl', [.03, .03, 1, 6], '#e6d3ae', [0, -.5, 0]]]), bx, SY + 5.35, bz); { const [x, z] = saw(-2.4, -2.2); sign('쿵 시소', '자루는 고구마예요', x, z, SAW.yaw + .9); const [u, w] = saw(-1.9, 1.6); lamp(u, w); }
    // 3 대포
    P.col({ t: 'cyl', x: CAN.x, z: CAN.z, y: CY - 1.7, r: 1.05, h: 1.75 });
    place([['cyl', [1.25, 1.35, .3, 14], WOOD, [0, -1.12, 0]], ['cyl', [1.27, 1.27, .08, 14], SNOWC, [0, -.95, 0]], ['box', [.22, 1.25, 1.1], RED, [-.78, -.4, 0]], ['box', [.22, 1.25, 1.1], RED, [.78, -.4, 0]], ...[-1, 1].flatMap(d => [['ring', [.52, .1], BARK, [d * 1.02, -.62, .1], [0, H, 0]], ['cyl', [.05, .05, 1, 6], SUN, [d * 1.02, -.62, .1]], ['cyl', [.05, .05, 1, 6], SUN, [d * 1.02, -.62, .1], [H, 0, 0]], ['ball', [.14, 8], SUN, [d * 1.08, -.62, .1]]]), ['box', [1, .3, .5], WOOD, [0, -1, -1.7]], ['box', [1, .3, .4], WOOD, [0, -.75, -1.35]]], CAN.x, CY, CAN.z, -H);
    place([['cyl', [.07, .09, 1.2, 7], PLUM, [0, .45, 0]], ['ring', [.36, .055], SUN, [0, 1.12, .06], [-.35, 0, 0]], ['cyl', [.03, .03, .7, 6], SUN, [0, 1.12, .06], [-.35, 0, 0]], ['cyl', [.03, .03, .7, 6], SUN, [0, 1.12, .06], [0, 0, H]]], CAN.x + .3, G(CAN.x, CAN.z + 2.2) - .2, CAN.z + 2, 0);
    barrel = put3(toy('ridesbarrel', [['cyl', [.78, .64, 2.5, 18], BLUE, [0, 0, 1.05], [H, 0, 0]], ['ball', [.66, 16], BLUE, [0, 0, -.2]], ['ring', [.76, .13], CREAM, [0, 0, 2.32]], ['cyl', [.7, .7, .03, 18], '#3d3a5c', [0, 0, 2.31], [H, 0, 0]], ['ring', [.7, .07], SUN, [0, 0, .7]], ['ball', [.18, 9], SUN, [0, 0, -.9]], ['ball', [.09, 8], INK, [-.28, .72, 1.72]], ['ball', [.11, 8], INK, [.3, .73, 1.7]], ['ball', [.13, 8], '#f2b7ab', [-.62, .44, 1.8], [0, 0, 0], [1, .7, 1]], ['ball', [.13, 8], '#f2b7ab', [.64, .42, 1.8], [0, 0, 0], [1, .7, 1]], beam([0, .6, -.1], [.08, .95, -.3], .035, '#e6d3ae')], { line: true }), CAN.x, CY, CAN.z);
    spark = put3(toy('ridesspark', [['ball', [.09, 8], '#ffd76a'], ['cone', [.05, .3, 5], '#ff9d5c', [0, .15, 0]], ['cone', [.05, .3, 5], '#ff9d5c', [.13, -.03, 0], [0, 0, -H]], ['cone', [.05, .3, 5], '#ff9d5c', [-.13, -.03, 0], [0, 0, H]]], { glow: true, shadow: false }), 0, 0, 0); sign('사람 대포', '가끔 기침을 해요', 43.2, 1.6, -.5 + H); lamp(42.6, 7);
    // 4 점프대
    for (let i = 0; i < 6; i++) { const z = -40 + i * 4.4; flag(-19.9, z, [RED, SUN, BLUE][i % 3]); flag(-12.1, z, [BLUE, RED, SUN][i % 3]); } for (let i = 1; i < 4; i++) flag(-12.6, -17 + i * 4, [GREEN, SUN, RED][i - 1], .9 + i * .25);
    sign('눈 점프대', '심사위원이 졸아요', -19.4, -42.6, -.1); const jy = G(JX, JZ);
    place([['box', [3.7, .12, .55], WOOD, [0, .62, .62], [0, 0, .015]], ['box', [3.6, .5, .07], RED, [0, .32, .8]], ...[-1.2, 0, 1.2].map((x, i) => ['ball', [.13, 8], [SUN, CREAM, BLUE][i], [x, .32, .84], [0, 0, 0], [1, 1, .3]]), ['box', [3.8, .14, .9], '#c79a74', [0, 0, -.1]], ['box', [3.6, .06, .5], SNOWC, [0, -.1, .7]], beam([-1.95, -.3, -.5], [-1.9, 2.6, -.5], .06, BARK), beam([1.95, -.3, -.5], [1.9, 2.5, -.5], .06, BARK), ...[RED, CREAM, RED, CREAM, RED, CREAM].map((c, i) => ['box', [.68, .07, 1.5], c, [-1.7 + i * .68, 2.62 - i * .012, .1], [.16, 0, 0]])], JX, jy, JZ, H); P.col({ t: 'box', x: JX, z: JZ, y: jy - .8, hx: 1.95, hz: .8, h: 1.5, yaw: H });
    const face = (o, hat, y, r) => [['ball', [.42, 16], SNOWC, [0, .36, 0]], ...unit([['ball', [1, 16], SNOWC], ...LOOKS.nose, ...LOOKS.mouth, ...o, ...HATS[hat]], r, y)];
    judges = [face([...LOOKS.eyes, ['ring', [.24, .04], SUN, [.33, .24, .95]]], 'top', .92, .29), face([['box', [.26, .05, .05], INK, [-.3, .16, .95], [0, 0, .1]], ['box', [.28, .05, .05], INK, [.33, .2, .93], [0, 0, -.12]]], 'beanie', .88, .33), face([...LOOKS.eyes, ['box', [.34, .07, .06], INK, [-.3, .44, .88], [0, 0, -.35]], ['box', [.34, .07, .06], INK, [.34, .5, .84], [0, 0, .3]]], 'pot', .94, .27)].map((p, i) => { const m = put3(toy('ridesjudge' + i, p), JX - .1, jy + .05, JZ + (1 - i) * 1.2); m.rotation.y = H; return m; });
    // 5 볼링
    sign('데굴데굴 길', '눈덩이는 바로 나', gully(-44) + 3, -45, -.3); lamp(gully(-44) + 3.4, -42.6); sign('펭귄 핀', '살살 부탁해요', PX + 2.9, PZ + .6, -.5, 1.1); lamp(PX - 2.8, PZ + 1.2);
    pinM = many('ridespin', [['ball', [.3, 14], PLUM, [0, .36, 0], [0, 0, 0], [1, 1.25, 1]], ['ball', [.21, 12], PLUM, [0, .8, 0]], ['ball', [.25, 12], CREAM, [0, .33, .09], [0, 0, 0], [.95, 1.15, 1]], ['ball', [.15, 10], CREAM, [0, .78, .09]], ['cone', [.05, .14, 6], '#ee8f45', [.01, .76, .27], [H, 0, 0]], ['ball', [.024, 6], INK, [-.07, .84, .22]], ['ball', [.03, 6], INK, [.075, .85, .215]], ['ring', [.2, .045], RED, [0, .62, 0], [H, 0, 0]]], 6);
    // 6 종탑
    const T = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (const [a, b] of T) P.col({ t: 'cyl', x: TX + a * 1.35, z: TZ + b * 1.35, y: TG - 1, r: .17, h: 8.4, wall: true });
    P.col({ t: 'box', x: TX, z: TZ, y: TY - .25, hx: 1.75, hz: 1.75, h: .25, yaw: 0 }); P.col({ t: 'box', x: TX - 2.6, z: TZ, y: TY - .2, hx: .95, hz: .42, h: .2, yaw: 0, bounce: .85 });
    const t0 = TG - TY; place([...T.flatMap(([a, b], i) => { const [c, d] = T[(i + 1) % 4]; return [beam([a * 1.5, t0 - .3, b * 1.5], [a * 1.3, 0, b * 1.3], .15, WOOD), beam([a * 1.3, 0, b * 1.3], [a * 1.2, 3.1, b * 1.2], .1, WOOD), beam([a * 1.45, t0 + 1.4, b * 1.45], [c * 1.38, t0 + 4, d * 1.38], .07, BARK), beam([a * 1.4, t0 + 4.2, b * 1.4], [c * 1.4, t0 + 4.2, d * 1.4], .08, BARK), ...(i === 3 ? [] : [beam([a * 1.6, .75, b * 1.6], [c * 1.6, .78, d * 1.6], .05, CREAM)]), beam([a * 1.62, -.1, b * 1.62], [a * 1.62, .9, b * 1.62], .055, CREAM), ['box', [i % 2 ? .1 : 3.1, .1, i % 2 ? 3.1 : .1], WOOD, [(a + c) * .62, 3.1, (b + d) * .62]]]; }),
      ...[-1.4, -.7, 0, .7, 1.4].map((x, i) => ['box', [.68, .2, 3.5], i % 2 ? WOOD : '#c79a74', [x, -.12, 0]]), ['box', [1.95, .14, .8], BLUE, [-2.6, -.08, 0]], ['box', [.3, .15, .82], RED, [-3.45, -.08, 0]], ['cone', [2.6, 1.7, 4], RED, [.05, 4, 0], [0, .785, .03]], ['cone', [1.55, 1.05, 4], SNOWC, [.07, 4.36, 0], [0, .785, .03]], ['ball', [.18, 8], SUN, [.1, 5.35, 0]], ['cyl', [.07, .07, 2.6, 7], BARK, [0, 3.05, 0], [0, 0, H]],
      beam([-.36, t0 - .2, 1.95], [-.36, .1, 1.72], .055, CREAM), beam([.36, t0 - .2, 1.95], [.36, .1, 1.72], .055, CREAM), ...Array.from({ length: 15 }, (_, i) => ['box', [.8, .06, .08], i % 5 === 3 ? SUN : CREAM, [0, t0 + .4 + i * .5, 1.94 - i * .014], [0, 0, i % 4 === 1 ? .09 : -.02]]), beam([1.9, t0 + 1.1, -1.4], [1.9, 3, -1.4], .03, '#e6d3ae'), beam([0, 3.02, 0], [1.9, 3, -1.4], .03, '#e6d3ae'), ['ball', [.12, 8], RED, [1.9, t0 + 1.1, -1.4]]], TX, TY, TZ);
    bellM = put3(toy('ridesbell', [['dome', [.62, 18], '#f3c95e', [0, -.95, 0], [0, 0, 0], [1, 1.35, 1]], ['ring', [.64, .09], '#e0ac4a', [0, -.94, 0], [H, 0, 0]], ['ball', [.17, 10], PLUM, [0, -1.02, 0]], ['cyl', [.05, .05, .2, 6], PLUM, [0, -.05, 0]], ['ball', [.05, 8], INK, [-.2, -.52, .53]], ['ball', [.058, 8], INK, [.2, -.5, .53]], ['ring', [.07, .016, Math.PI], INK, [0, -.68, .61], [0, 0, Math.PI + .2]]], { line: true }), TX, TY + 3, TZ); LAMPS.push([TX + 1.62, TY + 1.05, TZ + 1.62], [TX - 1.62, TY + 1.05, TZ + 1.62]);
    sign('종탑', '세 번은 치지 마세요', TX - 2.3, TZ + 3, .15); lamp(TX + 2.6, TZ + 2.6); deposit(HEAP[0], HEAP[1], 4.3, 62);
    // 7 구멍  8 바람개비
    holeM = many('rideshole', [['ring', [.86, .24], SNOWC, [0, .1, 0], [H, 0, 0]], ['cyl', [.8, .8, .06, 18], '#3d3a5c', [0, .14, 0]], ['cyl', [.5, .5, .02, 14], '#2b2946', [.03, .175, .03]], ['ball', [.27, 9], SNOWC, [.86, .2, .3]], ['ball', [.2, 9], SNOWC, [-.7, .22, .62]], ['ball', [.23, 9], SNOWC, [.1, .2, -.95]]], 3); HOLES.forEach(([x, z], i) => sign(['구멍 하나', '구멍 둘', '구멍 셋'][i], ['어디로든 가요', '여기로도 나와요', '둘과 친해요'][i], x + 1.9, z - .5, [.2, .2, -.4][i], 1.05));
    place([['cyl', [.95, 1.15, .4, 14], PLUM, [0, -2.35, -.35]], ['cyl', [.97, .97, .1, 14], SNOWC, [0, -2.13, -.35]], beam([0, -2.3, -.4], [0, -.1, -.5], .17, SUN), ['ball', [.42, 12], RED, [0, 0, -.45], [0, 0, 0], [1, 1, 1.2]], ['ring', [1.95, .09], CREAM, [0, 0, 0]], ['ring', [1.95, .06], CREAM, [0, 0, -.45]], ...Array.from({ length: 8 }, (_, i) => { const a = i * TAU / 8 + .2; return beam([Math.cos(a) * .3, Math.sin(a) * .3, -.62], [Math.cos(a) * 1.95, Math.sin(a) * 1.95, -.2], .025, CREAM); }), ['ball', [.3, 8], SNOWC, [.1, 1.98, -.2], [0, 0, 0], [2.2, .5, 1]]], FX, FY, FZ, FA); P.col({ t: 'cyl', x: FX, z: FZ, y: FY - 3, r: .95, h: 3.4 });
    blades = put3(toy('ridesblade', [...[RED, SUN, GREEN, BLUE].map((c, i) => { const a = i * H; return ['ball', [.5, 12], c, [Math.cos(a) * 1.02, Math.sin(a) * 1.02, 0], [0, 0, a + .25], [1.6, .82, .16]]; }), ['ball', [.34, 12], CREAM, [0, 0, .08]], ['ball', [.045, 8], INK, [-.11, .06, .4]], ['ball', [.055, 8], INK, [.12, .08, .39]], ['ring', [.07, .016], INK, [.01, -.1, .4]]], { line: true }), FX, FY, FZ); blades.rotation.y = FA; sign('큰 바람', '모자를 조심해요', FX - .6, FZ - 3, FA - .6);
    streaks = many('ridesstreak', [['box', [.028, .028, .8], '#ffffff']], 36); streaks.material = matGlow; streaks.castShadow = streaks.receiveShadow = false;
    // 나무 한 덩어리, 등불, 글씨, 점수판
    P.scene.add(toy('rideswood', W, { line: true }), toy('rideslamp', LAMPS.map(([x, y, z]) => ['ball', [.15, 10], '#ffe2a0', [x, y, z]]), { glow: true, shadow: false })); paintSigns();
    { const q = document.createElement('canvas'); q.width = q.height = 64; const g = q.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, '#ff9f3ccc'); r.addColorStop(.35, '#ff8a2a4d'); r.addColorStop(1, '#ff7a1a00'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(LAMPS.flat(), 3)); halo = new THREE.Points(f, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(q), size: 3.4, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); P.scene.add(halo); }
    cards = judges.map((_, i) => { const m = put3(new THREE.Mesh(numG[0], matSign), JX + .25, 0, JZ + (1 - i) * 1.2); m.visible = false; return m; });
  }

  function draw(dt) {
    if (!P.host) { S.fuse = Math.max(0, S.fuse - dt); S.cardT = Math.max(0, S.cardT - dt); for (const q of S.tun) q[2] -= dt; stepSaw(dt); carryAll(dt); }
    const t = P.T, A = AIMS[S.aim];
    for (let i = 0; i < 20; i++) { const z = BZ0 - .8 - ((i / 20 + t * 3.6 / BL) % 1) * (BL - 1.6); setAt(ribs, i, BX, beltY(z), z, slope(z), 0, 0); }
    plankM.rotation.x = -Math.atan(S.sl); const sy = SY + S.sk * sackMax - .02, wob = S.skT > 0 ? Math.sin(t * 38) * .14 : Math.sin(t * 1.3) * .03; sackM.position.y = sy; sackM.rotation.z = wob; const sq2 = S.skR > 1.3 ? 1 - (S.skR - 1.3) : 1; sackM.scale.set(2 - sq2, sq2, 2 - sq2); ropeM.scale.y = Math.max(.1, SY + 5.35 - sy - 1.2);
    cYaw = turn(cYaw, A.yaw, dt * 4); cEl = damp(cEl, A.el, 4, dt); recoil = Math.max(0, recoil - dt * 1.6); cough = Math.max(0, cough - dt * 1.2); const near = S.fuse > 0 ? 1 - S.fuse / 2.8 : 0, sh = near ? Math.sin(t * 45) * .035 * near : 0; barrel.rotation.set(-cEl + sh + Math.sin(cough * 25) * .1 * cough, cYaw + sh, 0); const puff = 1 + near * .16 + Math.sin(recoil * 9) * recoil * .2; barrel.scale.set(puff, puff, 1 - recoil * .28); const bk = cdir(-recoil * .5); barrel.position.copy(bk);
    spark.visible = S.fuse > 0; if (spark.visible) { spark.position.set(.08, .95 - near * .3, -.3 + near * .2).applyEuler(barrel.rotation).add(barrel.position); spark.rotation.z = t * 20; spark.scale.setScalar(1 + Math.sin(t * 50) * .35); }
    const up = smooth(0, .4, S.cardT) * smooth(5, 4.5, S.cardT); judges.forEach((m, i) => { m.position.y = G(JX, JZ) + .05 + (up && i !== 1 ? Math.abs(Math.sin(t * 8 + i)) * .12 : 0); m.rotation.z = i === 1 ? .16 + Math.sin(t * .9) * .07 : Math.sin(t * 1.4 + i) * .03; const c = cards[i]; c.visible = up > 0; if (up) { c.geometry = numG[S.cards[i]] || numG[0]; c.position.y = G(JX, JZ) + .7 + up * 1.05; c.rotation.x = Math.sin(t * 5 + i * 2) * .1; } });
    const py = G(PX, PZ); PIN.forEach(([x, z], i) => { const a = S.pins[i]; pinK[i] = a ? Math.min(1, pinK[i] + dt * 3) : Math.max(0, pinK[i] - dt * 2.5); const k = pinK[i], e = a || 0; setAt(pinM, i, x + Math.sin(e) * k * .55, py - .02 + Math.sin(k * Math.PI) * .7 + k * .2, z + Math.cos(e) * k * .55, k * H + (k && k < 1 ? k * TAU : 0), a ? e : Math.PI + Math.sin(i * 3) * .3, a ? 0 : Math.sin(t * 2 + i) * .03); });
    S.bellV += (-S.bell * 16 - S.bellV * .55) * dt; S.bell = clamp(S.bell + S.bellV * dt, -1, 1); bellM.rotation.z = S.bell;
    if ((tick2 += dt) > .4) { tick2 = 0; HOLES.forEach(([x, z], i) => { const n = normalAt(x, z, va, 1); setAt(holeM, i, x, heightAt(x, z) + .02, z, Math.atan2(n.z, n.y), 0, -Math.atan2(n.x, n.y)); }); }
    fanW = damp(fanW, S.fan > 0 ? 1 : 0, .8, dt); blades.rotation.z -= fanW * 5.5 * dt; streaks.visible = fanW > .08;
    if (streaks.visible) { for (let i = 0; i < 36; i++) { const k = (i * .377 + t * (.35 + i % 5 * .05)) % 1, d = 1 + k * 20, a = i * 2.4, r = (.4 + i % 7 / 7 * 1.3) * (1 + k * 2.2), s = Math.cos(a) * r; setAt(streaks, i, FX + fs * d + fc * s, Math.max(heightAt(FX + fs * d + fc * s, FZ + fc * d - fs * s) + .2, FY - k * 1.4 + Math.sin(a) * r * .7), FZ + fc * d - fs * s, 0, FA, 0, Math.sin(k * Math.PI) * fanW); } if (Math.random() < dt * 9 * fanW) { const d = rnd(11, 2), s = rnd(1, -1) * (1 + d * .28); stamp(FX + fs * d + fc * s, FZ + fc * d - fs * s, 1.1, .02, .14); } }
    halo.visible = P.nightK > .02; halo.material.opacity = P.nightK || 0;
    for (const id of hid) if (!S.tun.some(q => q[0] === id)) { const b = P.body(id); if (b) b.mesh.visible = true; hid.delete(id); } for (const [id, , q] of S.tun) if (q < (typeof id === 'string' ? .9 : .7)) { const b = P.body(id); if (b) { b.mesh.visible = false; hid.add(id); } }
    for (const k of P.players) if (k.ride && k.ground) { const v = Math.hypot(k.vel.x, k.vel.z); if (v > 6 && Math.random() < v * dt * 2.6) P.FX.burst(k.pos.x - Math.sin(k.yaw) * .6 + rnd(.3, -.3), k.pos.y + .1, k.pos.z - Math.cos(k.yaw) * .6, 2, v * .22, 0xf4f8ff, .1); }
  }

  let slowT = 0;
  P.mod({
    id: 'rides', draw,
    init() { P.FX.pile ||= deposit; P.FX.dig ||= (x, z, r, d) => stamp(x, z, r, d); P.FX.loose ||= loosen; build(); if (P.host) for (let i = 0; i < 6; i++) tendSleds(); },
    step(dt) {
      stepAir(dt); watchLip(); stepSaw(dt); stepPins(dt); stepBell(dt); stepHoles(dt); carryAll(dt); S.cardT = Math.max(0, S.cardT - dt); S.fan = Math.max(0, S.fan - dt);
      if (S.fuse > 0 && (S.fuse -= dt) <= 0) fire();
      for (const k of P.players) if (Math.abs(k.pos.x - BX) < 1.2 && k.pos.z < BZ1 + 1.7 && k.pos.z > BZ1 - 1 && (k.form === 'flop' || k.ride) && !(k.topT > P.T)) { k.topT = P.T + 3; if (k.ride) P.kick(k, 6.5, 1.5, -1); else { P.form(k, null); P.kick(k, 2, 4, 0); P.sound('boing', BX, BZ1, .5); } } // 담요 끝에서 일어난다
      if ((slowT += dt) > .5) { slowT = 0; tendSleds(); if (S.fan > 0) fanHats(); if (snowAt(...HEAP) < 1.7) P.fx('pile', HEAP[0], HEAP[1], 4.2, 2.5); }
    },
    pack: () => ({ s: +S.sl.toFixed(2), k: [+S.sk.toFixed(2), +S.skT.toFixed(1)], a: S.aim, f: +S.fuse.toFixed(1), l: S.load, p: S.pins, q: +S.pinT.toFixed(1), w: Math.ceil(S.fan), t: S.tun.map(([i, h, t]) => [i, h, +t.toFixed(1)]), c: S.cards, d: +S.cardT.toFixed(1) }),
    unpack(j) { // 남이 보낸 값이라 모양과 범위를 다시 맞춘다
      if (!j) return; const n = (v, a, b) => Number.isFinite(v) ? clamp(v, a, b) : 0, L = v => Array.isArray(v) ? v : [], id = v => typeof v === 'string' || Number.isInteger(v), sl = n(j.s, -SL, SL);
      if (Math.abs(S.sl - sl) > .3) S.sl = sl; if (!S.skV && !(S.skR > 0) && S.skT <= 0) S.sk = n(j.k?.[0], 0, 1); S.aim = Number.isInteger(j.a) && AIMS[j.a] ? j.a : 0; S.fuse = n(j.f, 0, 9); S.load = L(j.l).filter(id).slice(0, 4);
      S.pins = S.pins.map((_, i) => n(j.p?.[i], 0, 20)); S.pinT = n(j.q, 0, 20); S.fan = n(j.w, 0, 99); S.tun = L(j.t).filter(q => Array.isArray(q) && id(q[0]) && Number.isInteger(q[1]) && HOLES[q[1]] && Number.isFinite(q[2])).slice(0, 8).map(q => [q[0], q[1], clamp(q[2], -1, 2)]); S.cards = [0, 1, 2].map(i => n(j.c?.[i], 0, 10) | 0); S.cardT = n(j.d, 0, 5);
    }
  });
  P.rides = { S, ring, AIMS, HOLES, air: () => air }; // 다른 파일과 시험에서 들여다보는 곳
}
