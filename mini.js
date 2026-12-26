'use strict';
// 미니게임 네 가지. 각 게임은 { score, life, t, step, down, scene } 을 가진 객체다
let fx = []; // 터지는 눈가루·별가루
const boom = (x, y, n, sp = 220, c = [1, 1, 1, .9], s = 5) => { for (let i = 0; i < n; i++) { const a = R(TAU), v = R(sp, sp * .2); fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * .3, s: R(s, s * .4), c, t: R(.9, .4) }); } };
const GOLD = [1.8, 1.15, .35, 0];
const stepFx = dt => { for (const f of fx) { f.vy += 520 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.t -= dt; } fx = fx.filter(f => f.t > 0); };
const bitsOf = () => fx.map(f => [f.x, f.y, f.vx, f.vy, f.s * (f.c[3] ? 1 : 3), ...f.c]);
const actor = (x, y, rs) => { const s = { x, y, vx: 0, vy: 0, balls: rs.map(r => ball(r)), dir: 1, tilt: 0, flip: 0, sq: 0, air: false, ski: false, auto: null }; dress(s); return s; };
const ballsOf = s => { const c = centers(s), a = s.tilt + s.flip; return c.map((p, i) => [p.x, p.y, p.r, s.balls[i].rot + a, i < c.length - 1 ? 1 : 0, i ? 1 : 0]); };
const pop = (m, x, y, t, c = '#ffd97a') => m.pops.push({ x, y, t, c, a: 1 });
function drawPops(m) { g.textAlign = 'center'; g.font = '26px Jua, sans-serif'; for (const p of m.pops) { g.globalAlpha = Math.min(1, p.a * 2); g.lineWidth = 5; g.strokeStyle = '#1d2350'; g.strokeText(p.t, p.x, p.y); g.fillStyle = p.c; g.fillText(p.t, p.x, p.y); } g.globalAlpha = 1; }
const steer = () => (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);

const GAMES = {
  ski: {
    name: '스키 활강', help: '눌러서 점프, 공중에서 꾹 누르면 공중제비. 바위와 그루터기를 피하고 별을 모으세요',
    make() {
      const ty = x => { const k = Math.round(x / 1150); return x * .42 + 46 * Math.sin(x * .0043) + 20 * Math.sin(x * .0121 + 1) - (k > 0 ? 42 * bump(x, k * 1150, 60) : 0); };
      const s = actor(0, ty(0), [27, 20, 14]); s.ski = true;
      const m = {
        s, score: 0, life: 3, time: null, objs: [], next: 700, cy: 0, stars: 0, flips: 0, safe: 0, v: 300, hold: 0, bonus: 0,
        jump() { if (!s.air) { s.vy = Math.min(s.vy, m.sl * m.v) - 440; s.air = true; m.hold = 0; boom(s.x, s.y, 10, 120); } },
        down() { m.jump(); },
        hurt() { m.life--; m.safe = 1.8; m.v *= .45; s.flip = 0; boom(s.x, s.y - 30, 34, 320); pop(m, s.x + 40, s.y - 120, '꽈당!', '#ff8a8f'); s.sq = 9; },
        step(dt) {
          m.t2 = (m.t2 || 0) + dt; m.safe -= dt; s.sq *= .85;
          m.v += (Math.min(680, 350 + m.t2 * 5.5) - m.v) * dt * .9; s.vx = m.v; s.x += m.v * dt;
          const gy = ty(s.x), sl = m.sl = (ty(s.x + 12) - ty(s.x - 12)) / 24;
          s.vy += G * dt; s.y += s.vy * dt;
          if (s.y >= gy - (s.air ? 0 : 1.6)) {
            if (s.air) {
              const n = Math.round(s.flip / TAU), err = Math.abs(s.flip - n * TAU);
              if (err > .95 && m.safe <= 0) m.hurt(); else if (n > 0) { m.flips += n; m.bonus += 25 * n; pop(m, s.x + 30, s.y - 130, `공중제비 +${25 * n}`); boom(s.x, s.y, 24, 260, GOLD); }
              s.flip = 0; s.sq = 6; boom(s.x, gy, 12, 170);
            }
            s.y = gy; s.vy = sl * m.v; s.air = false;
          } else s.air = true;
          if (s.air) { m.hold += dt; if ((ptr.down || keys[' ']) && m.hold > .16) s.flip += 7.4 * dt; else s.flip += (Math.round(s.flip / TAU) * TAU - s.flip) * dt * 4; }
          s.tilt += ((s.air ? sl * .5 : Math.atan(sl)) - s.tilt) * .2;
          if (!s.air) for (let i = 0; i < 2; i++) fx.push({ x: s.x - 24, y: gy - 2, vx: m.v * R(.6, .1), vy: sl * m.v * .5 - R(190, 40), s: R(5, 2), c: [1, 1, 1, .8], t: R(.7, .3) });
          while (m.next < s.x + VW * 1.4) {
            const x = m.next, k = R();
            if (k < .5) { const n = 5, lift = R() < .6 ? 95 : 20; for (let i = 0; i < n; i++) m.objs.push({ k: 'star', x: x + i * 46, y: ty(x + i * 46) - 46 - lift * Math.sin((i + .5) / n * Math.PI) }); m.next += 440; }
            else if (k < .55) { m.objs.push({ k: 'heart', x, y: ty(x) - 120 }); m.next += 300; }
            else { m.objs.push({ k: k < .8 ? 'rock' : 'stump', x, y: ty(x) }); m.next += R(520, 330) + m.v * .3; }
          }
          const c = centers(s)[1];
          for (const o of m.objs) {
            if (o.k === 'star' || o.k === 'heart') { if (Math.hypot(o.x - c.x, o.y - c.y) < 48) { o.gone = true; boom(o.x, o.y, 9, 170, GOLD); if (o.k === 'star') { m.stars++; m.bonus += 5; } else { m.life = Math.min(5, m.life + 1); pop(m, o.x, o.y, '하트!', '#ff8a8f'); } } }
            else if (m.safe <= 0 && Math.abs(o.x - s.x) < 30 && s.y > o.y - 28) m.hurt();
          }
          m.objs = m.objs.filter(o => !o.gone && o.x > s.x - VW); m.score = Math.floor(s.x / 60) + m.bonus;
          m.cy += (s.y - H * .52 - m.cy) * .12; m.cam = s.x - VW * .27;
        },
        scene: () => ({
          cam: m.cam, cy: m.cy, top: ty, balls: ballsOf(s), shades: [[s.x, ty(s.x) + 4, 27, clamp(1 - (ty(s.x) - s.y) / 260, .1, 1), Math.atan(m.sl)]],
          glow: m.objs.filter(o => o.k === 'star').map(o => [o.x, o.y, 0, 0, 34, .8, .5, .12, 0]),
          back() {
            for (const o of m.objs) {
              if (o.k === 'rock') { poly([[o.x - 34, o.y + 12], [o.x - 24, o.y - 16], [o.x - 4, o.y - 31], [o.x + 18, o.y - 20], [o.x + 34, o.y + 14]], grad(g, o.x - 30, 0, o.x + 30, 0, '#363c66', '#8088b8')); poly([[o.x - 24, o.y - 15], [o.x - 4, o.y - 32], [o.x + 18, o.y - 20], [o.x + 4, o.y - 16], [o.x - 8, o.y - 19]], '#f4f8ff'); }
              if (o.k === 'stump') { g.fillStyle = grad(g, o.x - 20, 0, o.x + 20, 0, '#3a2015', '#9a6240', '#3a2015'); g.fillRect(o.x - 19, o.y - 27, 38, 46); g.fillStyle = '#f4f8ff'; g.beginPath(); g.ellipse(o.x, o.y - 27, 23, 7, 0, 0, TAU); g.fill(); }
            }
            paintBack(s);
          },
          front() {
            for (const o of m.objs) if (o.k === 'star') { star(o.x, o.y, 15, '#ffb52e', Math.sin(T * 3 + o.x) * .3); star(o.x, o.y - 1, 9, '#fff0a8', Math.sin(T * 3 + o.x) * .3); } else if (o.k === 'heart') { g.font = '34px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#ff5964'; g.fillText('♥', o.x, o.y + 10); }
            if (m.safe <= 0 || Math.sin(T * 30) > -.3) paintFront(s); drawPops(m);
          }
        })
      };
      m.sl = .4; return m;
    }
  },
  gift: {
    name: '선물 받기', help: '좌우로 움직여 산타가 떨어뜨리는 선물을 받으세요. 석탄은 피하고 별은 꼭 잡기',
    make() {
      const top = x => GY + 5 * Math.sin(x * .012) - 20, s = actor(VW / 2, top(VW / 2), [38, 29, 21]);
      const m = {
        s, score: 0, life: 3, time: 45, objs: [], drop: .8, sx: 100, sd: 1, combo: 0,
        step(dt) {
          s.sq *= .85; const k = steer(), goal = ptr.moved || ptr.down ? ptr.sx : s.x, v = k ? k * 560 : clamp((goal - s.x) * 9, -680, 680);
          s.vx += (v - s.vx) * .2; s.x = clamp(s.x + s.vx * dt, 40, VW - 40); s.y = top(s.x) - Math.abs(Math.sin(T * 11)) * Math.min(9, Math.abs(s.vx) * .03); if (Math.abs(s.vx) > 30) s.dir = Math.sign(s.vx); s.tilt = s.vx * .00035;
          m.sx += m.sd * (190 + (45 - m.time) * 3) * dt; if (m.sx > VW - 60) m.sd = -1; if (m.sx < 60) m.sd = 1;
          if ((m.drop -= dt) < 0) { m.drop = R(.85, .45) * (.55 + m.time / 90); const q = R(); m.objs.push({ k: q < .24 ? 'coal' : q < .34 ? 'star' : 'gift', x: m.sx, y: 128, vy: 60, a: R(TAU), c: Math.floor(R(3)) }); }
          const c = centers(s);
          for (const o of m.objs) {
            o.vy = Math.min(o.vy + 210 * dt, 270 + (45 - m.time) * 4); o.y += o.vy * dt; o.x = clamp(o.x + Math.sin(T * 2 + o.a) * .6, 20, VW - 20);
            if (o.y > c.at(-1).y - 34 && o.y < c[0].y && Math.abs(o.x - s.x) < 54) {
              o.gone = true; s.sq = 6;
              if (o.k === 'coal') { m.life--; m.combo = 0; pop(m, o.x, o.y - 40, '앗, 석탄!', '#ff8a8f'); boom(o.x, o.y, 22, 220, [.1, .1, .16, .95]); }
              else { m.combo++; const n = (o.k === 'star' ? 30 : 10) + Math.min(20, Math.floor(m.combo / 5) * 5); m.score += n; pop(m, o.x, o.y - 40, '+' + n); boom(o.x, o.y, 18, 220, GOLD); }
            } else if (o.y > top(o.x) - 8) { o.gone = true; boom(o.x, o.y, 10, 130); if (o.k !== 'coal') m.combo = 0; }
          }
          m.objs = m.objs.filter(o => !o.gone);
        },
        scene: () => ({
          cam: 0, cy: 0, top, balls: ballsOf(s), shades: [[s.x, top(s.x) + 5, 38, 1, 0]], glow: [...m.objs.filter(o => o.k === 'star').map(o => [o.x, o.y, 0, 0, 60, .9, .6, .15, 0]), m.sd > 0 ? [m.sx + 152, 78, 0, 0, 36, 1.6, .16, .12, 0] : [m.sx - 152, 78, 0, 0, 36, 1.6, .16, .12, 0]],
          back() { g.save(); g.translate(m.sx, 102); g.scale(m.sd * .8, .8); drawSleigh(0, Math.sin(T * 5) * 5, 0, true, true); g.restore(); paintBack(s); },
          front() {
            paintFront(s);
            for (const o of m.objs) if (o.k === 'gift') { chute(o.x, o.y, ['#e0444d', '#3b7fd6', '#26a07a'][o.c]); giftBox(o.x, o.y, 1, ['#26795a', '#c9303b', '#4a3b9e'][o.c]); } else if (o.k === 'star') { star(o.x, o.y, 21, '#ffb52e', T * 3); star(o.x, o.y, 13, '#fff0a8', T * 3); } else { poly([[o.x - 16, o.y + 6], [o.x - 9, o.y - 13], [o.x + 9, o.y - 14], [o.x + 18, o.y + 3], [o.x + 4, o.y + 15]], '#1b1826'); poly([[o.x - 9, o.y - 13], [o.x + 9, o.y - 14], [o.x + 1, o.y - 2]], '#575068'); }
            drawPops(m);
          }
        })
      };
      return m;
    }
  },
  shot: {
    name: '눈뭉치 사격', help: '눈 언덕 뒤에서 고개 내미는 눈사람을 눌러 맞히세요. 모자 쓴 친구는 30점, 산타는 맞히면 안 돼요',
    make() {
      const n = 5, cx = i => VW * (i + .5) / n, top = x => { let y = GY - 40; for (let i = 0; i < n; i++) y -= (74 + 20 * (i % 2)) * bump(x, cx(i), VW / n * .3); return y; };
      const m = {
        score: 0, life: null, time: 40, T: [], shots: [], fly: [], wait: .3, wf: 3, combo: 0,
        down(x, y) { if (m.shots.length < 6) m.shots.push({ x, y, t: 0, x0: VW / 2 + (x - VW / 2) * .25, r: R(TAU) }); },
        step(dt) {
          const k = 1 + (40 - m.time) / 45;
          if ((m.wait -= dt) < 0) { m.wait = R(.75, .3) / k; const i = Math.floor(R(n)); if (!m.T.some(t => t.i === i)) { const q = R(), s = actor(cx(i), 0, [31, 23]); if (q > .22) delete s.balls[1].acc.hat; m.T.push({ i, s, t: 0, life: R(1.7, 1.1) / k, k: q < .1 ? 'santa' : q < .22 ? 'gold' : 'man' }); } }
          for (const t of m.T) { t.t += dt; const u = t.out ? Math.max(0, 1 - (t.t - t.out) * 6) : ease(Math.min(t.t * 5, (t.life - t.t) * 5)); t.u = u; t.s.y = top(cx(t.i)) + 88 * (1 - u) + 14; if (t.t > t.life || (t.out && u <= 0)) t.gone = true; }
          m.T = m.T.filter(t => !t.gone);
          if ((m.wf -= dt) < 0) { m.wf = R(4, 2); const d = R() < .5 ? 1 : -1; m.fly.push({ x: d > 0 ? -40 : VW + 40, y: R(H * .42, 170), d, c: Math.floor(R(3)) }); }
          for (const f of m.fly) f.x += f.d * 130 * k * dt; m.fly = m.fly.filter(f => !f.gone && f.x > -60 && f.x < VW + 60);
          for (const s of m.shots) if ((s.t += dt * 3.6) >= 1) {
            s.gone = true; boom(s.x, s.y, 20, 240);
            const t = m.T.find(t => !t.out && t.u > .35 && (t.k === 'santa' ? Math.abs(s.x - cx(t.i)) < 30 && s.y > t.s.y - 105 && s.y < t.s.y : centers(t.s).some(c => Math.hypot(c.x - s.x, c.y - s.y) < c.r + 13))), f = m.fly.find(f => Math.hypot(f.x - s.x, f.y - 25 - s.y) < 52);
            if (t) { t.out = t.t; const v = t.k === 'santa' ? -20 : t.k === 'gold' ? 30 : 10; m.combo = v > 0 ? m.combo + 1 : 0; const b = v > 0 ? Math.min(15, Math.floor(m.combo / 4) * 5) : 0; m.score = Math.max(0, m.score + v + b); pop(m, s.x, s.y - 30, v > 0 ? '+' + (v + b) : '산타는 안 돼요! -20', v > 0 ? '#ffd97a' : '#ff8a8f'); boom(s.x, s.y, 26, 320, v > 0 ? GOLD : [1, 1, 1, .9]); }
            else if (f) { f.gone = true; m.score += 20; pop(m, f.x, f.y - 30, '+20'); boom(f.x, f.y, 30, 300, GOLD); } else m.combo = 0;
          }
          m.shots = m.shots.filter(s => !s.gone);
        },
        scene: () => ({
          cam: 0, cy: 0, top, behind: m.T.filter(t => t.k !== 'santa').flatMap(t => ballsOf(t.s)), shades: [],
          balls: m.shots.map(s => { const u = s.t; return [s.x0 + (s.x - s.x0) * u, H + 40 + (s.y - H - 40) * u - 120 * Math.sin(u * Math.PI), 34 - 22 * u, s.r + u * 7, 0, 0]; }),
          glow: m.T.filter(t => t.k === 'gold').map(t => [cx(t.i), t.s.y - 60, 0, 0, 95 * t.u, .5, .33, .08, 0]),
          back() { for (const t of m.T) if (t.k !== 'santa') paintBack(t.s); },
          front() {
            for (const t of m.T) if (t.k === 'santa') santaMan(cx(t.i), t.s.y, 1, 0, false); else paintFront(t.s);
            // 언덕에 가린 부분은 지운다
            if (GPU) { g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= VW + 4; x += 4) g.lineTo(x, top(x)); g.lineTo(VW, H); g.fill(); g.globalCompositeOperation = 'source-over'; for (const s of m.shots) { g.globalCompositeOperation = 'destination-out'; const u = s.t; circ(s.x0 + (s.x - s.x0) * u, H + 40 + (s.y - H - 40) * u - 120 * Math.sin(u * Math.PI), 33 - 22 * u, '#000'); g.globalCompositeOperation = 'source-over'; } }
            for (const f of m.fly) { chute(f.x, f.y, ['#e0444d', '#3b7fd6', '#26a07a'][f.c]); giftBox(f.x, f.y); }
            if (ptr.moved && !matchMedia('(pointer:coarse)').matches) { g.strokeStyle = '#ffd97a'; g.lineWidth = 3; g.beginPath(); g.arc(ptr.sx, ptr.y, 17, 0, TAU); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(ptr.sx + a * 11, ptr.y + b * 11); g.lineTo(ptr.sx + a * 24, ptr.y + b * 24); } g.stroke(); }
            drawPops(m);
          }
        })
      };
      return m;
    }
  },
  tower: {
    name: '눈사람 탑 쌓기', help: '흔들리는 눈덩이를 알맞은 순간에 눌러 떨어뜨리세요. 높아질수록 탑이 휘청여요',
    make() {
      const top = x => GY - 24 + 4 * Math.sin(x * .013), X = VW / 2;
      const b0 = { x: X, y: top(X) - 52, r: 54, rot: 0, acc: {} };
      const m = {
        score: 0, life: 3, time: null, L: [b0], cy: 0, cur: null, a: 0, junk: [], combo: 0,
        off: i => Math.sin(T * 1.7 + i * .06) * Math.min(26, i * i * .13) + (wind * i * .8),
        next() { const n = m.L.length; m.cur = { r: Math.max(24, 48 * .975 ** n), vy: 0, rot: 0, on: false, x: X, y: 0, acc: {} }; },
        down() { if (m.cur && !m.cur.on) m.cur.on = true; },
        step(dt) {
          if (!m.cur) m.next();
          const c = m.cur, n = m.L.length, t = m.L.at(-1), tx = t.x + m.off(n - 1);
          wind = Math.sin(T * .35) * Math.min(.6, n * .03);
          m.cy += (Math.min(0, t.y - H * .62) - m.cy) * .06;
          if (!c.on) { m.a += dt * Math.min(3.4, 1.5 + n * .07); c.x = X + Math.sin(m.a) * Math.min(VW * .36, 235); c.y = m.cy + 150; }
          else {
            c.vy += 1300 * dt; c.y += c.vy * dt; c.x += wind * 40 * dt; const dx = c.x - tx, gap = (c.r + t.r) * .84;
            if (c.y >= t.y - gap && c.y < t.y && Math.abs(dx) < (c.r + t.r) * .8) {
              if (Math.abs(dx) < t.r * .62) {
                const nice = Math.abs(dx) < 7; m.combo = nice ? m.combo + 1 : 0; const v = nice ? 10 + 5 * m.combo : 10; m.score += v;
                m.L.push({ x: nice ? t.x : c.x - m.off(n), y: t.y - gap, r: c.r, rot: 0, acc: {} }); pop(m, c.x + 70, c.y, nice ? `완벽해요! +${v}` : `${n + 1}단 +${v}`); boom(c.x, c.y + c.r, nice ? 30 : 12, 200, nice ? GOLD : [1, 1, 1, .9]); m.cur = null; return;
              }
              m.junk.push({ ...c, vx: Math.sign(dx) * 240, vy: -160 }); m.cur = null; m.life--; m.combo = 0; pop(m, c.x, c.y - 40, '미끄덩!', '#ff8a8f'); return;
            }
            if (c.y > top(c.x) - c.r) { boom(c.x, c.y, 30, 260); m.cur = null; m.life--; m.combo = 0; pop(m, c.x, c.y - 50, '빗나갔어요', '#ff8a8f'); }
          }
          for (const j of m.junk) { j.vy += 1100 * dt; j.x += j.vx * dt; j.y += j.vy * dt; j.rot += j.vx * dt / j.r; if (j.y > top(j.x) - j.r) { j.gone = true; boom(j.x, j.y, 30, 260); } }
          m.junk = m.junk.filter(j => !j.gone);
        },
        list: () => [...m.L.map((b, i) => ({ ...b, x: b.x + m.off(i), up: i < m.L.length - 1, dn: i > 0, i })), ...m.junk, ...(m.cur ? [m.cur] : [])],
        scene: () => ({
          cam: 0, cy: m.cy, top, balls: m.list().map(b => [b.x, b.y, b.r, b.rot, b.up ? 1 : 0, b.dn ? 1 : 0]), shades: [[X, top(X) + 5, 54, 1, 0]],
          glow: [], back() { const n = m.L.length - 1, i = Math.max(0, n - 1), b = m.L[i]; if (n) { g.save(); g.translate(b.x + m.off(i), b.y); ACC.arms(g, b.r); g.restore(); } },
          front() {
            const l = m.list(), n = m.L.length - 1;
            l.forEach((b, i) => {
              if (GPU) { g.globalCompositeOperation = 'destination-out'; circ(b.x, b.y, b.r * .985, '#000'); g.globalCompositeOperation = 'source-over'; }
              ballFront(g, b.x, b.y, { r: b.r, rot: 0, cap: 0, acc: i < n ? { buttons: 1 } : i === n ? { eyes: 1, nose: 1, mouth: 1, scarf: n > 0 } : {} }, wind);
            });
            if (m.cur && !m.cur.on) { const c = m.cur; g.strokeStyle = '#ffd97a'; g.lineWidth = 3; g.beginPath(); g.moveTo(X, m.cy - 60); g.lineTo(c.x, c.y - c.r); g.stroke(); g.setLineDash([4, 10]); g.globalAlpha = .4; g.beginPath(); g.moveTo(c.x, c.y + c.r); g.lineTo(c.x, m.L.at(-1).y); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
            drawPops(m);
          }
        })
      };
      return m;
    }
  }
};

// --- 메뉴와 진행 ---
let best = {}; try { best = JSON.parse(localStorage.getItem('snowbest')) || {}; } catch {}
let kept = 0; // 놀이터의 바람을 기억해 둔다
function openMenu() {
  $('cards').replaceChildren(...Object.entries(GAMES).map(([k, G2]) => {
    const b = document.createElement('button'), t = (n, s) => { const e = document.createElement(n); e.textContent = s; return e; };
    b.append(t('b', G2.name), t('small', G2.help), t('i', best[k] ? `최고 ${best[k]}점` : '첫 도전')); b.onclick = () => { $('menu').close(); play(k); }; return b;
  })); $('menu').showModal();
}
function play(k) {
  if (!mini) kept = wind;
  document.querySelector('footer').hidden = document.querySelector('h1').hidden = true; $('hud').hidden = false; resize();
  for (const q in keys) delete keys[q]; ptr.down = ptr.moved = false; held = null; fx = []; wind = .08;
  mini = GAMES[k].make(); mini.key = k; mini.pops = []; say(GAMES[k].help);
}
function leave() { mini = null; fx = []; wind = kept; ptr.down = false; $('hud').hidden = true; document.querySelector('footer').hidden = document.querySelector('h1').hidden = false; resize(); }
function finish() {
  const k = mini.key, s = mini.score, rec = s > (best[k] || 0); mini.over = true;
  if (rec) { best[k] = s; try { localStorage.setItem('snowbest', JSON.stringify(best)); } catch {} }
  $('rt').textContent = `${GAMES[k].name} ${s}점`; $('rp').textContent = rec ? '최고 기록이에요!' : `최고 기록은 ${best[k] || 0}점이에요`;
  setTimeout(() => { if (mini?.over) $('result').showModal(); }, 700);
}
function stepMini(dt) {
  T += dt; windX += wind * dt; stepFx(dt); for (const p of mini.pops) { p.a -= dt * .9; p.y -= 38 * dt; } mini.pops = mini.pops.filter(p => p.a > 0);
  if (mini.over) return;
  mini.step(dt); if (mini.time !== null) mini.time -= dt;
  if ((mini.life !== null && mini.life <= 0) || (mini.time !== null && mini.time <= 0)) finish();
  $('score').textContent = mini.score + '점'; $('life').textContent = mini.life === null ? '' : '♥'.repeat(Math.max(0, mini.life)); $('time').textContent = mini.time === null ? '' : Math.max(0, Math.ceil(mini.time)) + '초';
}
const miniScene = () => ({ amt: .5, lights: [], far: [], ui: null, ...mini.scene(), bits: bitsOf() });
$('games').onclick = openMenu; $('close').onclick = () => $('menu').close(); $('quit').onclick = leave;
$('again').onclick = () => { $('result').close(); play(mini.key); }; $('home').onclick = () => { $('result').close(); leave(); };
$('other').onclick = () => { $('result').close(); leave(); openMenu(); };
$('result').addEventListener('cancel', () => leave());
