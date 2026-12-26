'use strict';
// 눈밭: 땅 높이(base) 위에 눈 두께(snow)가 얹혀 있다. 밟으면 파이고, 가파르면 흘러내리고, 내리면 쌓이고, 해가 나면 녹는다
const N = 512, CELL = .25, HALF = 64, LIM = 57;
const POND = { x: 0, z: 5, r: 15, y: .2 }, HILL = { x: 0, z: -45 }; // 북쪽이 -z. 산은 북쪽, 시작 자리는 남쪽
const base = new Float32Array(N * N), snow = new Float32Array(N * N), pack = new Float32Array(N * N), ice = new Uint8Array(N * N), slide = new Uint8Array(N * N);
const wave = (x, z) => Math.sin(x * .11 + 1.3) * Math.cos(z * .09) * .5 + Math.sin(x * .23 - z * .17) * .22;
function ground(x, z) { // 놀이터의 땅 모양
  let y = 1 + wave(x, z);
  const d = Math.hypot(x - HILL.x, (z - HILL.z) * 1.05), a = Math.atan2(x, z - HILL.z);
  y += 13 * Math.exp(-(d * d) / 330) + 1.2 * Math.exp(-(d * d) / 1000);                       // 산
  y += .5 * Math.sin(d * .75) * smooth(6, 12, d) * smooth(30, 20, d) * smooth(.5, .1, Math.abs(a)); // 썰매길의 울렁울렁한 혹
  const gu = Math.abs(x - 15 - (z + 30) * -.12); if (z > -46 && z < -14) y -= 1.7 * smooth(3.4, .6, gu) * smooth(-46, -40, z) * smooth(-14, -20, z); // 동쪽 도랑
  if (x > -20 && x < -12 && z > -42 && z < -16) { const k = smooth(4, 2.6, Math.abs(x + 16)) * smooth(-42, -40, z), u = (z + 42) / 26; y = lerp(y, 7.4 - 6.4 * Math.sin(Math.min(1, u / .72) * Math.PI / 2) + 2.7 * smooth(.66, 1, u), k); } // 서쪽 스키 점프대
  const p = Math.hypot(x - POND.x, z - POND.z); y = lerp(POND.y, y, smooth(POND.r - .5, POND.r + 5, p));
  for (const [cx, cz, cr] of [[30, 34, 8], [-28, 33, 7], [40, 4, 6], [-40, 4, 11], [0, 42, 7], [40, -28, 5]]) y = lerp(1, y, smooth(cr * .7, cr * 1.5, Math.hypot(x - cx, z - cz))); // 오두막·이글루·대포·요새·시작·종탑 터
  const e = Math.max(Math.abs(x), Math.abs(z)); return y + 5 * smooth(54, 62, e);             // 가장자리 눈 둑
}
for (let j = 0, i = 0; j < N; j++) for (let k = 0; k < N; k++, i++) {
  const x = k * CELL - HALF, z = j * CELL - HALF, p = Math.hypot(x - POND.x, z - POND.z);
  base[i] = ground(x, z); ice[i] = p < POND.r ? 1 : 0; snow[i] = ice[i] ? .015 : .16 + (.42 + .1 * Math.sin(x * .6) * Math.sin(z * .5) + .25 * smooth(4, 10, base[i])) * smooth(POND.r - .4, POND.r + 2.2, p); pack[i] = 0;
}
const shore = new Uint8Array(N * N); for (let i = 0; i < N * N; i++) { const p = Math.hypot((i % N) * CELL - HALF - POND.x, (i / N | 0) * CELL - HALF - POND.z); if (p < POND.r + 1) shore[i] = 1; } // 연못가는 눈이 두껍게 쌓이지 않는다
const at = (x, z) => clamp(Math.round((z + HALF) / CELL), 0, N - 1) * N + clamp(Math.round((x + HALF) / CELL), 0, N - 1);
function heightAt(x, z) {
  x = clamp((x + HALF) / CELL, 0, N - 1.001); z = clamp((z + HALF) / CELL, 0, N - 1.001);
  const i = x | 0, j = z | 0, u = x - i, v = z - j, k = j * N + i;
  return ((base[k] + snow[k]) * (1 - u) + (base[k + 1] + snow[k + 1]) * u) * (1 - v) + ((base[k + N] + snow[k + N]) * (1 - u) + (base[k + N + 1] + snow[k + N + 1]) * u) * v;
}
function normalAt(x, z, out, e = .35) { return out.set(heightAt(x - e, z) - heightAt(x + e, z), 2 * e, heightAt(x, z - e) - heightAt(x, z + e)).normalize(); }
const iceAt = (x, z) => { const i = at(x, z); return ice[i] && snow[i] < .12 ? 1 : 0; }, snowAt = (x, z) => snow[at(x, z)];

// --- 텍스처: 바뀐 줄만 올린다 ---
const half = new Uint16Array(N * N * 4), hf = THREE.DataUtils.toHalfFloat, lo = new Int16Array(N).fill(N), hi = new Int16Array(N).fill(-1);
const put = i => { half[i * 4] = hf(base[i]); half[i * 4 + 1] = hf(snow[i]); half[i * 4 + 2] = hf(pack[i]); half[i * 4 + 3] = hf(ice[i]); };
for (let i = 0; i < N * N; i++) put(i);
const snowTex = new THREE.DataTexture(half, N, N, THREE.RGBAFormat, THREE.HalfFloatType); snowTex.magFilter = snowTex.minFilter = THREE.LinearFilter; snowTex.needsUpdate = true;
function touch(i) { const z = i / N | 0, x = i - z * N; if (x < lo[z]) lo[z] = x; if (x > hi[z]) hi[z] = x; }
let texReady = false;
function uploadSnow() {
  let n = 0; for (let z = 0; z < N; z++) if (hi[z] >= 0) n++; if (!n) return;
  snowTex.clearUpdateRanges();
  for (let z = 0; z < N; z++) if (hi[z] >= 0) { for (let i = z * N + lo[z]; i <= z * N + hi[z]; i++) put(i); if (texReady && n < 160) snowTex.addUpdateRange((z * N + lo[z]) * 4, (hi[z] - lo[z] + 1) * 4); lo[z] = N; hi[z] = -1; }
  snowTex.needsUpdate = true; texReady = true;
}

// --- 눈 만지기 ---
const TL = 16, TN = N / TL, awake = new Set();
const wakeTile = i => awake.add((i / N / TL | 0) * TN + ((i % N) / TL | 0));
function disc(x, z, r, f) {
  const a = Math.max(1, Math.floor((x - r + HALF) / CELL)), b = Math.min(N - 2, Math.ceil((x + r + HALF) / CELL)), c = Math.max(1, Math.floor((z - r + HALF) / CELL)), d = Math.min(N - 2, Math.ceil((z + r + HALF) / CELL));
  for (let j = c; j <= d; j++) for (let k = a; k <= b; k++) { const q = Math.hypot(k * CELL - HALF - x, j * CELL - HALF - z) / r; if (q < 1) f(j * N + k, 1 - q * q); }
}
// 눌러서 판다. 없어진 눈의 부피를 돌려준다. keep: 바닥에 남길 두께
function stamp(x, z, r, depth, keep = .05) {
  let v = 0; disc(x, z, Math.max(r, CELL * 1.05), (i, k) => { const m = Math.min(Math.max(0, snow[i] - keep), depth * k); if (m <= 0) return; snow[i] -= m; pack[i] = Math.min(1, pack[i] + m * 9); v += m; touch(i); wakeTile(i); });
  return v * CELL * CELL;
}
function deposit(x, z, r, vol) { // 눈을 붓는다
  let w = 0; disc(x, z, r, (i, k) => { w += k; }); if (!w) return; const q = vol / (w * CELL * CELL);
  disc(x, z, r, (i, k) => { if (!ice[i]) { snow[i] = Math.min(4, snow[i] + q * k); pack[i] *= .6; touch(i); wakeTile(i); } });
}
function loosen(x, z, r) { disc(x, z, r, i => { slide[i] = 90; wakeTile(i); }); } // 눈사태 시작
function flow(a, b) {
  const d = base[a] + snow[a] - base[b] - snow[b], s = Math.abs(d) / CELL, from = d > 0 ? a : b, to = d > 0 ? b : a;
  if (s > 1.25 + 1.6 * pack[from]) slide[a] = slide[b] = Math.max(slide[a], 25);
  if (!slide[from] || s <= .6) return 0;
  const m = Math.min(snow[from] - .04, (s - .6) * CELL * .25); if (m < 2e-4) return 0;
  snow[from] -= m; snow[to] += ice[to] ? 0 : m; if (m > .004) slide[to] = Math.max(slide[to], 12); touch(from); touch(to); return m;
}
let flip = false, sweep = 0; const rowT = new Float32Array(N);
function stepSnow(dt) {
  flip = !flip; let n = 0;
  for (const t of awake) {
    awake.delete(t); const tx = t % TN, tz = t / TN | 0; let moved = 0;
    for (let k = 0; k < TL * TL; k++) { const q = flip ? TL * TL - 1 - k : k, x = tx * TL + q % TL, z = tz * TL + (q / TL | 0), i = z * N + x; if (x < N - 1) moved += flow(i, i + 1); if (z < N - 1) moved += flow(i, i + N); if (slide[i]) slide[i]--; }
    if (moved > 1e-3) { awake.add(t); if (tx) awake.add(t - 1); if (tz) awake.add(t - TN); if (tx < TN - 1) awake.add(t + 1); if (tz < TN - 1) awake.add(t + TN); }
    if (++n >= (PHONE ? 16 : 40)) break;
  }
  for (let q = 0; q < 8; q++) { // 몇 줄씩 돌아가며 내리고 녹는다
    const z = sweep; sweep = (sweep + 1) % N; const e = P.T - rowT[z]; rowT[z] = P.T; if (e <= 0 || e > 30) continue;
    const add = P.snowing * .0042 * e, melt = P.heat * .0075 * e;
    for (let i = z * N, end = i + N; i < end; i++) {
      const cap = ice[i] ? .03 : shore[i] ? .12 : .5 + .3 * smooth(4, 10, base[i]), s = snow[i];
      if (s < cap) snow[i] = Math.min(cap, s + add); else if (s > cap + .25) snow[i] -= .003 * e;
      if (melt && s > .03) snow[i] = Math.max(.03, snow[i] - melt * (base[i] > 7 ? .35 : 1));
      if (pack[i] > 0) pack[i] = Math.max(0, pack[i] - .006 * e * (1 + P.snowing));
    }
    lo[z] = 0; hi[z] = N - 1;
  }
}

// --- 눈밭 그리기 ---
const snowU = { uH: { value: snowTex }, uGrass: { value: new THREE.Color(0x8fa886) }, uSnow: { value: new THREE.Color(0xedf2fa) }, uPacked: { value: new THREE.Color(0x9fb8e4) }, uIce: { value: new THREE.Color(0x9cc7de) }, uScatter: { value: new THREE.Color(0x8fa9d6).multiplyScalar(.16) }, uLitK: { value: 1 } };
const SNOWLIB = `uniform sampler2D uH; varying vec3 vW;
vec4 snowTexel(vec2 p){ return textureLod(uH, (p + 64.) / 128. + .5 / 512., 0.); }
float hS(vec2 p){ vec4 s = snowTexel(p); return s.r + s.g; }
vec3 snowN(vec2 p){ const float e = .25; return normalize(vec3(hS(p - vec2(e, 0)) - hS(p + vec2(e, 0)), 2. * e, hS(p - vec2(0, e)) - hS(p + vec2(0, e)))); }
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }`;
const matSnow = new THREE.MeshLambertMaterial();
matSnow.onBeforeCompile = s => {
  Object.assign(s.uniforms, snowU);
  const R = (k, a, b) => { if (!s[k].includes(a)) throw Error('셰이더 조각이 없다: ' + a); s[k] = s[k].replace(a, b); };
  R('vertexShader', '#include <common>', '#include <common>\n' + SNOWLIB);
  R('vertexShader', '#include <beginnormal_vertex>', 'vec2 wp = position.xz; vec3 objectNormal = snowN(wp);');
  R('vertexShader', '#include <begin_vertex>', 'vec3 transformed = position; transformed.y = hS(wp); vW = vec3(wp.x, transformed.y, wp.y);');
  R('fragmentShader', '#include <common>', '#include <common>\n' + SNOWLIB + '\nuniform vec3 uGrass, uSnow, uPacked, uIce, uScatter; uniform float uLitK;');
  R('fragmentShader', '#include <color_fragment>', `vec4 sn = snowTexel(vW.xz); float cover = smoothstep(.035, .13, sn.g + (h21(floor(vW.xz * 9.)) - .5) * .03);
    float streak = smoothstep(.93, 1., sin(vW.x * .9 + vW.z * .5 + sin(vW.z * .7) * 1.3)) * .16;
    diffuseColor.rgb = mix(mix(uGrass * (.86 + .2 * h21(floor(vW.xz * 6.))), uIce + streak, smoothstep(.4, .6, sn.a)), mix(uSnow, uPacked, sn.b), cover);`);
  R('fragmentShader', '#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(snowN(vW.xz), 0.)).xyz);');
  R('fragmentShader', '#include <lights_lambert_pars_fragment>', `#include <lights_lambert_pars_fragment>
    void RE_Snow(const in IncidentLight L, const in vec3 p, const in vec3 n, const in vec3 v, const in vec3 c, const in LambertMaterial m, inout ReflectedLight r){ vec3 w = vec3(.10, .18, .32); r.directDiffuse += saturate((dot(n, L.direction) + w) / (1. + w)) * L.color * BRDF_Lambert(m.diffuseColor); }
    #undef RE_Direct
    #define RE_Direct RE_Snow`);
  R('fragmentShader', '#include <lights_fragment_end>', `#include <lights_fragment_end>
    float lit = saturate(dot(reflectedLight.directDiffuse, vec3(.333)) * uLitK); reflectedLight.indirectDiffuse += diffuseColor.rgb * uScatter * (1. - lit);
    vec2 gg = vW.xz * 28., cc = floor(gg); vec3 ee = cameraPosition - vW; float dd = length(ee), tw = fract(h21(cc + 7.) + dot(ee / dd, vec3(5., 3., 4.)));
    reflectedLight.directDiffuse += 1.4 * lit * step(.985, h21(cc)) * smoothstep(.93, 1., tw) * smoothstep(.5, .1, length(fract(gg) - .5)) * (1. - smoothstep(6., 22., dd)) * cover;`);
};
{
  const seg = PHONE ? 256 : 420, g = new THREE.PlaneGeometry(127.5, 127.5, seg, seg).rotateX(-Math.PI / 2), m = new THREE.Mesh(g, matSnow); // ponytail: 한 장짜리 격자. 휴대폰에서 느리면 가까운 곳만 촘촘한 조각으로 나눈다
  m.frustumCulled = false; m.receiveShadow = true; P.scene.add(m);
}
