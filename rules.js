'use strict';
// 순수 규칙 (test.mjs 가 검사한다)
const COL = 4;                 // 눈 높이 한 칸의 너비(px)
// 위에 올릴 수 있는지: 빈 문자열이면 가능, 아니면 안 되는 이유
function misfit(below, above) {
  if (below < 18) return '아래 눈덩이가 너무 작아서 못 받쳐요';
  if (above > below * 0.95) return '위에 올리기엔 너무 커요. 아래보다 작아야 해요';
  if (above < below * 0.4) return '너무 작아서 굴러떨어졌어요. 조금 더 굴려 주세요';
  return '';
}
// 부딪혔을 때 입는 상처. 쌓여서 1이 되면 부서진다. 빠를수록, 상대가 클수록 크게 다친다
const harm = (mine, other, v) => (Math.max(0, v) / 520) ** 1.5 * 2 * other / (mine + other);
// 하루: 0 해돋이, .25 한낮, .5 해넘이, .5~1 밤. 해 높이(-1~1)와 더위(0~1)
const sunAt = tod => Math.sin(tod * Math.PI * 2);
const heatAt = tod => Math.max(0, sunAt(tod)) ** 1.3;
// 녹은 뒤의 반지름. 클수록 빨리 줄지만 비율로는 작은 눈덩이가 먼저 사라진다
const melt = (r, heat, dt) => Math.max(0, r - (0.1 + 0.0035 * r) * 1.3 * heat * dt);
// 비탈이 가팔라지면 무너지고, 한번 무너지기 시작하면 완만해질 때까지 흘러내린다
function relax(h, hill, slide) {
  let moved = 0;
  for (let i = 0; i < h.length - 1; i++) {
    const d = hill[i] + h[i] - hill[i + 1] - h[i + 1], a = Math.abs(d);
    if (a > 1.1 * COL) slide[i] = slide[i + 1] = 25;
    if (slide[i] > 0) {
      slide[i]--;
      if (a > 0.55 * COL) {
        const from = d > 0 ? i : i + 1, to = d > 0 ? i + 1 : i;
        const m = Math.min(h[from], (a - 0.55 * COL) * 0.3);
        h[from] -= m; h[to] += m; moved += m;
        if (m > .01) slide[to] = Math.max(slide[to], 12);
      }
    }
  }
  return moved;
}
// 스키 탈 만한 비탈 찾기: 꼭대기 칸과 내려갈 방향. 낮은 언덕뿐이면 null
function findSlope(top, minDrop = 150, rnd = 0) {
  let p = 0; for (let i = 1; i < top.length; i++) if (top[i] > top[p]) p = i;
  const n = Math.round(700 / COL);
  const drop = d => { let m = top[p]; for (let i = p; i >= 0 && i < top.length && Math.abs(i - p) <= n; i += d) m = Math.min(m, top[i]); return top[p] - m; };
  const l = drop(-1), r = drop(1), ok = [l >= minDrop && -1, r >= minDrop && 1].filter(Boolean);
  return ok.length ? { i: p, dir: ok[Math.floor(rnd * ok.length)] } : null;
}

// 브라우저와 node 양쪽에서 쓰도록 내보낸다
if (typeof module !== 'undefined') module.exports = { COL, misfit, harm, sunAt, heatAt, melt, relax, findSlope };
