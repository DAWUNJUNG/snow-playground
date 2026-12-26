'use strict';
makeTools(); start(); load(); setInterval(save, 4000); addEventListener('pagehide', save);
new ResizeObserver(resize).observe(cv);
say(HINT.hand);

let last = performance.now(), acc = 0, slow = 0;
function frame(now) {
  const ms = now - last; acc = Math.min(acc + ms / 1000, .07); last = now;
  while (acc >= 1 / 60) { if (mini) stepMini(1 / 60); else if (net) net.step(1 / 60); else step(1 / 60); acc -= 1 / 60; }
  render(mini ? miniScene() : playScene());
  // 계속 느리면 해상도를 한 단계씩 낮춘다
  slow = ms > 24 && ms < 200 ? slow + 1 : Math.max(0, slow - .5);
  if (slow > 90 && quality > .5) { quality -= .17; slow = 0; resize(); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
