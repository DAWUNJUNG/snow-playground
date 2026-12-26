// node test.mjs — 화면 없이 눈밭과 몸의 규칙만 확인한다
import vm from 'node:vm'; import fs from 'node:fs'; import assert from 'node:assert';
const ctx = vm.createContext({ console, performance, matchMedia: () => ({ matches: false }), document: { getElementById: () => null } });
vm.runInContext(['three', 'core', 'snow', 'body'].map(f => fs.readFileSync(new URL(f + '.js', import.meta.url), 'utf8')).join('\n;\n') + ';globalThis.run=(s,c)=>eval(c)', ctx);
const on = c => vm.runInContext(c, ctx), run = s => on(`for(let i=0;i<${s * 60};i++){P.T+=1/60;physics(1/60)}`), total = () => on('{let a=0;for(let i=0;i<N*N;i++)a+=snow[i];a}');
on('var a=makeBall(20,3,20,.6),b=makeBall(20,5,20,.4),c=makeBall(-20,3,20,.3),d=makeBall(-20,5,20,.6)'); run(2);
assert.equal(on('a.tiers.length'), 2, '작은 것은 큰 것 위에 올라간다'); assert.ok(on('b.dead')); assert.equal(on('c.tiers.length'), 1, '큰 것은 작은 것 위에 못 올라간다');
on('var e=makeBall(0,2,34,.25);e.vel.set(4,0,0);e.in.x=1'); run(2); assert.ok(on('e.tiers[0].r') > .27, '굴리면 커진다'); assert.ok(on('e.tiers[0].r') <= .92);
on('var m=makeMan(25,24),k=makeBall(25,2,29,.85);k.vel.set(0,0,-14)'); run(1.5); assert.ok(on('m.dead||m.tiers.length<3'), '세게 받히면 무너진다');
on('var t=makeMan(-25,20,[.6,.45,.32],{hat:"bucket"});for(let i=0;i<9&&!t.dead;i++)harm(t,2,.5,new V(),0)'); assert.ok(on('t.dead||t.tiers.length<3'), '많이 맞으면 머리가 부서진다');
on('deposit(0,-40,5,60)'); const m0 = total(); on('loosen(0,-38,9);');
on('P.T=0;P.snowing=0;P.heat=0;for(let i=0;i<120;i++)stepSnow(1/60)'); assert.ok(Math.abs(total() - m0) / m0 < .03, '눈은 흘러도 거의 사라지지 않는다');
assert.ok(on('P.bodies.every(b=>Number.isFinite(b.pos.x+b.pos.y+b.pos.z))')); console.log('ok');
