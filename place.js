'use strict';
// 놀이터 풍경과 붙박이 놀거리: 나무, 큰 트리, 오두막, 연못, 눈 요새, 이글루, 가로등. 움직이지 않는 것은 park 한 덩어리로 합친다
{
  const WOOD = '#a9826a', DARK = '#8d6a55', PALE = '#cda98a', CREAM = '#fff3e2', RED = '#d9696b', BLUE = '#7fa8e0', YEL = '#f3c95e', ICE = '#bfe6f5', PI = Math.PI;
  const R = seeded(77), rr = (a, b) => a + R() * (b - a), room = () => P.bodies.length < 62;
  const eul = (yaw, pitch = 0, roll = 0) => { const e = new THREE.Euler(pitch, yaw, roll, 'YXZ').reorder('XYZ'); return [e.x, e.y, e.z]; };
  const wl = (o, x, z) => [o.x + x * Math.cos(o.yaw) + z * Math.sin(o.yaw), o.z - x * Math.sin(o.yaw) + z * Math.cos(o.yaw)];
  const lw = (o, x, z) => { x -= o.x; z -= o.z; return [x * Math.cos(o.yaw) - z * Math.sin(o.yaw), x * Math.sin(o.yaw) + z * Math.cos(o.yaw)]; };
  function put(parts, x, y, z, yaw = 0) { // 부품 묶음을 놀이터의 한자리로 옮긴다
    const q = new THREE.Quaternion().setFromAxisAngle(UP, yaw);
    return parts.map(([k, a, c, p = [0, 0, 0], r = [0, 0, 0], s = 1]) => { const v = new V(...p).applyAxisAngle(UP, yaw), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)).premultiply(q)); return [k, a, c, [v.x + x, v.y + y, v.z + z], [e.x, e.y, e.z], s]; });
  }
  function rod(a, b, r, c, n = 6) { // 두 점을 잇는 막대
    const d = new V(...b).sub(new V(...a)), l = d.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.divideScalar(l))); return ['cyl', [r, r, l, n], c, a.map((v, i) => (v + b[i]) / 2), [e.x, e.y, e.z]];
  }
  const park = [], nite = [], halo = [], tiny = [], waits = [];
  const later = (t, f) => waits.push([P.T + t, f]);

  // 자리 이름표
  const C = { x: 30, z: 34, yaw: -1.25 }, X = { x: 7, z: 33 }, IG = { x: -28, z: 38, yaw: 1.42 }, HOLE = { x: 10, z: 5 }, PH = { x: 12, z: 38, yaw: -1.35 }, ICEY = .235;
  const SHAKERS = [[-9.5, 37.5], [-13, 30], [-19, 45], [19, 43], [12, 46], [-33, 15], [31, 21], [35, 13], [24, -9], [-9, 26], [-29, -13], [22, 30]];
  const LAMPS = [[-3.6, 32], [3.6, 27.5], [-3.6, 23.5], [14, 33], [20.5, 38.5], [24.5, 29], [-13, 36], [-20, 36.5], [-23, 41.5], [-18, 19], [-27, 13], [-33.5, 10], [27, 12], [34, 8.5], [23, 1.6], [-17, 1], [-10.5, -11], [10.5, -11], [31, -20]];
  // 모두에게 똑같이 보여야 하는 것
  const S = { load: SHAKERS.map(() => 1), orn: [], top: 0, wall: Array(14).fill(6), thin: [0, 1].map(() => ({ x: 0, z: 0, k: 0, c: 0, o: 0 })), roof: [1, 1], fish: { k: '', p: 0 } };

  Object.assign(HATS, { boot: [['cyl', [.42, .46, .95], '#7a8f6a', [-.1, 1.3, 0], [0, 0, .12]], ['ball', [.46, 12], '#7a8f6a', [.28, .85, 0], [0, 0, 0], [1.35, .62, .9]], ['box', [1.4, .12, .8], '#5d5a70', [.16, .6, 0]], ['ring', [.42, .08], '#f3d9a0', [-.16, 1.76, 0], [PI / 2, .12, 0]]] });
  Object.assign(ITEMS, {
    fishy: [['ball', [.2, 12], '#7fb4c9', [0, .14, 0], [0, 0, 0], [.6, .8, 1.55]], ['cone', [.17, .26, 4], '#5f97b0', [0, .14, -.38], [PI / 2, 0, 0], [.35, 1, 1]], ['ball', [.05, 8], '#fff6ea', [.09, .19, .17]], ['ball', [.028, 6], '#45416a', [.125, .19, .19]], ['ball', [.042, 8], '#fff6ea', [-.09, .2, .17]], ['ball', [.024, 6], '#45416a', [-.12, .2, .19]], ['ring', [.045, .016], '#e98389', [0, .11, .31]]],
    birdie: [['ball', [.17, 12], '#f3d08a', [0, .16, 0], [0, 0, 0], [1.1, .95, 1.1]], ['cone', [.045, .1, 6], '#ee8f45', [0, .17, .21], [PI / 2, 0, 0]], ['box', [.07, .014, .02], '#45416a', [-.08, .22, .165], [0, 0, .1]], ['box', [.06, .014, .02], '#45416a', [.08, .23, .165], [0, 0, -.1]], ['ball', [.1, 8], '#e3b368', [.17, .15, -.03], [0, 0, 0], [.4, .7, 1]], ['ball', [.1, 8], '#e3b368', [-.17, .15, -.03], [0, 0, 0], [.4, .7, 1]]],
    star: [['ball', [.17, 10], YEL, [0, .25, 0], [0, 0, 0], [1, 1, .6]], ...[0, 1, 2, 3, 4].map(i => ['cone', [.13, .3, 5], YEL, [Math.sin(i * TAU / 5) * .23, .25 + Math.cos(i * TAU / 5) * .23, 0], [0, 0, -i * TAU / 5], [1, 1, .6]]), ['ball', [.026, 6], '#6b4a3a', [-.055, .28, .1]], ['ball', [.03, 6], '#6b4a3a', [.06, .285, .1]]]
  });

  // --- 나무 ---
  const FIR = [['#6f9f8a', 0], ['#7fae95', 1], ['#5f917f', 2]].map(([c, q]) => {
    const l = [[1.28, 1.5, 1.75], [1.02, 1.4, 2.55], [.7, 1.3, 3.35]].map(([r, h, y], i) => [r * (q === 1 ? .82 : q === 2 ? 1.1 : 1), h, y * (q === 1 ? 1.12 : 1), Math.sin(i * 2 + q) * .1, Math.cos(i * 1.7 + q) * .09]);
    return { green: [['cyl', [.15, .23, 1.9], DARK, [0, .4, 0], [.04, 0, .03]], ...l.map(([r, h, y, x, z]) => ['cone', [r, h, 9], c, [x, y, z], [z * .8, y, x]])],
      cap: l.flatMap(([r, h, y, x, z], i) => [['cone', [r * .66, h * .62, 9], SNOWC, [x, y + h * .21, z], [z * .8, y, x]], ...[0, 1, 2].map(j => { const a = j * 2.1 + i * 1.3 + q; return ['ball', [r * .3, 7], SNOWC, [x + Math.sin(a) * r * .68, y - h * .17, z + Math.cos(a) * r * .68], [0, a, 0], [1.1, .5, .9]]; })]) };
  });
  const KEEP = [[-9, -20, 6], [-22, 30, 6], [40, 4, 7], [-22, -6, 7], [15, -44, 6], [40, -28, 7], [-24, -4, 8], [6, -40, 5], [-34, 38, 5], [47, 8, 5], [30, 34, 10], [-28, 38, 7], [7, 33, 6], [0, 42, 9], [-40, 4, 13], [22, 18, 12], [22, 24, 7], [10, 24, 7], [12, 38, 5], [-40, 12, 5], [22, -1, 6], [0, 5, 20], [-10, 20, 5], [3, -43, 7], ...SHAKERS.map(s => [...s, 3.2]), ...LAMPS.map(s => [...s, 2])];
  const free = (x, z) => !KEEP.some(([a, b, r]) => Math.hypot(x - a, z - b) < r) && !(Math.abs(x) < 9 && z < 0) && !(Math.abs(x + 16) < 7 && z < 6) && !(Math.abs(x - 15) < 7 && z < -8) && !(Math.abs(z - 4) < 5 && Math.abs(x) < 44);
  const shk = []; let firM, capM;
  function trees() {
    const edge = [[], [], []], near = [[], [], []], all = [];
    const plant = (x, z, l) => { if (all.some(p => Math.hypot(p[0] - x, p[1] - z) < 2.3)) return false; all.push([x, z]); const s = rr(.85, 1.5); l[R() * 3 | 0].push({ x, y: heightAt(x, z) - .25, z, yaw: rr(0, TAU), s, rx: rr(-.09, .09), rz: rr(-.09, .09) }); return s; };
    for (let i = 0; i < 46; i++) { const a = (i + rr(0, .7)) / 46 * TAU, k = rr(54.3, 57.5) / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))); if (Math.hypot(Math.sin(a) * k, Math.cos(a) * k + 57) > 13) plant(Math.sin(a) * k, Math.cos(a) * k, edge); }
    for (const [gx, gz, n] of [[-44, -22, 5], [-34, -28, 3], [30, -14, 3], [47, -14, 4], [-46, 25, 4], [46, 22, 4], [44, 46, 3], [-42, 47, 3], [28, -44, 4], [-34, -44, 4], [-14, 48, 2], [36, -40, 2]]) for (let i = 0, t = 0; i < n && t < 30; t++) { const x = gx + rr(-5, 5), z = gz + rr(-5, 5); if (Math.max(Math.abs(x), Math.abs(z)) > 50 || !free(x, z)) continue; const s = plant(x, z, near); if (s) { i++; P.col({ t: 'cyl', x, z, y: heightAt(x, z) - 1, r: .26 * s, h: 4 }); } }
    FIR.forEach((f, i) => { const p = [...f.green, ...f.cap]; if (edge[i].length) crowd('placeFir' + i, p, edge[i], false); if (near[i].length) crowd('placeFir' + i, p, near[i]); });
    const l = SHAKERS.map(([x, z], i) => ({ x, z, y: heightAt(x, z) - .2, yaw: i * 1.9, s: 1 + (i * 37 % 10) * .028, rx: Math.sin(i * 3) * .05, rz: Math.cos(i * 5) * .06 }));
    firM = crowd('placeShake', FIR[0].green, l); capM = crowd('placeCap', FIR[0].cap, l); for (const m of [firM, capM]) m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    l.forEach((p, i) => { shk.push(Object.assign(p, { t: -9, dx: 0, dz: 1, was: -1, cool: 0, col: P.col({ t: 'cyl', x: p.x, z: p.z, y: p.y - 1, r: .3, h: 4.2 }) }));
      P.spot({ id: 'tree' + i, x: p.x, z: p.z, r: 1.7, label: '흔들기', can: k => !k.hold, use: k => shakeTree(i, p.x - k.pos.x, p.z - k.pos.z) }); });
  }
  function shakeTree(i, dx, dz) { // 주인만. 나무가 흔들리고 0.4초 뒤에 눈이 쏟아진다
    const p = shk[i], full = S.load[i]; if (p.cool > P.T) return; p.cool = P.T + 1.1; const m = Math.hypot(dx, dz) || 1; S.load[i] = 0; P.fx('placeShake', i, +(dx / m).toFixed(2), +(dz / m).toFixed(2), full > .4 ? 1 : 0); P.sound('creak', p.x, p.z);
    if (full < .4) return; P.emit('notice', { type: 'fall', x: p.x, z: p.z, r: 12 });
    later(.45, () => {
      P.sound('poof', p.x, p.z); P.fx('pile', p.x, p.z, 2.3, 3.4 * full);
      for (const b of [...P.bodies]) { if (b.held || b.pos.y > p.y + 3 || Math.hypot(b.pos.x - p.x, b.pos.z - p.z) > 2.1) continue; if (b.kind === 'kid' && b.form !== 'lump') { P.form(b, 'lump', 5); P.stick(b, 'buried'); P.pop(b, pick(['앗 차가', '눈이… 많네요', '저 여기 있어요', '포근한데요?'])); } else if (b.kind === 'snow') { const y = isMan(b) ? 1.16 : 1.3; for (const t of b.tiers) t.r = Math.min(.95, t.r * y); size(b); b.tiltV += .5; if (isMan(b)) P.pop(b, pick(['살쪘어요', '든든해요', '한 그릇 더요'])); } }
      if (Math.random() < .45 && room()) { const q = pick(['hat', 'nose', 'birdie', 'birdie', 'arms']); if (q === 'birdie' && P.bodies.some(b => b.what === q)) return; const o = makeItem(q, p.x + rnd(.9, -.9), p.y + 2, p.z + 1.1, q === 'hat' ? pick(['cone', 'pot', 'top', 'santa']) : undefined); o.vel.set(rnd(1.5, -1.5), 1, rnd(2, .5)); o.mine = 1; if (q === 'birdie') { o.wake = P.T + 4.5; P.pop(o, '쿨… 음?', 2.5); } }
    });
  }
  P.FX.placeShake = (i, dx, dz, full) => { const p = Number.isInteger(i) && shk[i]; if (!p) return; p.t = P.T; p.dx = dx; p.dz = dz; if (full) for (let j = 0; j < 9; j++) { const a = j * 2.4, r = .4 + j % 3 * .4; P.FX.burst(p.x + Math.sin(a) * r, p.y + 1.5 + j % 4 * .5, p.z + Math.cos(a) * r, 5, .8, 0xf4f8ff, .17); } };
  const om = new THREE.Object3D();
  function drawTrees() {
    shk.forEach((p, i) => {
      const e = P.T - p.t, w = e < 2.2 ? Math.sin(e * 15) * Math.exp(-e * 2) * .2 : 0, l = S.load[i]; if (!w && Math.abs(p.was - l) < .015) return; p.was = w ? -1 : l; // 눈 모자는 옆으로 줄어들어 잎 속에 숨는다
      om.position.set(p.x, p.y, p.z); om.rotation.set(p.rx + p.dz * w, p.yaw, p.rz - p.dx * w, 'XZY'); om.scale.setScalar(p.s); om.updateMatrix(); firM.setMatrixAt(i, om.matrix); const k = p.s * lerp(.5, 1, l); om.scale.set(k, p.s, k); om.updateMatrix(); capM.setMatrixAt(i, om.matrix); firM.instanceMatrix.needsUpdate = capM.instanceMatrix.needsUpdate = true;
    });
  }

  // --- 큰 트리: 들고 온 것은 무엇이든 매단다 ---
  const slots = []; let xm, topM, topB, ornKey = '', xT = -9;
  const coneR = y => 2.45 * (1 - (y - .6) / 5.9);
  const itemToy = (w, v) => { const m = toy('item' + w + (w === 'hat' ? v : ''), w === 'hat' ? HATS[v].map(([k, a, c, p, r, s]) => [k, a, c, [p[0], p[1] - .75, p[2]], r, s]) : ITEMS[w]); m.scale.setScalar(w === 'hat' ? .42 : w === 'sled' ? .7 : 1.25); return m; };
  const okItem = s => { const [w, v] = String(s).split(':'); return w === 'hat' ? Object.hasOwn(HATS, v) : Object.hasOwn(ITEMS, w); };
  function xmas() {
    X.y = heightAt(X.x, X.z) - .15; const g = [['cyl', [.3, .42, 2], DARK, [0, .5, 0]]], cols = ['#e98389', '#7fa8e0', '#f3c063', '#b79be0', '#76c5c9', '#fff3e2'], bulbs = [];
    [[2.35, 2, 1.75], [1.9, 1.9, 2.85], [1.4, 1.75, 3.9], [.9, 1.5, 4.9]].forEach(([r, h, y], i) => { const x = Math.sin(i * 2.3) * .1; g.push(['cone', [r, h, 14], i % 2 ? '#78ab91' : '#6a9c87', [x, y, 0], [0, i, x * .5]], ['cone', [r * .56, h * .52, 14], SNOWC, [x, y + h * .265, 0], [0, i, x * .5]]);
      for (let j = 0, n = 9 - i * 2; j < n; j++) { const a = j / n * TAU + i * .7, yy = y - h * .34; g.push(['ball', [.13 + (j * 7 % 3) * .03, 9], cols[(j + i) % 6], [x + Math.sin(a) * r * .88, yy, Math.cos(a) * r * .88]]); const b = a + PI / n, q = r * .76; bulbs.push([x + Math.sin(b) * q, y - h * .2, Math.cos(b) * q]); } });
    for (let j = 0; j < 7; j++) { const a = j * .9; g.push(['ball', [.8, 9], SNOWC, [Math.sin(a) * 1.1, .12, Math.cos(a) * 1.1], [0, 0, 0], [1, .35, 1]]); }
    g.push(['box', [.6, .5, .5], '#e98389', [1.75, .4, 1.3], [0, .4, .05]], ['box', [.62, .52, .12], CREAM, [1.75, .4, 1.3], [0, .4, .05]], ['box', [.45, .38, .45], '#b79be0', [-1.7, .36, 1.35], [0, -.3, -.08]], ['box', [.1, .4, .47], YEL, [-1.7, .36, 1.35], [0, -.3, -.08]]);
    xm = new THREE.Group(); xm.position.set(X.x, X.y, X.z); xm.rotation.z = .035; P.scene.add(xm); xm.add(toy('placeXmas', g));
    const warm = ['#ffd98a', '#ff9d9d', '#9fd0ff', '#b8f0c0']; const bm = new THREE.Mesh(kit('placeBulbs', bulbs.map((p, i) => ['ball', [.075, 7], warm[i % 4], p])), matNite); xm.add(bm); bulbs.forEach((p, i) => tiny.push([X.x + p[0] * 1.03, X.y + p[1], X.z + p[2] * 1.03, warm[i % 4], 1]));
    topM = toy('itemstar', ITEMS.star, { line: true }); topM.scale.setScalar(1.9); topM.position.set(.1, 5.25, 0); topM.rotation.z = -.28; topB = toy('placeTop', [['ball', [1, 16], SNOWC], ...LOOKS.eyes, ...LOOKS.mouth], { line: true }); xm.add(topM, topB);
    for (let i = 0; i < 12; i++) { const s = new THREE.Group(), a = .5 + i * 2.4, y = 1.25 + (i * 5 % 4) * .75; s.position.set(Math.sin(a) * coneR(y), y, Math.cos(a) * coneR(y)); s.rotation.set(0, a, 0); xm.add(s); slots.push(s); }
    X.col = P.col({ t: 'cyl', x: X.x, z: X.z, y: X.y - 1, r: 1.35, h: 6 });
    P.spot({ id: 'xmas', x: X.x, z: X.z, r: 3.3, label: k => !k.hold ? '트리 흔들기' : k.hold.kind === 'snow' || k.hold.what === 'star' ? '꼭대기에 올리기' : '트리에 달기', can: k => !k.hold || k.hold.kind === 'item' || k.hold.kind === 'snow' && k.hold.tiers.length === 1 && k.hold.r < .5, use: hang });
  }
  function hang(k) {
    const o = k.hold; if (!o) { P.fx('placeJig'); P.sound('chime', X.x, X.z); const s = S.orn.pop(); if (s) { const [w, v] = s.split(':'), f = makeItem(w, X.x + (k.pos.x - X.x) * .6, X.y + 2.5, X.z + (k.pos.z - X.z) * .6, v); f.vel.set((k.pos.x - X.x) * .6, 3, (k.pos.z - X.z) * .6); P.pop(k, '앗, 떨어졌다'); } return; }
    if (o.kind === 'snow' || o.what === 'star') { const r = o.r, was = S.top; drop(o); if (was) { const b = makeBall(X.x, X.y + 6, X.z + 1, was, { eyes: 1, mouth: 1 }); b.vel.set(rnd(2, -2), 2, 3); P.pop(b, '내 자리였는데'); } else if (o.what !== 'star' && room()) { const f = makeItem('star', X.x, X.y + 5.5, X.z + 1.2); f.vel.set(rnd(2, -2), 2, 3); } S.top = o.what === 'star' ? 0 : +clamp(r * 1.6, .25, .55).toFixed(2); P.burst(X.x, X.y + 5.6, X.z, 16, 3, 0xffe08a); }
    else { S.orn.push(o.what === 'hat' ? 'hat:' + o.v : o.what); drop(o); if (S.orn.length > 12) { const [w, v] = S.orn.shift().split(':'); makeItem(w, X.x, X.y + 2.5, X.z + 2.6, v).vel.set(0, 2, 2); } }
    P.fx('placeJig'); P.sound('chime', X.x, X.z); P.emote(k, 'cheer'); P.stick(k, 'ornament'); P.emit('notice', { type: 'party', x: X.x, z: X.z, r: 14, by: k.id });
  }
  P.FX.placeJig = () => { xT = P.T; };
  function drawXmas() {
    const e = P.T - xT; xm.rotation.z = .035 + (e < 2 ? Math.sin(e * 13) * Math.exp(-e * 2.4) * .07 : 0); topM.visible = !S.top; topB.visible = !!S.top; if (S.top) { topB.scale.setScalar(S.top); topB.position.set(.1, 5.5 + S.top * .7, 0); topB.rotation.y = -.4; }
    const key = S.orn.join(); if (key !== ornKey) { ornKey = key; slots.forEach((s, i) => { s.clear(); if (S.orn[i]) s.add(itemToy(...S.orn[i].split(':'))); }); }
  }

  // --- 오두막 --- 앞쪽이 +z 인 자리에서 만들고 돌려 놓는다
  const slab = []; let door, smoke, doorT = -9; const slidT = [-9, -9], roofW = [0, 0], RIDGE = 4.45, EAVE = 2.5, chim = {};
  const roofY = z => EAVE + (1 - Math.min(1, Math.abs(z) / 3.05)) * (RIDGE - EAVE);
  function cabin() {
    const y = C.y = heightAt(C.x, C.z) + .05, l = [], tilt = Math.atan2(RIDGE - EAVE, 3.05), len = Math.hypot(RIDGE - EAVE, 3.05);
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const h = -.45 + i * .39; l.push(['cyl', [.215, .215, 6.9 + (i * 5 % 3) * .1, 8], i % 2 ? '#b98f73' : '#ad846a', [0, h, s * 2.25], [0, 0, PI / 2]], ['cyl', [.215, .215, 4.9 + (i * 7 % 3) * .1, 8], i % 2 ? '#ad846a' : '#b98f73', [s * 3.15, h + .19, 0], [PI / 2, 0, 0]]); }
    for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) l.push(['box', [.3, .46, 4.1 - i * 1.15], i % 2 ? '#b98f73' : '#c39a7d', [s * 3.12, 2.72 + i * .42, 0]]); l.push(['box', [7.3, .14, len + .1], '#8f6f8c', [0, (RIDGE + EAVE) / 2 - .16, s * 1.5], [s * tilt, 0, 0]], ['box', [.16, .26, len + .16], CREAM, [-3.68, (RIDGE + EAVE) / 2 - .12, s * 1.5], [s * tilt, 0, 0]], ['box', [.16, .26, len + .16], CREAM, [3.68, (RIDGE + EAVE) / 2 - .12, s * 1.5], [s * tilt, 0, 0]]); }
    // 굴뚝, 마루, 기둥, 창틀, 문틀, 사다리
    l.push(['box', [.95, 2, .95], '#c98f86', [2.1, RIDGE - .1, 0], [0, 0, .04]], ['box', [1.12, .2, 1.12], '#b57d78', [2.07, RIDGE + .86, 0], [0, 0, .04]], ['box', [.66, .1, .66], '#4d4a5e', [2.06, RIDGE + .95, 0]], ['box', [6.6, .7, 1.7], PALE, [0, -.18, 3.1]]);
    for (let i = 0; i < 6; i++) l.push(['box', [.03, .02, 1.7], WOOD, [-2.7 + i * 1.08, .175, 3.1]]); for (const x of [-3, 3]) l.push(['cyl', [.1, .13, 2.4, 8], DARK, [x, 1.3, 3.1], [0, 0, x * .012]]);
    l.push(['box', [1.24, 2, .16], CREAM, [.35, 1.1, 2.44], [0, 0, .02]], ['box', [1.02, 1.8, .2], '#5f5168', [.35, 1.05, 2.44]]); for (const [x, r] of [[-1.75, -.03], [2.1, .05]]) { l.push(['box', [1.3, 1.1, .14], CREAM, [x, 1.4, 2.44], [0, 0, r]], ['box', [.07, .94, .2], CREAM, [x, 1.4, 2.47], [0, 0, r]], ['box', [1.12, .07, .2], CREAM, [x, 1.4, 2.47], [0, 0, r]], ['box', [1.4, .16, .3], SNOWC, [x, .87, 2.52], [0, 0, r]]); nite.push(...put([['box', [1.12, .94, .18], '#ffd98a', [x, 1.4, 2.44], [0, 0, r]]], C.x, y, C.z, C.yaw)); const [a, b] = wl(C, x, 2.8); halo.push([a, y + 1.4, b, '#ffb45e', .8]); }
    nite.push(...put([['box', [.14, .8, .9], '#ffd98a', [-3.36, 1.5, .1]]], C.x, y, C.z, C.yaw)); for (const z of [-.95, -.45]) l.push(rod([-4.2, -.4, z], [-3.6, 3.95, z], .05, DARK)); for (let i = 0; i < 9; i++) { const k = i / 9 + .06; l.push(rod([lerp(-4.2, -3.6, k), lerp(-.4, 3.95, k), -1], [lerp(-4.2, -3.6, k), lerp(-.4, 3.95, k), -.4], .04, PALE)); }
    for (let i = 0; i < 12; i++) { const r = i < 5 ? 0 : i < 9 ? 1 : 2, n = i - [0, 5, 9][r]; l.push(['cyl', [.17, .17, 1.9, 9], i % 3 ? DARK : '#9a745c', [3.75 + n * .35 + r * .17, .06 + r * .3, -.9], [PI / 2, 0, 0]], ['cyl', [.13, .13, 1.92, 9], '#e6c9a4', [3.75 + n * .35 + r * .17, .06 + r * .3, -.9], [PI / 2, 0, 0]]); } l.push(['ball', [.8, 9], SNOWC, [4.4, .82, -.9], [0, 0, 0], [.75, .2, 1.1]]);
    // 코코아 가게
    l.push(...put([['box', [1.9, .95, .8], '#c39a7d', [0, .3, 0]], ['box', [2.1, .1, 1], PALE, [0, .82, 0]], ['cyl', [.04, .05, 2.2, 6], DARK, [-.95, 1, -.35]], ['cyl', [.04, .05, 2.2, 6], DARK, [.95, 1, -.35]], ...[0, 1, 2, 3, 4].map(i => ['box', [.44, .07, 1.35], i % 2 ? CREAM : '#e98389', [-.88 + i * .44, 2.12, .05], [.24, 0, 0]]), ['cyl', [.27, .22, .34], '#8b95a8', [-.45, 1.04, 0]], ['cyl', [.24, .24, .02], '#7a5142', [-.45, 1.215, 0]], ['ball', [.05, 7], '#fff6ea', [-.5, 1.23, .06]], ['ball', [.05, 7], '#fff6ea', [-.36, 1.23, -.05]], ...[[.2, '#7fa8e0'], [.5, '#f3c063'], [.76, '#8cc49a']].flatMap(([x, c], i) => [['cyl', [.085, .075, .17, 9], c, [x, .96, i % 2 * .16 - .05]], ['cyl', [.07, .07, .02, 9], '#7a5142', [x, 1.045, i % 2 * .16 - .05]], ['ring', [.05, .016], c, [x + .1, .96, i % 2 * .16 - .05]]])], 4.9, 0, 4.4, .25));
    park.push(...put(l, C.x, y, C.z, C.yaw));
    for (const s of [0, 1]) { const q = s ? -1 : 1, m = toy('placeSlab' + s, [['box', [7.2, .24, len - .1], SNOWC, [0, 0, 0]], ...[0, 1, 2, 3, 4, 5].map(i => ['ball', [.62 + (i * 7 % 3) * .06, 10], SNOWC, [-3 + i * 1.2, -.02, q * (len / 2 - .1)], [0, 0, 0], [1.1, .34, .6]]), ['ball', [1.5, 12], SNOWC, [-1.4, .06, 0], [0, 0, 0], [1.4, .16, .8]]]); const g = new THREE.Group(); g.position.set(C.x, y, C.z); g.rotation.y = C.yaw; g.add(m); m.rotation.x = q * tilt; P.scene.add(g); slab.push({ m, q, tilt }); }
    door = toy('placeDoor', [['box', [1, 1.76, .1], '#7fa8a0', [.5, 0, 0]], ['box', [.8, .07, .13], '#6b918c', [.5, .45, 0]], ['box', [.8, .07, .13], '#6b918c', [.5, -.4, 0]], ['ball', [.06, 8], YEL, [.86, -.05, .09]], ['ring', [.2, .06], '#7faf78', [.5, .3, .09]], ['ball', [.05, 7], RED, [.5, .1, .13]]], { shadow: false }); const g = new THREE.Group(); g.position.set(C.x, y, C.z); g.rotation.y = C.yaw; door.position.set(-.15, 1.05, 2.57); g.add(door); P.scene.add(g);
    [chim.x, chim.z] = wl(C, 2.07, 0); chim.y = y + RIDGE + .95; smoke = crowd('placeSmoke', [['ball', [.3, 9], '#f3f3f8']], Array.from({ length: 7 }, () => ({ x: 0, y: -50, z: 0 })), false); smoke.frustumCulled = false;
    P.col({ t: 'box', x: C.x, z: C.z, y: y - 1, hx: 3.35, hz: 2.45, h: 3.4, yaw: C.yaw, wall: true }); C.roof = P.col({ t: 'box', x: C.x, z: C.z, y: y + EAVE - .15, hx: 3.75, hz: 3.05, h: 2, yaw: C.yaw, top: (a, b) => y + roofY(b) });
    chim.col = P.col({ t: 'box', x: chim.x, z: chim.z, y: y + 3, hx: .5, hz: .5, h: RIDGE - 3 + .95, yaw: C.yaw }); const [px, pz] = wl(C, 0, 3.1); P.col({ t: 'box', x: px, z: pz, y: y - 1, hx: 3.3, hz: .85, h: 1.17, yaw: C.yaw });
    for (const s of [-3, 3]) { const [a, b] = wl(C, s, 3.1); P.col({ t: 'cyl', x: a, z: b, y, r: .13, h: 2.4 }); } const [wx, wz] = wl(C, 4.45, -.9), [sx, sz] = wl(C, 4.9, 4.4), [lx, lz] = wl(C, -4.4, -.7), [cx, cz] = wl(C, 5.1, 5.4); P.col({ t: 'box', x: wx, z: wz, y: y - 1, hx: .9, hz: .95, h: 1.85, yaw: C.yaw }); P.col({ t: 'box', x: sx, z: sz, y: y - 1, hx: 1.02, hz: .45, h: 1.87, yaw: C.yaw + .25 });
    P.spot({ id: 'ladder', x: lx, z: lz, y, r: 1.5, label: '지붕에 오르기', use: k => { const [a, b] = wl(C, -2.9, .1); P.warp(k, a, y + RIDGE + .2, b); P.sound('creak', lx, lz); P.stick(k, 'roof'); } });
    P.spot({ id: 'chimney', x: chim.x, z: chim.z, y: chim.y - .5, r: 1.5, label: '굴뚝에 쏙', can: k => k.pos.y > y + 3.4, use: chimneyIn });
    P.spot({ id: 'cocoa', x: cx, z: cz, r: 1.6, label: '코코아 마시기', use: k => { P.emote(k, 'cheer', 2.5); P.fx('placeSteam', k.id); P.pop(k, pick(['앗 뜨거… 맛있다', '마시멜로 하나 더!', '속이 뜨끈해요', '후… 후…'])); P.sound('ding', cx, cz, .5); P.stick(k, 'cocoa'); P.emit('notice', { type: 'food', x: cx, z: cz, r: 12, by: k.id }); } });
  }
  function chimneyIn(b) { // 굴뚝으로 들어간 것은 문으로 나온다
    if (b.held || (b.sootT || 0) > P.T) return; b.sootT = P.T + 1.5; P.burst(chim.x, chim.y + .2, chim.z, 16, 3, 0x5d5a70, .12); const [x, z] = wl(C, .35, 3.25), s = Math.sin(C.yaw), c = Math.cos(C.yaw); P.fx('placeDoor'); P.sound('cough', x, z); P.burst(x, C.y + .9, z, 26, 4, 0x55516a, .13);
    if (b.kind === 'kid') { if (b.hold) letGo(b); P.warp(b, x, C.y + .3, z); P.kick(b, s * 7, 3.5, c * 7); P.form(b, 'flop', 2); P.pop(b, pick(['콜록콜록', '산타는 대단해요', '까매졌나요?'])); P.stick(b, 'chimney'); } else { b.pos.set(x, C.y + .3, z); b.vel.set(s * 8, 3, c * 8); b.shot = false; }
    P.emit('notice', { type: 'crash', x, z, r: 14, by: b.id });
  }
  P.FX.placeDoor = () => { doorT = P.T; }; const steams = []; P.FX.placeSteam = id => { if (steams.length < 12) steams.push({ id, t: P.T + 5, n: 0 }); };
  P.FX.placeRoof = s => { if (s !== 0 && s !== 1) return; slidT[s] = P.T; const k = P.me.pos, [x, z] = lw(C, k.x, k.z); if (k.y > C.y + EAVE - .3 && Math.abs(x) < 3.9 && Math.abs(z) < 3.2) { P.look.yaw = C.yaw + (s ? PI : 0); P.look.pitch = .62; P.look.idle = 0; } }; // 카메라가 지붕 밑에 갇히지 않게 위쪽에서 본다
  function stepRoof(dt) {
    const on = [[], []]; for (const b of P.bodies) { if (b.held || b.pos.y < C.y + EAVE - .3 || b.pos.y > C.y + 6.5) continue; const [x, z] = lw(C, b.pos.x, b.pos.z); if (Math.abs(x) > 3.9 || Math.abs(z) > 3.2) continue; if (Math.hypot(b.pos.x - chim.x, b.pos.z - chim.z) < .55 && b.pos.y > chim.y - .1 && b.vel.y < 1) { chimneyIn(b); continue; } if (b.pos.y < C.y + roofY(z) + .25) on[z < 0 ? 1 : 0].push(b); }
    for (const s of [0, 1]) {
      S.roof[s] = Math.min(1, S.roof[s] + dt * (.012 + P.snowing * .02)); if (!on[s].length || S.roof[s] < .5) { roofW[s] = 0; continue; } roofW[s] += dt; if (roofW[s] < .9) continue; roofW[s] = 0; S.roof[s] = 0; P.fx('placeRoof', s); const q = s ? -1 : 1, ox = Math.sin(C.yaw) * q, oz = Math.cos(C.yaw) * q; P.sound('slide', C.x, C.z); P.sound('whoosh', C.x, C.z);
      for (const b of on[s]) { if (b.kind === 'kid') { P.form(b, 'flop', 2.4); P.kick(b, ox * 8, 2, oz * 8); P.pop(b, pick(['어어어', '내려갑니다', '지붕이 움직여요'])); P.stick(b, 'roof'); } else { b.vel.x += ox * 7; b.vel.z += oz * 7; } }
      later(.75, () => { for (const x of [-2.4, 0, 2.4]) { const [a, b] = wl(C, x, q * 4.2); P.fx('pile', a, b, 1.7, 1.9); P.burst(a, C.y + .4, b, 9, 3, 0xf4f8ff, .15); } P.sound('poof', C.x, C.z); for (const b of [...P.bodies]) { const [x, z] = lw(C, b.pos.x, b.pos.z); if (b.kind === 'kid' && !b.form && b.pos.y < C.y + 1.6 && Math.abs(x) < 3.6 && z * q > 2.6 && z * q < 5.2) { P.form(b, 'lump', 4); P.pop(b, '지붕이 재채기했나'); } } });
    }
  }
  function drawCabin() {
    slab.forEach(({ m, q, tilt }, s) => { const e = P.T - slidT[s], l = S.roof[s], u = e < 1 ? e * e * 4.2 : 0; m.visible = e < 1 || l > .04; const mid = (RIDGE + EAVE) / 2, k = e < 1 ? 1 : l; m.scale.set(1, lerp(.3, 1, k), 1); m.position.set(0, mid + .1 - u * Math.sin(tilt) - (u > 2 ? (u - 2) * .8 : 0), q * (1.55 + u * Math.cos(tilt))); });
    const e = P.T - doorT; door.rotation.y = -(e < 1.8 ? smooth(0, .12, e) * smooth(1.8, 1, e) * 1.9 + Math.sin(e * 14) * .1 * Math.exp(-e * 3) : 0);
    for (let i = 0; i < 7; i++) { const u = (P.T * .16 + i / 7) % 1; o3.position.set(chim.x + Math.sin(u * 5 + i) * .25 + P.wind.x * u * 1.3, chim.y + .1 + u * 3.6, chim.z + P.wind.z * u * 1.3); o3.scale.setScalar((.7 + u * 1.7 + Math.sin(i * 5) * .2) * smooth(0, .12, u) * smooth(1, .6, u) + 1e-3); o3.rotation.set(0, 0, 0); o3.updateMatrix(); smoke.setMatrixAt(i, o3.matrix); } smoke.instanceMatrix.needsUpdate = true;
    for (let i = steams.length - 1; i >= 0; i--) { const q = steams[i], b = P.body(q.id); if (!b || P.T > q.t) { steams.splice(i, 1); continue; } if (P.T > q.n) { q.n = P.T + .22; for (const d of [-1, 1]) P.FX.burst(b.pos.x + Math.sin(b.yaw) * .25 + Math.cos(b.yaw) * d * .27, b.pos.y + .95, b.pos.z + Math.cos(b.yaw) * .25 - Math.sin(b.yaw) * d * .27, 1, .9, 0xffffff, .075); } }
  }

  // --- 연못: 낚시, 얇은 얼음, 얼음 미끄럼틀 ---
  let bob, fishT = 0; const thinM = [], CH = { x: 16.4, z: -1, l: 3.6, hi: 3.35 }, ROD = [];
  const chuteY = lx => ICEY + (CH.hi - ICEY) * Math.pow(clamp((lx + CH.l) / (2 * CH.l), 0, 1), 1.12);
  function pond() {
    for (const [x, z, r, a, y] of [[-4, 8, 3, 4, .3], [-4, 2.2, 2.9, 4.4, 3.3], [3, 12, 4.5, 2, 1], [4, -3, 5, 1.6, 2.2], [-7, -2, 2, 5, 0]]) park.push(['ring', [r, .025, a], '#e6f5fb', [x, ICEY - .012, z], eul(y, PI / 2)]);
    const { x, z } = HOLE; park.push(['cyl', [.52, .52, .02, 18], '#3f5f88', [x, ICEY + .005, z]], ...[...Array(9)].map((_, i) => ['ball', [.17 + i % 3 * .03, 8], i % 2 ? ICE : SNOWC, [x + Math.sin(i * .7) * .6, ICEY, z + Math.cos(i * .7) * .6], [0, i, 0], [1, .55, .8]]));
    park.push(...put([['cyl', [.3, .27, .09, 12], PALE, [0, .46, 0], [.04, 0, .05]], ...[0, 1, 2].map(i => ['cyl', [.035, .045, .5, 6], DARK, [Math.sin(i * 2.1) * .19, .22, Math.cos(i * 2.1) * .19], [Math.cos(i * 2.1) * -.2, 0, Math.sin(i * 2.1) * .2]]), ['cyl', [.24, .2, .4, 10], '#7fa8e0', [.75, .2, .35], [0, 0, .06]], ['ring', [.24, .03], CREAM, [.74, .4, .35], [PI / 2, 0, 0]], ['cone', [.12, .3, 4], '#5f97b0', [.75, .5, .35], [PI, 0, .3]]], x + 1.75, ICEY, z + .5));
    ROD.push([x + 1.1, .3, z - .7], [x + .1, 1.75, z - .05]); park.push(rod(...ROD, .028, DARK), ['ball', [.16, 8], SNOWC, [x + 1.1, .28, z - .7]]); P.col({ t: 'cyl', x: x + 1.75, z: z + .5, y: 0, r: .26, h: .72 });
    bob = toy('placeBob', [['ball', [.09, 10], RED, [0, .03, 0]], ['ball', [.088, 10], CREAM, [0, 0, 0]], ['cyl', [.012, .012, .14, 5], '#45416a', [0, .15, 0]]], { shadow: false }); const line = new THREE.Mesh(kit('placeLine', [['cyl', [.007, .007, 1, 4], '#fff8ec', [0, .5, 0]]]), matToy); bob.line2 = line; line.position.set(x + .1, 0, z - .05); P.scene.add(bob, line);
    P.spot({ id: 'fish', x: x + 1.2, z: z + .1, r: 1.7, label: () => ['낚시하기', '기다리는 중…', '지금 당겨요!'][S.fish.p], can: k => !S.fish.p || S.fish.k === k.id, use: k => { const f = S.fish; if (!f.p) { if (k.hold) letGo(k); f.k = k.id; f.p = 1; fishT = P.T + rnd(5, 2); P.sound('splash', x, z, .4); P.pop(k, '…'); } else if (f.p === 2) land_(k); else { fishT = P.T + rnd(5, 2.5); P.pop(k, '너무 일찍 당겼다'); } } });
    for (const p of S.thin) { const g = [toy('placeThin', [['cyl', [1.1, 1.1, .016, 18], '#6fa3c4'], ['cyl', [.7, .7, .016, 14], '#6fa3c4', [.75, -.001, .3]], ['cyl', [.65, .65, .016, 14], '#6fa3c4', [-.65, -.001, -.55]], ['cyl', [.6, .6, .02, 14], '#5688b0', [.1, .001, 0]]], { shadow: false }), toy('placeCrack', [0, 1, 2, 3, 4, 5, 6].flatMap(i => { const a = i * .9 + i % 2 * .2, b = a + .35; return [['box', [.05, .012, .7], '#f4fbff', [Math.sin(a) * .35, 0, Math.cos(a) * .35], [0, a, 0]], ['box', [.035, .012, .55], '#f4fbff', [Math.sin(a) * .7 + Math.sin(b) * .25, 0, Math.cos(a) * .7 + Math.cos(b) * .25], [0, b, 0]]]; }), { shadow: false }), toy('placeWater', [['cyl', [1.15, 1.15, .02, 18], '#3a5580'], ...[0, 1, 2, 3, 4, 5, 6].map(i => ['cyl', [.2, .24, .07, 5], ICE, [Math.sin(i * .9) * (.75 + i % 2 * .3), .02, Math.cos(i * .9) * (.75 + i % 2 * .3)], [.1 * (i % 3 - 1), i, .1]])], { shadow: false })]; g.forEach((m, i) => { m.visible = false; m.position.y = ICEY + .012 + i * .012; P.scene.add(m); }); thinM.push(g); }
    // 미끄럼틀. 올라가는 계단은 동쪽
    const c = CH, n = 9, hy = heightAt(c.x + 8.6, c.z); for (let i = 0; i < n; i++) { const a = -c.l + i * 2 * c.l / n, b = a + 2 * c.l / n, ya = chuteY(a), yb = chuteY(b), t = Math.atan2(yb - ya, b - a), m = [c.x + (a + b) / 2, (ya + yb) / 2 - .11, c.z]; park.push(['box', [Math.hypot(b - a, yb - ya) + .05, .2, 1.4], i % 2 ? '#b2def0' : ICE, m, [0, 0, t]]); for (const s of [-1, 1]) park.push(rod([c.x + a, ya + .06, c.z + s * .78], [c.x + b, yb + .06, c.z + s * .78], .13, SNOWC, 8)); if (i > 3 && i % 2 === 0) park.push(['box', [.7, ya + .5, 1.2], '#d5e6f4', [c.x + (a + b) / 2, ya / 2 - .5, c.z]]); }
    const tx = c.x + c.l + .7; park.push(['box', [1.5, 3.4, 1.7], '#d5e6f4', [tx, c.hi - 1.72, c.z]], ['box', [1.6, .16, 1.8], SNOWC, [tx, c.hi - .07, c.z]]); const d1 = .5 + (c.hi - hy - .45) / .8, dl = d1 + 3.75, stair = d => d < .5 ? c.hi : d < d1 ? c.hi - (d - .5) * .8 : hy + .45 - (d - d1) * .28; // 눈밭과 만나는 곳은 완만해야 걸어서 올라설 수 있다(걸음마다 .02 이하)
    for (let i = 0, n = Math.ceil(dl / .45); i < n; i++) park.push(['box', [.5, .9, 1.5], i % 2 ? '#dfeaf6' : SNOWC, [tx + .95 + i * .45, stair(i * .45 + .2) - .45, c.z], [0, 0, i % 3 * .02 - .02]]);
    park.push(rod([tx + .5, c.hi, c.z + .8], [tx + .5, c.hi + 1.5, c.z + .85], .05, DARK), ['box', [.62, .4, .04], '#f3c063', [tx + .2, c.hi + 1.28, c.z + .84], [0, 0, .1]]);
    CH.col = P.col({ t: 'box', x: c.x, z: c.z, y: -1, hx: c.l, hz: .85, h: 4, top: chuteY, vx: -3 }); P.col({ t: 'box', x: tx, z: c.z, y: -1, hx: .75, hz: .85, h: c.hi + 1 }); P.col({ t: 'box', x: tx + .75 + dl / 2, z: c.z, y: -1, hx: dl / 2, hz: .78, h: 4, top: a => stair(a + dl / 2) });
  }
  function land_(k) { // 낚은 것이 날아온다
    const f = S.fish, { x, z } = HOLE, r = Math.random(), dx = k.pos.x - x, dz = k.pos.z - z; f.p = 0; f.k = ''; P.burst(x, .4, z, 18, 4, 0x9fd0ee, .08); P.sound('splash', x, z); if (r < .1 || !room()) return P.pop(k, '……', 2.5); P.emote(k, 'cheer', 1.2);
    if (r < .22) { const m = makeMan(x, z, [.3, .23, .17], { hat: 'beanie' }); m.pos.y = .6; m.vel.set(dx * 1.3, 8, dz * 1.3); m.dizzy = 2; P.pop(m, '수영 중이었는데요', 3); return; }
    const [w, v, t] = r < .53 && P.bodies.filter(b => b.what === 'fishy').length < 4 ? ['fishy', undefined, '물고기다!'] : r < .74 ? ['hat', 'boot', '장화… 한 짝'] : r < .88 ? ['hat', pick(['santa', 'top', 'pot', 'fish', 'cone']), '누가 잃어버렸지'] : ['nose', undefined, '당근이 왜 여기서']; const o = makeItem(w, x, .6, z, v); o.vel.set(dx * 1.4, 8, dz * 1.4); o.mine = 1; P.pop(k, t, 2.5); if (w === 'fishy') { o.end = P.T + 60; P.stick(k, 'fishslap'); }
  }
  P.FX.placeBite = () => { S.fish.p = 2; P.FX.burst(HOLE.x, .35, HOLE.z, 8, 2.4, 0x9fd0ee, .06); };
  function slap(o, k) { P.sound('slap', k.pos.x, k.pos.z); P.burst(k.pos.x, k.pos.y + .95, k.pos.z, 6, 2.5, 0x9fd0ee, .05); P.pop(k, pick(['찰싹!', '비린내…', '물고기가 때렸어요'])); P.stick(k, 'fishslap'); P.emit('notice', { type: 'party', x: k.pos.x, z: k.pos.z, r: 9, by: k.id }); o.slapT = P.T + 3; }
  function dunk(b) { // 물에 빠졌다 나온다
    if ((b.wetT || 0) > P.T || b.held) return; b.wetT = P.T + 2.5; const a = rnd(TAU), x = Math.sin(a) * 3.5, z = Math.cos(a) * 3.5; P.burst(b.pos.x, .4, b.pos.z, 22, 5, 0x9fd0ee, .1); P.sound('splash', b.pos.x, b.pos.z);
    if (b.kind === 'kid') { P.form(b, 'ice', 5); P.kick(b, x, 7.5, z); P.pop(b, pick(['꽁꽁', '차, 차가워', '얼음이 됐어요'])); P.stick(b, 'thinice'); P.emit('notice', { type: 'fall', x: b.pos.x, z: b.pos.z, r: 14, by: b.id }); return; }
    b.vel.set(x, 6.5, z); b.ground = false; if (isMan(b)) { const t = b.tiers.shift(); for (const k in t.acc) if (k !== 'eyes' && k !== 'mouth') spill(k, t.acc[k], b.pos.x, .8, b.pos.z); size(b); b.dizzy = 2; P.pop(b, pick(['다리가 녹았어요', '키가 줄었네', '시원하다'])); } else if (b.tiers) { b.tiers[0].r *= .7; if (b.tiers[0].r < .16) drop(b); else size(b); } else if (b.kind === 'npc') P.pop(b, '어푸');
  }
  function stepPond(dt) {
    const f = S.fish; if (f.p) { const k = P.body(f.k); if (!k || k.form || Math.hypot(k.pos.x - HOLE.x, k.pos.z - HOLE.z) > 3.6) { f.p = 0; f.k = ''; } else if (P.T > fishT) { if (f.p === 1) { f.p = 2; fishT = P.T + 1.7; P.fx('placeBite'); P.sound('ding', HOLE.x, HOLE.z); P.pop(k, '왔다!', 1.4); } else { f.p = 1; fishT = P.T + rnd(5, 2); P.pop(k, '놓쳤다…'); } } }
    const warm = P.heat > .5 && P.act?.phase !== 'play';
    S.thin.forEach((p, i) => {
      if (p.o > 0) { p.o -= dt; if (p.o <= 0) { p.o = p.c = p.k = 0; } else for (const b of [...P.bodies]) if (b.pos.y < .5 && Math.hypot(b.pos.x - p.x, b.pos.z - p.z) < .95) dunk(b); return; }
      if (warm && p.k <= 0) { const a = rnd(TAU), r = rnd(11, 2), x = Math.sin(a) * r, z = 5 + Math.cos(a) * r, q = S.thin[1 - i]; if (Math.hypot(x - HOLE.x, z - HOLE.z) < 4 || q.k && Math.hypot(x - q.x, z - q.z) < 5 || P.near(x, z, 2.5)) return; Object.assign(p, { x: +x.toFixed(1), z: +z.toFixed(1), c: 0 }); }
      if (!warm && p.k <= 0) return; p.k = clamp(p.k + (warm ? dt / 7 : -dt / 7), 0, 1); if (p.k < .7) { p.c = 0; return; }
      let w = 0; for (const b of P.bodies) if (!b.held && b.pos.y < .5 && Math.hypot(b.pos.x - p.x, b.pos.z - p.z) < 1.15) w += b.mass; const was = p.c; p.c = clamp(p.c + (w > 34 ? dt / 1.5 : -dt * .5), 0, 1); if (was < .3 && p.c >= .3 || was < .7 && p.c >= .7) P.sound('crack', p.x, p.z, .6);
      if (p.c >= 1) { p.o = 11; P.sound('crack', p.x, p.z); P.burst(p.x, .3, p.z, 14, 4, 0xcfeafa, .12); }
    });
    for (const b of P.bodies) {
      if (b.kind === 'kid' && !b.form && !b.ride && !b.held && Math.abs(b.pos.z - CH.z) < .9 && b.pos.x > CH.x - CH.l + .8 && b.pos.x < CH.x + CH.l - .35 && Math.abs(b.pos.y - chuteY(b.pos.x - CH.x)) < .25) { P.form(b, 'flop', 2.4); P.sound('whoosh', b.pos.x, b.pos.z); }
      if (b.what === 'fishy' && !b.dead) {
        if (b.held) { if ((b.slapT || 0) < P.T && P.T - b.born > 2) { slap(b, b.held); b.slapT = P.T + rnd(7, 4); } }
        else if (b.ground && (b.hopT || 0) < P.T) { b.hopT = P.T + rnd(1.3, .35); b.vel.set(rnd(2.4, -2.4), rnd(5, 2.8), rnd(2.4, -2.4)); b.ground = false; b.yaw = rnd(TAU); P.sound('pat', b.pos.x, b.pos.z, .3); if ((b.slapT || 0) < P.T) { const k = P.near(b.pos.x, b.pos.z, .85, q => q.kind === 'kid' && Math.abs(q.pos.y - b.pos.y) < 1); if (k) slap(b, k); } }
      }
    }
    for (const b of [...P.bodies]) { if (b.what === 'fishy' && b.end && P.T > b.end && !b.held) { P.burst(b.pos.x, b.pos.y + .2, b.pos.z, 8, 2, 0x9fd0ee); drop(b); } else if (b.what === 'birdie' && b.wake) { if (P.T > b.wake && !b.up) { b.up = 1; if (b.held) letGo(b.held); P.pop(b, '다 잤다', 1.5); P.sound('squeak', b.pos.x, b.pos.z); b.vel.y = 3; b.ground = false; b.float = -.22; } if (b.up) { b.yaw += dt * 3; b.vel.x = Math.sin(b.yaw * .3) * 3; if (b.pos.y > 26) drop(b); } } }
  }
  function drawPond(dt) {
    const p = S.fish.p, y = p === 2 ? ICEY - .05 + Math.sin(P.T * 24) * .05 : ICEY + .05 + Math.sin(P.T * 2.2) * .015; bob.position.set(HOLE.x + .1, y, HOLE.z - .05); bob.rotation.z = p === 2 ? Math.sin(P.T * 19) * .5 : .12; bob.line2.position.y = y + .1; bob.line2.scale.y = 1.72 - y - .1;
    S.thin.forEach((p, i) => { const [a, b, c] = thinM[i], k = a.k = damp(a.k || 0, p.k, 5, dt), q = b.k = damp(b.k || 0, p.c, 7, dt); a.visible = k > .03 && !p.o; b.visible = q > .06 && !p.o; c.visible = p.o > 0; for (const m of thinM[i]) { m.position.x = p.x; m.position.z = p.z; } a.scale.set(k, 1, k); b.scale.set(.3 + q * .8, 1, .3 + q * .8); });
    for (const b of P.bodies) if (b.what === 'fishy') b.mesh.children[0].rotation.set(0, Math.sin(P.T * 21) * .28, b.ground ? 1.3 + Math.sin(P.T * 17) * .25 : 0);
  }

  // --- 눈 요새: 한 줄에 세 덩이, 한 덩이는 두 번 버틴다 ---
  const wall = []; let brick;
  function fort() {
    for (let i = 0; i < 14; i++) { const s = i < 7 ? -1 : 1, d = i % 7 - 3, x = -40 + s * (4.5 + d * d * .035), z = 4 + d * .95, yaw = s * -.07 * d; wall.push({ x, z, yaw, y: heightAt(x, z) - .12, fall: 0, n: 3, was: -1, col: P.col({ t: 'box', x, z, y: heightAt(x, z) - 1, hx: .29, hz: .5, h: 1 + 3 * .47, yaw }) }); }
    brick = crowd('placeBrick', [['box', [.54, .44, .92], '#e4ecf8'], ['box', [.46, .5, .84], SNOWC], ['box', [.6, .36, .84], SNOWC]], Array.from({ length: 42 }, () => ({ x: -40, y: 1, z: 4, s: 8 }))); brick.computeBoundingSphere();
    for (const s of [-1, 1]) {
      const x = -40 + s * 6.6, y = heightAt(x, 6.6), c = s < 0 ? BLUE : '#e98389'; park.push(rod([x, y - .5, 6.8], [x + .12, y + 3, 6.8], .055, DARK), ...[0, 1, 2].map(i => ['box', [.34, .62 - i * .09, .05], c, [x + .3 + i * .31, y + 2.6 - i * .04, 6.8 + Math.sin(i * 1.8) * .07], [0, i % 2 ? -.35 : .35, -.06]]), ['ball', [.1, 8], YEL, [x + .12, y + 3.05, 6.8]]);
      const px = -40 + s * 6.3, py = heightAt(px, 2); for (let r = 0; r < 3; r++) for (let i = 0; i < [6, 3, 1][r]; i++) { const a = i * TAU / [6, 3, 1][r] + r, q = [.3, .15, 0][r]; park.push(['ball', [.15, 9], SNOWC, [px + Math.sin(a) * q, py + .1 + r * .21, 2 + Math.cos(a) * q]]); } park.push(['box', [.95, .12, .95], PALE, [px, py - .05, 2], [0, .2, .02]]); P.col({ t: 'cyl', x: px, z: 2, y: py - 1, r: .4, h: 1.3 });
      P.spot({ id: 'ammo' + s, x: px, z: 2, r: 1.5, label: '눈뭉치 집기', can: k => !k.hold, use: k => { if (!room()) return P.tell(k, '눈뭉치가 다 나갔어요'); hands(k, makeBall(k.pos.x, k.pos.y + .5, k.pos.z, .13)); P.sound('scoop', px, 2, .6); } });
      const o = s < 0 ? 0 : 7, bad = () => wall.some((w, i) => i >= o && i < o + 7 && S.wall[i] < 6); P.spot({ id: 'mend' + s, x: -40 + s * 4.8, z: 4, r: 4, label: '벽 고치기', can: k => k.hold?.kind === 'snow' && k.hold.tiers.length === 1 && bad(), use: k => { let j = -1, d = 99; for (let i = o; i < o + 7; i++) if (S.wall[i] < 6) { const e = Math.hypot(wall[i].x - k.pos.x, wall[i].z - k.pos.z); if (e < d) { d = e; j = i; } } if (j < 0) return; drop(k.hold); S.wall[j] = Math.min(6, S.wall[j] + 2); P.sound('pat', wall[j].x, wall[j].z); P.burst(wall[j].x, wall[j].y + 1, wall[j].z, 8, 1.6); } });
    }
  }
  function chip(i, n) { const w = wall[i], b = Math.ceil(S.wall[i] / 2); S.wall[i] = Math.max(0, S.wall[i] - n); const l = b - Math.ceil(S.wall[i] / 2); P.burst(w.x, w.y + b * .4, w.z, 6 + l * 9, 2.5 + l, 0xf4f8ff, .1 + l * .04); P.sound(l ? 'poof' : 'splat', w.x, w.z); if (l) P.fx('pile', w.x, w.z, .9, .25 * l); }
  function drawFort(dt) {
    wall.forEach((w, i) => { const hp = S.wall[i], n = Math.ceil(hp / 2); if (n < w.n) w.fall = .47 * (w.n - n); if (w.was === hp && w.fall < .004) return; w.n = n; w.was = hp; w.fall = w.fall < .004 ? 0 : damp(w.fall, 0, 9, dt); w.col.off = !n; w.col.h = 1 + n * .47;
      for (let j = 0; j < 3; j++) { const top = j === n - 1 && hp % 2; o3.position.set(w.x + Math.sin(i * 5 + j * 3) * .03, w.y + .22 + j * .47 + w.fall, w.z); o3.rotation.set(top ? .1 : 0, w.yaw + Math.sin(i * 3 + j * 7) * .06 + (top ? .3 : 0), Math.sin(i + j * 4) * .03); o3.scale.setScalar(j < n ? top ? .84 : 1 : 0); o3.updateMatrix(); brick.setMatrixAt(i * 3 + j, o3.matrix); } brick.instanceMatrix.needsUpdate = true; }); o3.rotation.set(0, 0, 0);
  }

  // --- 이글루 ---
  let dome;
  function igloo() {
    const y = IG.y = heightAt(IG.x, IG.z) - .2, lo = [], up = [], RR = 2.65;
    for (let i = 0; i < 6; i++) { const f = .1 + i * .245, n = Math.max(5, Math.round(16 * Math.cos(f))), w = TAU * RR * Math.cos(f) / n; for (let j = 0; j < n; j++) { const a = (j + i % 2 * .5) / n * TAU, d = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); if (i < 2 && d < .5) continue; (i < 2 ? lo : up).push(['box', [w * .95, .6, .4], (i * 3 + j * 5) % 4 ? SNOWC : '#dfe9f7', [Math.sin(a) * RR * Math.cos(f), RR * Math.sin(f), Math.cos(a) * RR * Math.cos(f)], eul(a, -f)]); } }
    for (let j = 0; j < 14; j++) { const a = .62 + j * (TAU - 1.24) / 13; lo.push(['box', [1.1, 1.1, .42], j % 3 ? SNOWC : '#dfe9f7', [Math.sin(a) * RR, -.38, Math.cos(a) * RR], [0, a, 0]]); } for (const x of [-1.15, 1.15]) lo.push(['box', [.38, 1.1, 1.16], '#dfe9f7', [x, -.2, 2.91]]);
    up.push(['cyl', [.62, .75, .3, 9], SNOWC, [0, RR - .05, 0], [.04, 0, .03]]); for (let q = 0; q < 2; q++) for (let j = 0; j < 7; j++) { const a = (j - 3) * .5; (j > 1 && j < 5 ? up : lo).push(['box', [.56, .34, .56], (j + q) % 3 ? SNOWC : '#dfe9f7', [Math.sin(a) * 1.12, .35 + Math.cos(a) * 1.3, 2.62 + q * .58], [0, 0, -a]]); }
    lo.push(['box', [2, .42, 1], '#cfdff2', [-.1, .32, -1.45]], ['box', [1.85, .14, .9], '#d8a58c', [-.1, .58, -1.45], [0, 0, .02]], ['box', [.9, .16, .92], '#e98389', [.35, .62, -1.45], [0, 0, .02]], ['ball', [.3, 10], CREAM, [-.8, .7, -1.45], [0, 0, 0], [.75, .4, 1.1]], ['box', [.5, .5, .5], WOOD, [1.35, .35, -.75], [0, .5, 0]], ['cyl', [.13, .15, .06, 8], '#6d679f', [1.35, .63, -.75]], ['cone', [.17, .14, 8], '#6d679f', [1.35, .95, -.75]], ['cyl', [1.3, 1.3, .03, 16], '#b79be0', [0, .29, .25]], ['cyl', [.9, .9, .035, 16], CREAM, [0, .295, .25]]);
    park.push(...put(lo, IG.x, y, IG.z, IG.yaw)); nite.push(...put([['ball', [.12, 9], '#ffd98a', [1.35, .77, -.75]]], IG.x, y, IG.z, IG.yaw)); const [hx, hz] = wl(IG, 1.35, -.75); halo.push([hx, y + .8, hz, '#ffb45e', 1]); const [dx, dz] = wl(IG, 0, 2.6); halo.push([dx, y + .8, dz, '#ffb45e', .7]);
    dome = toy('placeDome', up); dome.position.set(IG.x, y, IG.z); dome.rotation.y = IG.yaw; P.scene.add(dome);
    for (let i = 0; i < 14; i++) { const a = IG.yaw + .54 + i * (TAU - 1.08) / 13; P.col({ t: 'cyl', x: IG.x + Math.sin(a) * 2.6, z: IG.z + Math.cos(a) * 2.6, y: y - 1, r: .33, h: 2.7 }); } for (const s of [-1, 1]) { const [a, b] = wl(IG, s * 1.2, 2.95); P.col({ t: 'cyl', x: a, z: b, y: y - 1, r: .32, h: 2.2 }); }
    P.col({ t: 'cyl', x: IG.x, z: IG.z, y: y + 1.75, r: 2.1, h: 1, top: (a, b) => y + Math.sqrt(Math.max(1, 8 - a * a - b * b)) }); const [bx, bz] = wl(IG, -.1, -1.45); P.col({ t: 'box', x: bx, z: bz, y: y - 1, hx: 1, hz: .5, h: 1.67, yaw: IG.yaw });
    P.spot({ id: 'nap', x: bx, z: bz, y, r: 1.7, label: '낮잠 자기', use: k => { if (k.form) return; const [hx, hz] = wl(IG, .5, -1.45); P.warp(k, hx, y + .72, hz); P.to(k, 'placeYaw', +(IG.yaw + PI / 2).toFixed(2)); P.form(k, 'flop', 6.5); ['5분만…', '쿨쿨', '당근… 더 주세요', '쿨…', '잘 잤다!'].forEach((t, i) => later(.3 + i * 1.5, () => { if (i === 4 || k.form === 'flop') P.pop(k, t, 1.3); })); } });
  }

  // --- 글씨 있는 판: 그림판 한 장을 잘라 쓴다 ---
  const PLACES = [['썰매 언덕', 0, -24], ['얼음 연못', 0, 5], ['오두막', 30, 34], ['눈싸움터', -40, 4], ['이글루', -28, 38], ['눈 대포', 40, 4], ['종탑', 40, -28]], cv = document.createElement('canvas'), panels = []; let atlas; cv.width = cv.height = 1024;
  function paint() {
    const g = cv.getContext('2d'); g.clearRect(0, 0, 1024, 1024); g.textAlign = 'center'; g.textBaseline = 'middle'; const text = (t, x, y, s, c = '#5a4250') => { g.font = `${s}px Jua, "Apple SD Gothic Neo", sans-serif`; g.fillStyle = c; g.fillText(t, x, y); }, oval = (x, y, a, b, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); g.fill(); };
    // 얼굴 내미는 판
    g.fillStyle = '#fff3e2'; g.beginPath(); g.roundRect(0, 0, 640, 480, 34); g.fill(); g.fillStyle = '#a8cdec'; g.beginPath(); g.roundRect(14, 14, 612, 452, 26); g.fill(); oval(320, 500, 460, 120, '#eef3fb'); for (let i = 0; i < 26; i++) oval(30 + i * 97 % 590, 24 + i * 61 % 330, 5, 5, '#ffffff');
    oval(200, 432, 128, 104, '#fbfcff'); oval(200, 300, 98, 82, '#fbfcff'); oval(200, 239, 86, 84, '#fbfcff'); g.fillStyle = '#6d679f'; g.save(); g.translate(206, 150); g.rotate(-.09); g.fillRect(-82, -4, 164, 18); g.fillRect(-52, -88, 104, 88); g.fillStyle = '#f3c063'; g.fillRect(-52, -24, 104, 18); g.restore(); g.fillStyle = '#e98389'; g.beginPath(); g.roundRect(124, 304, 152, 30, 14); g.fill(); g.fillRect(232, 314, 32, 74); for (const [y, c] of [[366, '#ef9f4e'], [402, '#58b9bd'], [438, '#e98389']]) oval(196, y, 10, 10, c);
    oval(440, 372, 118, 150, '#5b6590'); oval(440, 400, 84, 118, '#fbfcff'); oval(440, 239, 92, 92, '#5b6590'); oval(328, 372, 24, 78, '#5b6590', .5); oval(552, 350, 24, 78, '#5b6590', -.9); oval(402, 470, 40, 14, '#ef9f4e'); oval(480, 470, 40, 14, '#ef9f4e'); oval(440, 132, 62, 34, '#fbfcff'); oval(404, 118, 36, 32, '#fbfcff'); oval(474, 116, 38, 34, '#fbfcff'); oval(440, 100, 38, 34, '#fbfcff'); g.fillStyle = '#dfe6f4'; g.fillRect(386, 142, 108, 18); text('여기서 찰칵', 118, 50, 34, '#4d4a78');
    g.globalCompositeOperation = 'destination-out'; oval(200, 239, 61, 61, '#000'); oval(440, 239, 61, 61, '#000'); g.globalCompositeOperation = 'source-over';
    const plank = (x, y, w, h) => { g.fillStyle = '#d9b694'; g.beginPath(); g.roundRect(x, y, w, h, 22); g.fill(); g.strokeStyle = '#b98f73'; g.lineWidth = 5; for (let i = 1; i < 3; i++) { g.beginPath(); g.moveTo(x + 16, y + h * i / 3); g.bezierCurveTo(x + w * .3, y + h * i / 3 + 7, x + w * .6, y + h * i / 3 - 7, x + w - 16, y + h * i / 3 + 3); g.stroke(); } };
    plank(644, 4, 376, 250); text('얼음 위에서', 832, 58, 48); text('춤추지 마시오', 832, 122, 48); text('(잘 추면 괜찮아요)', 832, 196, 35, '#a25a5e'); plank(644, 264, 376, 200); text('눈사람', 832, 322, 74, '#a25a5e'); text('놀이터', 832, 406, 74);
    for (let i = 0; i < 14; i++) { const x = i % 3 * 341 + 4, y = 484 + (i / 3 | 0) * 106, w = 332, h = 92, l = i % 2; g.save(); if (l) { g.translate(2 * x + w, 0); g.scale(-1, 1); } g.fillStyle = ['#dcb998', '#d3ad8b', '#e2c3a3'][i / 2 % 3 | 0]; g.beginPath(); g.moveTo(x + 10, y); g.lineTo(x + w - 52, y + 3); g.lineTo(x + w, y + h / 2); g.lineTo(x + w - 52, y + h); g.lineTo(x, y + h - 5); g.closePath(); g.fill(); g.strokeStyle = '#a9826a'; g.lineWidth = 5; g.stroke(); g.restore(); text(PLACES[i >> 1][0], x + w / 2 + (l ? 16 : -16), y + h / 2 + 3, 50); }
    if (atlas) atlas.needsUpdate = true;
  }
  function panel(u, v, w, h, sw, sh, x, y, z, yaw, roll = 0) { const g = new THREE.PlaneGeometry(sw, sh), a = g.attributes.uv; for (let i = 0; i < 4; i++) a.setXY(i, (u + a.getX(i) * w) / 1024, 1 - (v + (1 - a.getY(i)) * h) / 1024); const e = new THREE.Euler(0, yaw, roll, 'YXZ'); panels.push(g.applyMatrix4(new THREE.Matrix4().compose(new V(x, y, z), new THREE.Quaternion().setFromEuler(e), new V(1, 1, 1)))); }
  function signs() {
    for (const [x, z, l] of [[-4.6, 34.6, [0, 1, 4, 3]], [15.5, 30.5, [2, 5, 1]], [-20, 23, [3, 4, 1]], [26, -8, [6, 5, 0]]]) {
      const y = heightAt(x, z); park.push(['cyl', [.07, .1, 3, 8], DARK, [x, y + .8, z], [.03, 0, -.04]], ['ball', [.16, 9], SNOWC, [x + .06, y + 2.32, z], [0, 0, 0], [1, .6, 1]]); P.col({ t: 'cyl', x, z, y: y - 1, r: .12, h: 3.2 });
      l.forEach((i, j) => { const [, px, pz] = PLACES[i], m = Math.hypot(px - x, pz - z), dx = (px - x) / m, dz = (pz - z) / m, a = Math.atan2(-dz, dx), h = y + 2 - j * .4, cx = x + dx * .42, cz = z + dz * .42, nx = Math.sin(a) * .1, nz = Math.cos(a) * .1, t = Math.sin(j * 3 + x) * .06; for (const b of [0, 1]) { const q = i * 2 + b, s = b ? -1 : 1; panel(q % 3 * 341 + 1, 481 + (q / 3 | 0) * 106, 338, 98, 1.3, .377, cx + nx * s, h, cz + nz * s, a + b * PI, t * s); } });
    }
    { const y = heightAt(-9.5, 17.6); park.push(rod([-10.1, y - .5, 17.9], [-10.1, y + 1.1, 17.9], .06, DARK), rod([-8.9, y - .5, 17.6], [-8.9, y + 1.1, 17.6], .06, DARK), ['box', [1.75, 1.15, .06], WOOD, [-9.5, y + 1.05, 17.77], [0, .24, .05]]); panel(642, 2, 380, 254, 1.75, 1.17, -9.48, y + 1.05, 17.84, .24, .05); P.col({ t: 'box', x: -9.5, z: 17.77, y: y - 1, hx: .85, hz: .1, h: 2.6, yaw: .24 }); }
    // 사진 판. 뒤에 디딤판이 있어 얼굴 높이가 늘 맞는다
    const y = PH.y = heightAt(PH.x, PH.z) + .5; // 발밑 눈보다 .4 넘게 높아야 눈 비탈에 밀려 미끄러지지 않는다
    panel(0, 0, 640, 480, 2.6, 1.95, PH.x, y + .975, PH.z, PH.yaw); const [bx, bz] = wl(PH, 0, -.55); park.push(...put([['box', [2.4, .9, .9], PALE, [0, -.45, -.55]], ['box', [.09, 2.9, .09], DARK, [-1.22, .6, -.08]], ['box', [.09, 2.9, .09], DARK, [1.22, .6, -.08]], ['ball', [.5, 9], SNOWC, [-.7, 1.98, -.02], [0, 0, 0], [1.2, .2, .3]], ['ball', [.4, 9], SNOWC, [.5, 1.98, -.02], [0, 0, 0], [1.3, .2, .3]]], PH.x, y, PH.z, PH.yaw));
    P.col({ t: 'box', x: bx, z: bz, y: y - 1, hx: 1.2, hz: .45, h: 1, yaw: PH.yaw }); P.col({ t: 'box', x: PH.x + Math.sin(PH.yaw) * .1, z: PH.z + Math.cos(PH.yaw) * .1, y: y - 1, hx: 1.3, hz: .05, h: 2.9, yaw: PH.yaw });
    P.spot({ id: 'photo', x: bx, z: bz, r: 1.9, label: '얼굴 내밀기', can: k => !k.form && lw(PH, k.pos.x, k.pos.z)[1] < -.1, use: k => { const s = lw(PH, k.pos.x, k.pos.z)[0] < 0 ? -1 : 1, [a, b] = wl(PH, s * .49, -.27); P.warp(k, a, y + .05, b); P.to(k, 'placeFace'); later(1.3, () => { P.burst(PH.x, y + 2.1, PH.z, 14, 3, 0xfff3b0, .05); P.sound('tick', PH.x, PH.z); P.pop(k, pick(['치즈…', '김치이', '눈 감았어요']), 1.8); P.emit('notice', { type: 'party', x: PH.x, z: PH.z, r: 9, by: k.id }); }); } });
    const m = new THREE.Mesh(THREE.mergeGeometries(panels), new THREE.MeshLambertMaterial({ map: atlas = new THREE.CanvasTexture(cv), alphaTest: .5, side: THREE.DoubleSide })); atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 4; m.castShadow = m.receiveShadow = true; m.material.shadowSide = THREE.DoubleSide; P.scene.add(m);
  }
  P.FX.placeYaw = (id, a) => { const b = P.body(id); if (b && Number.isFinite(a)) b.yaw = a; };
  P.FX.placeFace = id => { const b = P.body(id); if (!b) return; b.yaw = PH.yaw; if (b !== P.me) return; P.look.yaw = PH.yaw + PI; const old = P.shot, end = P.T + 3.2, f = () => { if (P.T > end || Math.hypot(b.pos.x - PH.x, b.pos.z - PH.z) > 1.6) { if (P.shot === f) P.shot = old; return old?.() || null; } return { x: lerp(PH.x, b.pos.x, .8), y: PH.y + .72, z: lerp(PH.z, b.pos.z, .8), dist: 3.5, yaw: PH.yaw + PI, pitch: .02 }; }; P.shot = f; };

  // --- 가로등, 깃발 줄, 울타리, 의자 ---
  const matNite = new THREE.MeshBasicMaterial({ vertexColors: true }), dayC = new THREE.Color(0xa7b3c4), nightC = new THREE.Color(0xffffff); let glowA, glowB, pool, poolI = 0, tinyC;
  function garland(a, b, sag, n) { // 늘어진 줄에 깃발과 전구
    const at_ = k => [lerp(a[0], b[0], k), lerp(a[1], b[1], k) - sag * 4 * k * (1 - k), lerp(a[2], b[2], k)], yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]), cs = ['#e98389', '#f3c063', '#8cc49a', '#7fa8e0', '#b79be0'];
    for (let i = 0; i < n; i++) { park.push(rod(at_(i / n), at_((i + 1) / n), .014, CREAM, 4)); const p = at_((i + .5) / n); if (i % 2) { nite.push(['ball', [.075, 7], '#ffd98a', [p[0], p[1] - .09, p[2]]]); tiny.push([p[0], p[1] - .09, p[2], '#ffc06a', 0]); } else park.push(['cone', [.17, .34, 3], cs[i / 2 % 5], [p[0], p[1] - .17, p[2]], eul(yaw, PI), [1, 1, .15]]); }
  }
  function lamps() {
    LAMPS.forEach(([x, z], i) => { const y = heightAt(x, z), t = Math.sin(i * 7) * .05; park.push(...put([['cyl', [.055, .085, 3.1, 8], '#6d679f', [0, .95, 0], [0, 0, t]], ['cyl', [.2, .13, .1, 8], '#6d679f', [-t * 2.4, 2.45, 0]], ['cone', [.3, .24, 8], '#6d679f', [-t * 2.6, 2.98, 0]], ['ball', [.27, 9], SNOWC, [-t * 2.6, 3.05, 0], [0, 0, 0], [1, .45, 1]]], x, y, z, i)); const q = [x - t * 2.5 * Math.cos(i), y + 2.68, z + t * 2.5 * Math.sin(i)]; nite.push(['cyl', [.19, .15, .38, 8], '#ffe0a0', q]); halo.push([...q, '#ffb45e', 1.25]); P.col({ t: 'cyl', x, z, y: y - 1, r: .11, h: 4 }); });
    const top = (x, z, h) => [x, heightAt(x, z) + h, z]; for (const s of [-4.2, 4.2]) { const p = top(s, 37, 3.5); park.push(rod([s, p[1] - 4, 37], p, .09, DARK, 8), ['ball', [.2, 9], SNOWC, p, [0, 0, 0], [1, .7, 1]]); P.col({ t: 'cyl', x: s, z: 37, y: p[1] - 4.5, r: .13, h: 4.5 }); } garland(top(-4.2, 37, 3.4), top(4.2, 37, 3.4), .35, 16);
    { const y = heightAt(0, 37) + 2.62; panel(642, 262, 380, 204, 1.8, .966, 0, y, 37.2, 0, -.03); park.push(['box', [1.8, .95, .05], WOOD, [0, y, 37.15], [0, 0, -.03]], rod([-.6, y + .4, 37], [-.6, y + .75, 37], .015, CREAM, 4), rod([.6, y + .4, 37], [.6, y + .75, 37], .015, CREAM, 4)); }
    garland(top(4.2, 37, 3.4), [X.x - .2, heightAt(X.x, X.z) + 4.6, X.z + .6], .3, 6); garland([X.x + .4, heightAt(X.x, X.z) + 4.4, X.z], top(14, 33, 2.85), .5, 12); garland(top(14, 33, 2.85), top(20.5, 38.5, 2.85), .55, 12); garland(top(20.5, 38.5, 2.85), (q => [q[0], C.y + 2.45, q[1]])(wl(C, 3, 3.2)), .5, 12);
    const fence = []; for (const [sx, sz, y] of [[0, 1, 0], [1, 0, PI / 2], [-1, 0, PI / 2], [0, -1, 0]]) { for (let u = -50.5; u < 51; u += 3) { if (sz < 0 && Math.abs(u) < 26) continue; const x = sx * 52 + (sx ? 0 : u), z = sz * 52 + (sz ? 0 : u), e = .1, h = heightAt(x, z), sl = (sx ? heightAt(x, z + 1.4) - heightAt(x, z - 1.4) : heightAt(x + 1.4, z) - heightAt(x - 1.4, z)) / 2.8; fence.push({ x, y: h - e, z, yaw: y, rz: sx ? 0 : Math.atan(sl) + rr(-.03, .03), rx: sx ? -Math.atan(sl) + rr(-.03, .03) : rr(-.08, .08) }); }
      if (sz >= 0) { const c = { t: 'box', x: sx * 52, z: sz * 52, y: -6, hx: sx ? .1 : 52, hz: sz ? .1 : 52, h: 12, top: (a, b) => heightAt(c.x + clamp(a, -52, 52), c.z + clamp(b, -52, 52)) + .8 }; P.col(c); } }
    crowd('placeFence', [['box', [.16, 1.5, .14], WOOD, [-1.42, .3, 0], [0, 0, .05]], ['box', [.15, 1.35, .14], WOOD, [0, .25, 0], [0, 0, -.06]], ['box', [3.05, .13, .07], PALE, [0, .72, .08], [0, 0, .025]], ['box', [3.05, .13, .07], PALE, [0, .32, .08], [0, 0, -.03]], ['ball', [.14, 7], SNOWC, [-1.44, 1.07, 0], [0, 0, 0], [1, .6, 1]], ['ball', [.13, 7], SNOWC, [.03, .94, 0], [0, 0, 0], [1, .6, 1]], ['box', [2.6, .06, .11], SNOWC, [.1, .81, .08], [0, 0, .025]]], fence, false);
    for (const [x, z, yaw] of [[-7, 24.6, PI - .3], [17.6, 14.5, -2.2], [22.4, 41.8, 2], [-16.5, 38.8, 2.9], [-17.8, 8, 1.7]]) { const y = heightAt(x, z); park.push(...put([['box', [1.7, .09, .5], PALE, [0, .42, 0], [0, 0, .02]], ['box', [1.7, .3, .07], PALE, [0, .78, -.26], [-.15, 0, -.02]], ['box', [.1, .9, .5], '#6d679f', [-.68, 0, 0]], ['box', [.1, .9, .5], '#6d679f', [.68, 0, 0]], ['ball', [.45, 9], SNOWC, [.4, .47, -.03], [0, 0, 0], [1, .22, .5]], ['ball', [.5, 9], SNOWC, [-.2, .95, -.29], [0, 0, 0], [1.4, .14, .2]]], x, y, z, yaw)); P.col({ t: 'box', x, z, y: y - 1, hx: .85, hz: .3, h: 1.47, yaw }); }
  }
  function lights() { // 밤에만 켜지는 것
    const q = document.createElement('canvas'); q.width = q.height = 64; const g = q.getContext('2d'), d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(.25, 'rgba(255,255,255,.42)'); d.addColorStop(.6, 'rgba(255,255,255,.1)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); const map = new THREE.CanvasTexture(q), add_ = { map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, fog: false };
    const dots = (l, size) => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(l.flatMap(p => p.slice(0, 3)), 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(l.flatMap(p => new THREE.Color(p[3]).toArray()), 3)); const m = new THREE.Points(b, new THREE.PointsMaterial({ ...add_, size })); P.scene.add(m); return m; };
    glowA = dots(halo, 4.6); glowB = dots(tiny, 1.1); tinyC = glowB.geometry.attributes.color.array.slice(); P.scene.add(new THREE.Mesh(kit('placeNite', nite), matNite));
    const l = [...LAMPS, wl(C, .2, 4.6), [X.x, X.z + 2.4]]; pool = new THREE.Mesh(THREE.mergeGeometries(l.map(([x, z]) => new THREE.PlaneGeometry(8, 8, 10, 10).rotateX(-PI / 2).translate(x, 0, z))), new THREE.MeshBasicMaterial({ ...add_, vertexColors: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); pool.frustumCulled = false; pool.n = l.length; pool.renderOrder = 1; P.scene.add(pool); for (let i = 0; i < pool.n; i++) lay();
  }
  function lay() { const a = pool.geometry.attributes.position; for (let i = poolI * 121, e = i + 121; i < e; i++) a.setY(i, heightAt(a.getX(i), a.getZ(i)) + .07); a.needsUpdate = true; poolI = (poolI + 1) % pool.n; } // 등불 빛은 눈의 높이를 따라 깔린다
  function drawLights() {
    const k = P.nightK || 0; matNite.color.copy(dayC).lerp(nightC, k); glowA.visible = glowB.visible = pool.visible = k > .02; if (k <= .02) return; glowA.material.opacity = k * .75; pool.material.color.set(0xffa850).multiplyScalar(.3 * k); glowB.material.opacity = k * .9; lay();
    const c = glowB.geometry.attributes.color; for (let i = 0; i < tiny.length; i++) { const w = tiny[i][4] ? .25 + .75 * smooth(-.3, .5, Math.sin(P.T * 2.2 + i * 2.1)) : .8; c.setXYZ(i, tinyC[i * 3] * w, tinyC[i * 3 + 1] * w, tinyC[i * 3 + 2] * w); } c.needsUpdate = true;
  }

  // --- 처음에 놓여 있는 것(주인만) ---
  P.seed = () => {
    if (P.bodies.some(isMan)) return;
    for (const [x, z, r, a] of [[-6, 34, [.62, .46, .33], { nose: 1, scarf: 1, hat: 'bucket' }], [-7.5, 40.5, [.34, .43], { arms: 1, hat: 'cone' }], [5.6, 38.8, [.5, .42, .36, .28], { nose: 1, buttons: 1 }], [9.5, 41.5, [.78, .3], { hat: 'top', arms: 1 }], [-2.6, 29.5, [.42, .32, .24], { hat: 'beanie', nose: 1 }], [17, 35.5, [.55, .5, .27], { hat: 'pot', arms: 1, scarf: 1 }]]) makeMan(x, z, r, a).yaw = Math.atan2(-x, 42 - z);
    const lie = (w, x, z, v) => makeItem(w, x, heightAt(x, z) + .1, z, v); lie('hat', -4.5, 44, 'santa'); lie('hat', 22, 31.5, 'top'); lie('hat', -15, 24, 'bucket'); lie('nose', 2.6, 35, 0); lie('nose', -20, 33.5); lie('nose', 18, 9); lie('arms', 5, 29); lie('arms', -14, 40); lie('scarf', -1.8, 25.5); lie('scarf', 26, 40); lie('buttons', 3, 44.5); lie('buttons', -24, 20);
    for (const [x, z, r] of [[2.2, 39.5, .22], [-2.4, 38.6, .34], [1.6, 32.5, .45], [-8, 30.5, .28]]) makeBall(x, heightAt(x, z), z, r);
  };

  let tidy = 0;
  P.mod({
    id: 'place',
    init() {
      P.FX.pile ||= (x, z, r, v) => deposit(x, z, r, v); trees(); xmas(); cabin(); pond(); fort(); igloo(); lamps(); paint(); signs(); lights(); const m = toy('placePark', park); m.frustumCulled = false; P.scene.add(m); document.fonts?.load('40px Jua', '눈').then(paint, () => {});
      P.on('bump', e => { const a = e.a, c = e.col; if (!c || !P.host || a.dead) return; const t = shk.findIndex(p => p.col === c), w = wall.findIndex(p => p.col === c); if (t < 0 && w < 0 && c !== X.col) return; if (t >= 0) shakeTree(t, -e.nx, -e.nz); if (c === X.col && e.v > 6) P.fx('placeJig'); if (w >= 0 && e.v > 5.5) chip(w, a.shot ? 1 : a.kind === 'kid' || a.r > .3 ? 4 : 2); if (a.shot && a.kind === 'snow') { P.burst(a.pos.x, a.pos.y + a.r, a.pos.z, 10, 3); P.sound('splat', a.pos.x, a.pos.z); drop(a); } });
      P.on('hit', e => { if (P.host && e.what === 'fishy' && e.to.kind === 'kid') slap({}, e.to); });
      if (P.host) P.seed();
    },
    step(dt) {
      for (let i = waits.length - 1; i >= 0; i--) if (P.T >= waits[i][0]) waits.splice(i, 1)[0][1]();
      S.load.forEach((l, i) => { if (l < 1) S.load[i] = Math.min(1, l + dt * (.01 + P.snowing * .03)); }); stepRoof(dt); stepPond(dt);
      if (P.T > tidy) { tidy = P.T + 6; if (P.snowing > .1 && Math.random() < .3) { const i = S.wall.findIndex(h => h < 6); if (i >= 0) S.wall[i]++; } const l = P.bodies.filter(b => b.mine && !b.held && P.T - b.born > 40 && !P.players.some(k => k.pos.distanceTo(b.pos) < 8)); if (l.length > 6) drop(l[0]); } // 오래된 것부터 치운다
    },
    draw(dt) {
      drawTrees(); drawXmas(); drawCabin(); drawPond(dt); drawFort(dt); drawLights(); const q = p => Math.hypot(p.x - IG.x, p.z - IG.z) < 2.75 && p.y < IG.y + 2.2; dome.visible = !q(P.me.pos) && !q(P.cam.position);
    },
    pack: () => ({ l: S.load.map(l => Math.round(l * 9)).join(''), o: S.orn, t: S.top, w: S.wall.join(''), h: S.thin.map(p => [p.x, p.z, +p.k.toFixed(1), +p.c.toFixed(1), Math.ceil(p.o)]), r: S.roof.map(v => +v.toFixed(1)), f: [S.fish.k, S.fish.p] }),
    unpack(j) {
      const n = (v, a, b) => Number.isFinite(+v) ? clamp(+v, a, b) : a; if (!j) return;
      S.load = S.load.map((_, i) => n(j.l?.[i], 0, 9) / 9); S.wall = S.wall.map((_, i) => n(j.w?.[i], 0, 6) | 0); S.orn = Array.isArray(j.o) ? j.o.slice(0, 12).filter(okItem).map(String) : []; S.top = n(j.t, 0, .6); S.roof = [0, 1].map(i => n(j.r?.[i], 0, 1)); S.fish = { k: String(j.f?.[0] ?? '').slice(0, 40), p: n(j.f?.[1], 0, 2) | 0 };
      S.thin.forEach((p, i) => { const h = j.h?.[i] || []; p.x = n(h[0], -14, 14); p.z = n(h[1], -10, 20); p.k = n(h[2], 0, 1); p.c = n(h[3], 0, 1); p.o = n(h[4], 0, 11); });
    }
  });
  P.place = { S, shk, wall, C, IG, PH, X, HOLE, CH, chim }; // 다른 파일과 시험이 자리를 찾을 때
}
