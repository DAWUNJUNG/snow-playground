// 실행: node test.mjs
import assert from 'node:assert/strict';
import rules from './rules.js';
const { misfit, harm, heatAt, melt, relax, findSlope, COL } = rules;

// 쌓기: 알맞으면 올라가고, 너무 크거나 작으면 안 올라간다
assert.equal(misfit(50, 35), '');
assert.match(misfit(50, 50), /너무 커요/);
assert.match(misfit(50, 15), /너무 작아서/);
assert.match(misfit(15, 12), /못 받쳐요/);
let r = 80, n = 1; while (!misfit(r, r * 0.75)) { r *= 0.75; n++; }
assert.ok(n >= 4, '4단 이상 쌓을 수 있어야 한다');

// 부딪힘: 톡 치면 멀쩡하고, 세게 박으면 부서지고, 작은 쪽이 더 다친다
assert.ok(harm(40, 40, 85) < 0.1);
assert.ok(harm(40, 40, 560) >= 1);
assert.ok(harm(12, 40, 620) >= 1 && harm(40, 12, 620) < 1);
assert.equal(harm(40, 40, -50), 0);

// 하루: 밤에는 안 녹고, 낮 하루(80초)에 작은 건 사라지고 큰 건 남는다
const dayOf = r => { for (let i = 0; i < 80 * 60; i++) r = melt(r, heatAt(i / (160 * 60)), 1 / 60); return r; };
assert.equal(heatAt(0.75), 0);
assert.equal(melt(30, 0, 60), 30);
assert.ok(dayOf(14) < 9);
assert.ok(dayOf(48) > 25 && dayOf(48) < 40);

// 흘러내림: 뾰족한 눈 더미가 무너지되 눈의 양은 그대로다
const h = new Array(201).fill(5), hill = new Array(201).fill(0), slide = new Array(201).fill(0);
h[100] = 300;
const sum = a => a.reduce((x, y) => x + y, 0), before = sum(h);
for (let i = 0; i < 6000; i++) relax(h, hill, slide);
assert.ok(Math.abs(sum(h) - before) < 1e-6, '눈이 사라지거나 생기면 안 된다');
assert.ok(h[100] < 100 && h.every(v => v >= 0));
for (let i = 0; i < 200; i++) assert.ok(Math.abs(h[i] - h[i + 1]) <= 1.1 * COL + 1e-6);

// 스키: 평지에서는 못 타고, 산이 있으면 꼭대기와 방향을 찾는다
assert.equal(findSlope(new Array(400).fill(30)), null);
const mountain = Array.from({ length: 400 }, (_, i) => Math.max(0, 300 - Math.abs(i - 200) * 2));
assert.deepEqual(findSlope(mountain, 150, 0), { i: 200, dir: -1 });
assert.deepEqual(findSlope(mountain, 150, 0.99), { i: 200, dir: 1 });

console.log('ok');
