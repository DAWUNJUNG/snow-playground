'use strict';
// 겨울 놀이터의 뼈대. 모든 파일은 P 하나로 이야기한다. 규칙은 README 의 「코드」 참고
const V = THREE.Vector3, TAU = Math.PI * 2, UP = new V(0, 1, 0);
const rnd = (a = 1, b = 0) => b + Math.random() * (a - b), pick = l => l[Math.floor(Math.random() * l.length)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * clamp(k, 0, 1), smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const seeded = s => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const $ = id => document.getElementById(id), PHONE = matchMedia('(pointer:coarse)').matches;

const P = {
  T: 0, tod: .3, heat: 0, wind: new V(.6, 0, .2), gust: 0, snowing: .35, // tod 0~1: 0 해돋이, .25 한낮, .5 해넘이, .75 한밤
  bodies: [], players: [], mods: [], spots: [], cols: [], me: null,
  host: true,  // 이 브라우저가 놀이터를 계산한다(혼자 놀 때 포함). false 면 손님
  net: null, scene: new THREE.Scene(), cam: null, uid: 0, flags: {},
  // 모듈: {id, init(), step(dt) 주인만, draw(dt) 모두, pack() 작은 JSON, unpack(j)}
  mod(m) { P.mods.push(m); return m; },
  // 쓸 수 있는 자리: {id, x, z, y?, r, label, can?(kid), use(kid) 주인에서 실행}. label 은 문자열이거나 (kid)=>문자열
  spot(s) { P.spots.push(s); return s; },
  // 고정물: {t:'cyl', x,z,y(바닥),r,h} 또는 {t:'box', x,z,y,hx,hz,h,yaw}. top(lx,lz) 를 주면 윗면이 휘거나 기운다
  col(c) { P.cols.push(c); return c; },
  uncol(c) { const i = P.cols.indexOf(c); if (i >= 0) P.cols.splice(i, 1); },
  _on: {}, on(k, f) { (P._on[k] ||= []).push(f); }, // 사건: throw hit bump land break stack dress scoop use ride fall gift stick form
  emit(k, e = {}) { for (const f of P._on[k] || []) f(e); },
  body: id => P.bodies.find(b => b.id === id),
  near(x, z, r, ok) { let best = null, d = r; for (const b of P.bodies) { const e = Math.hypot(b.pos.x - x, b.pos.z - z) - b.r * .5; if (e < d && (!ok || ok(b))) { d = e; best = b; } } return best; },
  // 보이고 들리는 효과. 주인이 부르면 친구 화면에도 똑같이 난다. 인자는 숫자와 글자만
  FX: {}, fx(name, ...a) { P.FX[name]?.(...a); if (P.host) P.net?.fx(name, a); },
  // 한 아이에게만. 그 아이를 조종하는 브라우저에서 실행된다
  to(b, name, ...a) { if (b.remote) { P.net?.to(b, name, a); } else P.FX[name]?.(b.id, ...a); },
  burst: (x, y, z, n = 10, v = 3, c = 0xf4f8ff, s = .09) => P.fx('burst', +x.toFixed(2), +y.toFixed(2), +z.toFixed(2), n, v, c, s),
  sound: (k, x, z, v = 1) => P.fx('sound', k, x === undefined ? null : +x.toFixed(1), z === undefined ? null : +z.toFixed(1), +v.toFixed(2)),
  say: t => P.fx('say', t),                                    // 모두에게 알림
  tell: (b, t) => P.to(b, 'tell', t),                          // 한 아이에게만 알림
  pop: (b, t, d = 2) => P.fx('pop', b.id, t, d),               // 말풍선
  kick(b, x, y, z) { if (b.remote) P.net?.to(b, 'kick', [x, y, z]); else P.FX.kick(b.id, x, y, z); }, // 속도를 더한다
  form: (b, f, d = 3) => P.to(b, 'form', f, d),                // 아이 모습 바꾸기: lump ball ice man head flop null
  warp: (b, x, y, z) => P.to(b, 'warp', x, y, z),              // 순간 이동
  stick: (b, id) => P.to(b, 'stick', id),                      // 스티커
  // 아이가 하는 일. 손님이면 주인에게 부탁한다
  VERB: {}, do(name, ...a) { if (P.host) P.VERB[name]?.(P.me, ...a); else P.net?.ask(name, a); }
};
P.FX.kick = (id, x, y, z) => { const b = P.body(id); if (b) { b.vel.x += x; b.vel.y += y; b.vel.z += z; if (y > 1) { b.ground = false; b.pos.y += .05; } } };
P.FX.warp = (id, x, y, z) => { const b = P.body(id); if (b) { b.pos.set(x, y, z); b.vel.set(0, 0, 0); b.ground = false; b.net = null; } };
P.FX.pop = (id, t, d) => { const b = P.body(id); if (b) { b.bub = t; b.bubT = P.T + d; } };

// --- 모양 만들기: 색칠한 기본 도형을 한 덩어리로 합친다. 한 덩어리 = 그리기 한 번 ---
const matToy = new THREE.MeshLambertMaterial({ vertexColors: true });
const matGlow = new THREE.MeshBasicMaterial({ vertexColors: true });
const matLine = new THREE.MeshBasicMaterial({ color: 0x4d4a78, side: THREE.BackSide }); // 뒤집은 껍질로 외곽선
matLine.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  vec3 nn = normalize(normalMatrix * normal); gl_Position.xy += normalize(nn.xy + 1e-5) * .0028 * min(gl_Position.w, 9.) * vec2(projectionMatrix[0][0] / projectionMatrix[1][1], 1.);`); };
matLine.defines = {};
const kits = new Map(), PRIM = {
  ball: (r, d = 14) => new THREE.SphereGeometry(r, d, Math.ceil(d * .7)), cone: (r, h, d = 10) => new THREE.ConeGeometry(r, h, d),
  cyl: (a, b, h, d = 12) => new THREE.CylinderGeometry(a, b, h, d), box: (x, y, z) => new THREE.BoxGeometry(x, y, z),
  ring: (r, t, a = TAU) => new THREE.TorusGeometry(r, t, 7, 18, a), cap: (r, h) => new THREE.CapsuleGeometry(r, h, 4, 10), dome: (r, d = 16) => new THREE.SphereGeometry(r, d, 8, 0, TAU, 0, Math.PI / 2)
};
// 부품: [종류, [치수], 색, [x,y,z], [rx,ry,rz], [sx,sy,sz]]. key 가 같으면 다시 만들지 않는다
function kit(key, parts) {
  let g = kits.get(key); if (g) return g;
  const l = (typeof parts === 'function' ? parts() : parts).map(([k, a, c, p = [0, 0, 0], r = [0, 0, 0], s = 1]) => {
    const q = PRIM[k](...a), n = q.attributes.position.count, col = new THREE.Color(c), arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.toArray(arr, i * 3);
    q.setAttribute('color', new THREE.BufferAttribute(arr, 3)); if (typeof s === 'number') s = [s, s, s];
    return q.applyMatrix4(new THREE.Matrix4().compose(new V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new V(...s)));
  });
  g = THREE.mergeGeometries(l); g.computeBoundingSphere(); kits.set(key, g); return g;
}
// kit 으로 메시를 만든다. line: 외곽선, glow: 스스로 빛남
function toy(key, parts, { line = false, glow = false, shadow = true } = {}) {
  const m = new THREE.Mesh(kit(key, parts), glow ? matGlow : matToy); m.castShadow = shadow; m.receiveShadow = !glow;
  if (line && !PHONE) { const o = new THREE.Mesh(m.geometry, matLine); o.raycast = () => {}; m.add(o); m.line = o; }
  return m;
}
const reskin = (m, g) => { if (m.geometry !== g) { m.geometry = g; if (m.line) m.line.geometry = g; } };
// 같은 모양을 여러 곳에. list: [{x,y,z,yaw,s}]
function crowd(key, parts, list, shadow = true) {
  const m = new THREE.InstancedMesh(kit(key, parts), matToy, list.length), o = new THREE.Object3D();
  list.forEach((p, i) => { o.position.set(p.x, p.y, p.z); o.rotation.set(p.rx || 0, p.yaw || 0, p.rz || 0); o.scale.setScalar(p.s || 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.castShadow = shadow; m.receiveShadow = true; m.computeBoundingSphere(); P.scene.add(m); return m;
}
