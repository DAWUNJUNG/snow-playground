'use strict';
// 하늘, 빛, 내리는 눈, 화면 글자, 반복
const cvs = $('c'), gl = new THREE.WebGLRenderer({ canvas: cvs, antialias: true, powerPreference: 'high-performance' });
gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.16; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap;
const cam = P.cam = new THREE.PerspectiveCamera(55, 1, .1, 420), sun = new THREE.DirectionalLight(0xffffff, 2), hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1), SH = PHONE ? 16 : 24;
sun.castShadow = true; sun.shadow.mapSize.setScalar(PHONE ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -SH, right: SH, top: SH, bottom: -SH, near: 1, far: 120 }); sun.shadow.normalBias = .05; sun.shadow.bias = -.0005; sun.shadow.radius = 2.4; P.scene.add(sun, sun.target, hemi);
P.scene.fog = new THREE.Fog(0xffffff, 40, 190);
// 시간에 따른 색: [시각, 위쪽 하늘, 지평선, 햇빛, 햇빛 세기, 위 빛, 아래 빛, 둘레 빛 세기]
const DAY = [[0, 0x8f9fd0, 0xf5c9b8, 0xffc9a0, 1.5, 0xc3c9ea, 0xa58f9c, 1.25], [.1, 0x86b5e2, 0xdcebf5, 0xfff0d8, 2.3, 0xd3e4fa, 0xb3b3c4, 1.4], [.25, 0x74aee2, 0xd8ebf6, 0xfff7ea, 2.6, 0xd6e8fc, 0xb9bccb, 1.45], [.4, 0x7aaee0, 0xe3e9ee, 0xffe2b8, 2.1, 0xd0daf2, 0xb5a8b4, 1.3], [.5, 0x6d76b5, 0xf0ab9c, 0xffa98a, 1.2, 0xb5b0dc, 0x957f9c, 1.15], [.57, 0x3b4482, 0x8a7cb0, 0x9fb0ea, .5, 0x8f95cc, 0x5d5c8c, 1.05], [.75, 0x232b5c, 0x4d5892, 0xaebfff, 1.05, 0x7f8cc8, 0x4c5488, 1.1], [.92, 0x3a4584, 0x9285b4, 0xaab6ec, .6, 0x969dd0, 0x62608f, 1.1], [1, 0x8f9fd0, 0xf5c9b8, 0xffc9a0, 1.5, 0xc3c9ea, 0xa58f9c, 1.25]];
const c1 = new THREE.Color(), c2 = new THREE.Color(), mixC = (o, a, b, k) => o.copy(c1.set(a)).lerp(c2.set(b), k);
const skyU = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, n: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec3 d; uniform vec3 a, b; uniform float n; float h(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  void main(){ vec3 v = normalize(d); float k = smoothstep(0., .55, v.y); vec3 c = mix(b, a, k); vec3 g = floor(v * 90.), f = fract(v * 90.) - .5; c += step(.9972, h(g)) * smoothstep(.32, .05, length(f)) * n * smoothstep(.05, .3, v.y); gl_FragColor = vec4(c, 1.);\n#include <colorspace_fragment>\n}` })); sky.frustumCulled = false; sky.renderOrder = -9; P.scene.add(sky);
function face(c, ring, eyes) { // 해와 달의 멍한 얼굴
  const q = document.createElement('canvas'); q.width = q.height = 256; const g = q.getContext('2d'); g.translate(128, 128); if (ring) { g.fillStyle = ring; for (let i = 0; i < 10; i++) { g.rotate(TAU / 10); g.beginPath(); g.moveTo(-15, -82); g.lineTo(3, -120); g.lineTo(17, -80); g.fill(); } }
  g.fillStyle = c; g.beginPath(); g.arc(0, 0, 76, 0, TAU); g.fill(); g.fillStyle = eyes; g.beginPath(); g.ellipse(-24, -8, 6, 9, 0, 0, TAU); g.ellipse(28, -11, 7, 9, 0, 0, TAU); g.fill(); g.strokeStyle = eyes; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-8, 22); g.quadraticCurveTo(4, 29, 17, 20); g.stroke(); g.fillStyle = '#ee9d8d88'; g.beginPath(); g.ellipse(-46, 14, 11, 7, 0, 0, TAU); g.ellipse(49, 11, 11, 7, 0, 0, TAU); g.fill();
  const t = new THREE.CanvasTexture(q); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, fog: false, depthWrite: false, toneMapped: false })); s.scale.setScalar(42); s.renderOrder = -8; P.scene.add(s); return s;
}
const sunF = face('#ffe08a', '#ffc861', '#6b4a3a'), moonF = face('#f3efd6', null, '#4d4a78');
// 내리는 눈: 카메라 둘레 상자 안에서 돌고 돈다
const FL = PHONE ? 2200 : 7000, flakeU = { uBox: { value: new V(40, 24, 40) }, uDrift: { value: new V() }, uT: { value: 0 }, uPx: { value: 500 }, uC: { value: new THREE.Color(0xffffff) } };
const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(Float32Array.from({ length: FL * 3 }, () => Math.random()), 3)); fg.setAttribute('aR', new THREE.BufferAttribute(Float32Array.from({ length: FL * 4 }, () => Math.random()), 4));
const flakes = new THREE.Points(fg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: flakeU, vertexShader: `uniform vec3 uBox, uDrift; uniform float uT, uPx; attribute vec4 aR; varying float vA; void main(){ float k = aR.w < .5 ? 1. : 2.; vec3 p = position * uBox + uDrift * k; p.xz += .35 * sin(uT * (.6 + aR.x) + aR.yz * 6.283); vec3 rel = mod(p - cameraPosition, uBox) - .5 * uBox; vec4 mv = viewMatrix * vec4(cameraPosition + rel, 1.); float d = max(-mv.z, .01); gl_Position = projectionMatrix * mv; gl_PointSize = min(mix(.035, .085, aR.y) * uPx / d, 14.); vA = smoothstep(.6, 2., d) * (1. - smoothstep(.4, .5, length(rel.xz) / uBox.x)); }`,
  fragmentShader: 'varying float vA; uniform vec3 uC; void main(){ float r = length(gl_PointCoord - .5); gl_FragColor = vec4(uC, vA * smoothstep(.5, .3, r) * .92);\n#include <colorspace_fragment>\n}' })); flakes.frustumCulled = false; P.scene.add(flakes);
// 튀는 눈가루
const PN = PHONE ? 260 : 600, puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial(), PN), pf = Array.from({ length: PN }, () => ({ t: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0, life: 1 })), o3 = new THREE.Object3D(); let pi = 0;
puffs.frustumCulled = false; puffs.castShadow = false; for (let i = 0; i < PN; i++) puffs.setColorAt(i, c1.set(0xffffff)); P.scene.add(puffs);
P.FX.burst = (x, y, z, n, v, c, s) => { for (let i = 0; i < n; i++) { const p = pf[pi]; puffs.setColorAt(pi, c1.set(c)); pi = (pi + 1) % PN; const a = rnd(TAU), u = rnd(1, -.1), q = Math.sqrt(Math.max(0, 1 - u * u)), w = v * rnd(1, .35); Object.assign(p, { t: 0, life: rnd(1.1, .5), x, y, z, vx: Math.cos(a) * q * w, vy: u * w + 1, vz: Math.sin(a) * q * w, s: s * rnd(1.3, .6) }); } puffs.instanceColor.needsUpdate = true; };
function drawPuffs(dt) { for (let i = 0; i < PN; i++) { const p = pf[i]; if (p.s) { p.t += dt; p.vy -= 9 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.t > p.life) p.s = 0; } o3.position.set(p.x, p.y, p.z); o3.scale.setScalar(p.s ? p.s * (1 - (p.t / p.life) ** 3) : 0); o3.updateMatrix(); puffs.setMatrixAt(i, o3.matrix); } puffs.instanceMatrix.needsUpdate = true; }

// --- 화면 글자 ---
let msgT; P.FX.say = t => { $('msg').textContent = t; $('msg').classList.add('on'); clearTimeout(msgT); msgT = setTimeout(() => $('msg').classList.remove('on'), 2600); }; P.FX.tell = (id, t) => { if (id === P.me?.id) P.FX.say(t); };
P.menu = (label, f) => { const b = document.createElement('button'); b.textContent = label; b.onclick = () => { b.blur(); f(b); }; $('menu').append(b); return b; };
// 자주 쓰는 것만 밖에 두고 나머지는 「더보기」에 모은다
function tidy() {
  const m = $('menu'), more = document.createElement('details'), box = document.createElement('div'); more.id = 'more'; more.innerHTML = '<summary aria-label="더보기" title="더보기">≡</summary>'; more.append(box);
  const n = b => b.title || b.textContent, main = ['친구 부르기', '가게', '놀거리', '스티커 책']; for (const b of [...m.children]) if (!main.some(k => n(b).includes(k)) && !b.dataset.main) box.append(b); for (const k of main) { const b = [...m.children].find(b => n(b).includes(k)); if (b) m.append(b); } m.append(more);
  addEventListener('pointerdown', e => { if (!more.contains(e.target)) more.open = false; }); box.addEventListener('click', () => { more.open = false; }); more.addEventListener('keydown', e => { if (e.key === 'Escape') { more.open = false; more.firstElementChild.focus(); } });
}
const tags = []; function drawTags() { // 이름과 말풍선
  let n = 0; for (const b of P.bodies) { const bub = b.bubT > P.T ? b.bub : null, nm = b.kind === 'kid' && b !== P.me && b.name; if (!bub && !nm) continue; tmp.set(b.pos.x, b.pos.y + b.h + .45, b.pos.z); const d = tmp.distanceTo(cam.position); if (d > 34) continue; tmp.project(cam); if (tmp.z > 1 || Math.abs(tmp.x) > 1.1 || Math.abs(tmp.y) > 1.1) continue; if (n >= 26) break;
    const e = tags[n] ||= $('tags').appendChild(document.createElement('div')); n++; const t = bub || nm, c = bub ? 'bub' : 'nm'; if (e.textContent !== t) e.textContent = t; if (e.className !== c) e.className = c; e.style.color = bub ? '' : COATS[b.coat]; e.style.transform = `translate(${(tmp.x + 1) / 2 * innerWidth}px,${(1 - tmp.y) / 2 * innerHeight}px) translate(-50%,-100%) scale(${clamp(9 / d, .6, 1)})`; e.hidden = false; }
  for (; n < tags.length; n++) tags[n].hidden = true;
}
let lA = '', lB = ''; function drawButtons() { const a = choose(P.me)[1], b = labelB(); if (a !== lA) $('bA').lastChild.textContent = lA = a; if (b !== lB) { $('bB').lastChild.textContent = lB = b; $('bB').hidden = !b; $('bB').classList.toggle('hot', !!spotFor(P.me)); } }

// --- 시간과 날씨 ---
const DAYLEN = 240; P.isNight = () => P.tod > .53 && P.tod < .97;
function sky_(dt) {
  if (P.host) { const was = P.isNight(); P.tod = (P.tod + dt / DAYLEN) % 1; if (P.isNight() !== was) P.emit(was ? 'day' : 'night', {}); const g = P.gust = Math.max(0, P.gust - dt * .25), a = P.T * .05; P.wind.set(Math.cos(a) * (.8 + g * 9), 0, Math.sin(a * .7) * (.8 + g * 9)); }
  P.heat = clamp(Math.sin(P.tod * TAU) * 1.4 - .45, 0, 1) * (P.snowing > .6 ? .2 : 1); let i = 1; while (DAY[i][0] < P.tod) i++; const A = DAY[i - 1], B = DAY[i], k = (P.tod - A[0]) / (B[0] - A[0]);
  mixC(skyU.a.value, A[1], B[1], k); mixC(skyU.b.value, A[2], B[2], k); mixC(sun.color, A[3], B[3], k); sun.intensity = lerp(A[4], B[4], k) * clamp(Math.abs(P.tod - .535) * 40, 0, 1) * clamp(Math.abs(P.tod - .965) * 40, 0, 1); mixC(hemi.color, A[5], B[5], k); mixC(hemi.groundColor, A[6], B[6], k); hemi.intensity = lerp(A[7], B[7], k); P.scene.fog.color.copy(skyU.b.value); P.scene.fog.near = P.snowing > .6 ? 15 : 40; P.scene.fog.far = lerp(190, 75, smooth(.5, 1, P.snowing)); const nite = clamp((lerp(A[4], B[4], 0), P.isNight() ? Math.min(P.tod - .53, .97 - P.tod) * 12 : 0), 0, 1); skyU.n.value = nite; P.nightK = nite; snowU.uLitK.value = Math.PI / Math.max(.3, sun.intensity); snowU.uScatter.value.copy(skyU.a.value).multiplyScalar(.13); flakeU.uC.value.copy(hemi.color).lerp(c1.set(0xffffff), .6);
  const nt = P.tod > .535 && P.tod < .965, ang = nt ? (P.tod - .535) / .43 * Math.PI : ((P.tod + .035) % 1) / .57 * Math.PI, sx = Math.cos(ang) * .85, sy = Math.max(.22, Math.sin(ang)), sz = .42; tmp.set(sx, sy, sz).normalize(); const f = P.me.pos, tex = SH * 2 / sun.shadow.mapSize.x; sun.target.position.set(Math.round(f.x / tex) * tex, Math.round(f.y), Math.round(f.z / tex) * tex); sun.position.copy(sun.target.position).addScaledVector(tmp, 60);
  sky.position.copy(cam.position); sunF.visible = !nt; moonF.visible = nt; (nt ? moonF : sunF).position.set(Math.cos(ang) * 190, Math.sin(ang) * 120 + 8, -200).add(cam.position);
  flakeU.uT.value = P.T; const u = flakeU.uDrift.value, q = flakeU.uBox.value; u.x = (u.x + P.wind.x * dt) % q.x; u.y = (u.y - (1.5 + P.gust) * dt) % q.y; u.z = (u.z + P.wind.z * dt) % q.z; fg.setDrawRange(0, FL * clamp(P.snowing, 0, 1) | 0);
}

// --- 화질: 느리면 한 단계씩 낮춘다 ---
let dpr = Math.min(devicePixelRatio, PHONE ? 1.5 : 2), times = [], calmT = 0;
function resize() { const w = innerWidth, h = innerHeight; gl.setPixelRatio(dpr); gl.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 66 : 55; cam.updateProjectionMatrix(); flakeU.uPx.value = h * dpr * .5 * cam.projectionMatrix.elements[5]; } addEventListener('resize', resize);
function quality(ms) { if (ms > 100) return; times.push(ms); if (times.length < 110) return; const p = times.sort((a, b) => a - b)[times.length * .75 | 0]; times = []; P.fps = Math.round(1000 / p); if (p > 20 && dpr > .8) { dpr = Math.max(.8, dpr - .3); resize(); } else if (p > 20 && sun.shadow.mapSize.x > 1024) { sun.shadow.mapSize.setScalar(1024); sun.shadow.map?.dispose(); sun.shadow.map = null; } }

// --- 저장 ---
P.save = (k, v) => { try { localStorage.setItem('snow3d-' + k, JSON.stringify(v)); } catch {} }; P.load = (k, d) => { try { return JSON.parse(localStorage.getItem('snow3d-' + k)) ?? d; } catch { return d; } };

let last = 0; function frame(now) {
  requestAnimationFrame(frame); const ms = now - last; last = now; if (ms > 0) quality(ms); tick(clamp(ms / 1000, .001, .05)); gl.render(P.scene, cam);
}
function tick(dt) { // 시험에서도 그대로 부른다
  const n = Math.ceil(dt / (1 / 60) - .2) || 1, h = dt / n; input();
  for (let i = 0; i < n; i++) { P.T += h; for (const m of P.mods) if (P.host) m.step?.(h); for (const b of P.players) if (!b.remote && (P.host || b === P.me)) stepKid(b, h); physics(h); }
  P.net?.tick(dt); stepSnow(dt); uploadSnow(); sky_(dt); for (const m of P.mods) m.draw?.(dt);
  for (const b of P.bodies) { if (b.tiers) drawSnow(b, dt); else if (b.kind === 'kid') drawKid(b, dt); else if (b.kind === 'npc') { b.mesh.position.copy(b.pos); b.mesh.rotation.y = b.yaw; P.NPC[b.npc].draw?.(b, dt); } else if (b.kind === 'item') { b.mesh.position.copy(b.pos); b.mesh.rotation.set(b.ground || b.held ? 0 : P.T * 7, b.yaw, 0); } if (b.held && b.held.kind === 'kid' && b.held.hold === b) carry(b); }
  drawPuffs(dt); camera(dt); drawTags(); drawButtons();
}
function start() {
  P.me = makeKid({ name: P.load('name', pick(['멍한 루돌프', '졸린 펭귄', '배고픈 당근', '느긋한 곰', '엉뚱한 토끼', '추운 고구마'])), coat: P.load('coat', Math.floor(rnd(8))), hat: P.load('hat', 'beanie'), x: 0, z: 42 });
  for (const a of P.menu_ || []) P.menu(...a);
  for (const m of P.mods) m.init?.();
  tidy(); resize(); requestAnimationFrame(t => { last = t; frame(t); }); $('load').remove(); P.net?.connect?.();
}
start();
