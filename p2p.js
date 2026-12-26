'use strict';
// 아티팩트 밖(GitHub Pages)에서 친구 잇기: 브라우저끼리 WebRTC 로 직접 통한다. 서로를 찾을 때만 공개 nostr 중계를 빌린다(trystero).
// 주소 뒤 #room=코드 가 같은 사람끼리 한 놀이터다. net.js 가 쓰는 room 과 똑같이 생긴 것을 돌려준다
{
const ABC = 'abcdefghjkmnpqrstuvwxyz23456789', web = !window.claude && !!window.RTCPeerConnection;
const code = () => (/[#&]room=([a-z0-9]{6,16})$/.exec(location.hash) || [])[1] || '';
const load = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(Error(src)); document.head.append(s); });
// 글을 줄여 보낸다. 놀이터 주인은 1초에 열다섯 번씩 모두에게 보내기 때문이다
const pour = async (b, S) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(S)).arrayBuffer());
const zip = o => pour(new TextEncoder().encode(JSON.stringify(o)), new CompressionStream('deflate-raw'));
async function unzip(u) { // 남이 보낸 것이라 풀었을 때 크기도 막는다
  if (!(u instanceof Uint8Array) || u.length > 9000) return null; const r = new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), l = []; let n = 0;
  for (;;) { const { done, value } = await r.read(); if (done) break; if ((n += value.length) > 20000) { r.cancel(); return null; } l.push(value); } return JSON.parse(await new Blob(l).text());
}
P.room = async () => {
  const id = web && code(); if (!id) return null; try { if (!window.Trystero) await load('trystero.js'); } catch { P.FX.say('친구를 이어 줄 파일을 못 불러왔어요'); return null; }
  let r; try { r = Trystero.joinRoom({ appId: 'dawunjung/snow-playground-3d', identity: 'none', ...P.roomConfig }, id); } catch (e) { console.warn('친구 잇기', e); return null; }
  const me = (await r.getSelf()).peerId, say = r.makeAction('p'), peers = new Map(), left = []; let cb = null, last = null, seq = 0, soon = 0;
  const tell = () => { if (soon || !cb) return; soon = 1; queueMicrotask(() => { soon = 0; cb({ peers: [{ peer: me, sameTab: true, kind: 'viewer' }, ...[...peers.values()].map(p => ({ peer: p.id, kind: 'viewer', presence: p.v, updatedAt: p.n }))], left: left.splice(0).map(peer => ({ peer })) }); }); };
  async function send(p) { // 앞의 것이 다 나간 뒤에 가장 새것만 보낸다. 느린 친구에게 옛 소식이 쌓이지 않는다
    if (p.busy) { p.more = true; return; } p.busy = true; do { p.more = false; try { await say.send(await last, { target: p.id }); } catch { break; } } while (p.more && peers.has(p.id)); p.busy = false;
  }
  r.onPeerJoin(({ peerId }) => { if (peers.has(peerId)) return; const p = { id: peerId, n: 0, v: {} }; peers.set(peerId, p); if (last) send(p); tell(); });
  r.onPeerLeave(({ peerId }) => { if (peers.delete(peerId)) { left.push(peerId); tell(); } });
  say.onMessage(async (u, { peerId }) => { const p = peers.get(peerId); if (!p) return; const t = performance.now(); p.tk = Math.min(40, (p.tk ?? 40) + (t - (p.tt ?? t)) * .04); p.tt = t; if (p.tk < 1) return; p.tk--; /* 1초에 마흔 번까지만 듣는다 */ const n = p.in = (p.in || 0) + 1; let v; try { v = await unzip(u); } catch { return; } if (!v || typeof v !== 'object' || n < p.n) return; p.v = v; p.n = n; tell(); }); // 푸는 사이 순서가 바뀌면 옛것은 버린다
  r.onError(e => console.warn('친구 잇기', e.code, e.message)); addEventListener('pagehide', () => r.leave());
  return { presence: async o => { last = zip(o); for (const p of peers.values()) send(p); }, onPeers: f => { cb = f; tell(); }, connected: () => true, onConnection() {} };
};

// --- 친구 부르기 ---
async function copy(t) { try { await navigator.clipboard.writeText(t); return true; } catch { return false; } }
function invite() {
  let d = $('p2p'); if (!d) {
    d = document.createElement('dialog'); d.id = 'p2p'; d.setAttribute('aria-label', '친구 부르기');
    d.innerHTML = '<h2>친구 부르기</h2><p style="margin:0 0 12px">이 주소를 받은 친구는 같은 눈밭으로 들어와요. 가입은 필요 없어요.</p><input readonly aria-label="초대 주소" style="width:100%"><div style="display:flex;gap:8px;margin:12px 0;flex-wrap:wrap"><button data-go>주소 보내기</button><button data-x style="background:#5e8fc4">닫기</button></div><p style="margin:0;font-size:14px;opacity:.85">브라우저끼리 직접 이어져서 서로의 인터넷 주소(IP)를 알 수 있어요. 아는 친구에게만 보내세요. 회사나 통신사 망에 따라 안 이어질 수도 있어요.</p>';
    document.body.append(d); d.querySelector('[data-x]').onclick = () => d.close(); d.onclick = e => { if (e.target === d) d.close(); };
    d.querySelector('[data-go]').onclick = async e => { const url = d.querySelector('input').value, b = e.currentTarget; if (PHONE && navigator.share) { try { await navigator.share({ title: document.title, text: '같이 눈 놀이해요', url }); } catch {} return; } b.textContent = await copy(url) ? '복사했어요' : '주소를 길게 눌러 복사하세요'; d.querySelector('input').select(); setTimeout(() => { b.textContent = '주소 보내기'; }, 2000); };
  }
  if (!code()) { const r = crypto.getRandomValues(new Uint8Array(10)); history.replaceState(null, '', '#room=' + [...r].map(v => ABC[v % ABC.length]).join('')); P.net.connect(); }
  d.querySelector('input').value = location.href.replace(/\?[^#]*/, ''); d.showModal();
}
if (web) { P.menu_ ||= []; P.menu_.push(['친구 부르기', invite]); addEventListener('load', () => { const b = [...$('menu').children].find(b => b.textContent === '친구 부르기'); if (!b) return; b.className = 'pic'; b.title = b.ariaLabel = '친구 부르기'; b.style.background = '#d8545a'; b.innerHTML = '<svg viewBox="0 0 30 30" aria-hidden="true"><circle cx="11" cy="10" r="5" fill="#f6d9c2"/><path d="M2 26c0-7 4-10 9-10s9 3 9 10z" fill="#7fa8e0"/><path d="M23 7v10M18 12h10" stroke="#fff8ec" stroke-width="3.4" stroke-linecap="round"/></svg><span>친구 부르기</span>'; }); addEventListener('hashchange', () => location.reload()); }
}
