'use strict';
// GPU 그림: 뒷배경·소품은 2D 로 그려 텍스처로 올리고, 눈밭·눈덩이·눈송이·눈안개는 만화풍 셰이더가 그린다
// WebGL2 가 없으면 render() 가 2D 로 대신 그린다
const gl = cv.getContext('webgl2', { alpha: false, antialias: false }), GPU = !!gl, flat = GPU ? null : cv.getContext('2d');
const layer = () => document.createElement('canvas').getContext('2d');
const LA = layer(), LB = layer(); // 뒤 그림, 앞 그림
let pxScale = 1, PW = 1, PH = 1;

const NOISE = `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float cell(ivec2 q){uint h=uint(q.x)*374761393u+uint(q.y)*668265263u;h=(h^(h>>13))*1274126177u;h^=h>>16;return float(h&0xffffffu)/16777216.;} // 반복 무늬가 없는 칸 난수
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+7.1;a*=.5;}return s;}
`;
const HEAD = `#version 300 es
precision highp float; precision highp int;
uniform vec2 V; uniform vec2 C; uniform float T, GY, wind, windX, amt; // V 화면 크기, C 카메라
`;
const FULL = `out vec2 uv; void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);uv=p*.5+.5;gl_Position=vec4(p,0,1);}`;
const QUAD = `const vec2 K[4]=vec2[4](vec2(-1,-1),vec2(1,-1),vec2(-1,1),vec2(1,1));
vec4 clip(vec2 p){return vec4(p.x/V.x*2.-1.,1.-p.y/V.y*2.,0,1);}`;

const PROG = GPU && {
  tex: prog(FULL, `in vec2 uv; out vec4 o; uniform sampler2D A; uniform float flip; void main(){o=texture(A,vec2(uv.x,flip>.5?1.-uv.y:uv.y));}`),
  ground: prog(FULL, NOISE + `in vec2 uv; out vec4 o; uniform sampler2D HT; uniform float X0;
float deep(float x){float f=(x-X0)/4.;int i=int(floor(f));return mix(texelFetch(HT,ivec2(clamp(i,0,1023),0),0).g,texelFetch(HT,ivec2(clamp(i+1,0,1023),0),0).g,fract(f));}
float top(float x){float f=(x-X0)/4.;int i=int(floor(f));return mix(texelFetch(HT,ivec2(clamp(i,0,1023),0),0).r,texelFetch(HT,ivec2(clamp(i+1,0,1023),0),0).r,fract(f));}
void main(){
  vec2 p=vec2(uv.x*V.x,(1.-uv.y)*V.y),w=p+C;float s=(top(w.x+6.)-top(w.x-6.))/12.,d=(p.y-top(w.x))/sqrt(1.+s*s);if(d<-1.)discard;
  float e=noise(w*vec2(.03,.05))*12.;
  vec3 c=d<14.+e?vec3(1):d<60.+e*2.?vec3(.90,.95,1.):vec3(.81,.88,.99);                   // 색종이처럼 세 겹
  vec2 g=floor(w/vec2(64,38)),f=(fract(w/vec2(64,38))-.5)*vec2(64,38);                    // 낙서 같은 눈 자국
  if(hash(g)>.62&&d>26.){f+=(vec2(hash(g+3.),hash(g+7.))-.5)*vec2(26,12);float u=abs(f.y+f.x*f.x*.045);if(abs(f.x)<9.&&u<1.5)c=vec3(.66,.75,.94);}
  float th=(deep(w.x-8.)+deep(w.x)+deep(w.x+8.))/3.,sn=th+noise(w*vec2(.09,.0))*7.-3.;sn+=max(0.,th-7.)*5.;                   // 눈이 얇아지면 풀밭이 드러난다
  if(d>sn){float b=d-sn+4.*abs(fract(w.x/9.)-.5);c=b<2.5?vec3(.365,.345,.52):b<14.?vec3(.66,.82,.60):vec3(.84,.75,.64);}
  c=mix(vec3(.365,.345,.52),c,smoothstep(1.8,3.,d));
  float a=clamp(d+1.,0.,1.);o=vec4(c*a,a);}`),
  shade: prog(QUAD + `layout(location=0) in vec4 a; layout(location=1) in float r; out vec2 q; out float k;
void main(){q=K[gl_VertexID];k=a.w;vec2 e=q*vec2(a.z*1.15,a.z*.2),c=vec2(cos(r),sin(r));gl_Position=clip(a.xy+vec2(e.x*c.x-e.y*c.y,e.x*c.y+e.y*c.x)-C);}`,
    `in vec2 q; in float k; out vec4 o; void main(){float a=.45*k*smoothstep(1.,.9,length(q));o=vec4(vec3(.55,.65,.9)*a,a);}`),
  ball: prog(QUAD + `layout(location=0) in vec4 a; layout(location=1) in vec2 b; out vec2 q; flat out vec4 I;
void main(){q=K[gl_VertexID]*1.1;I=a;gl_Position=clip(a.xy-C+q*a.z);}`, NOISE + `
in vec2 q; flat in vec4 I; out vec4 o;
void main(){ // 찌글찌글한 동그라미 + 그늘 한 겹 + 두꺼운 테두리
  float an=atan(q.y,q.x)-I.w;vec2 u=vec2(cos(an),sin(an));
  float rim=1.+.075*(noise(u*1.6+I.z*.01+9.)-.5)+.016*(noise(u*3.+floor(T*5.)*5.)-.5),l=length(q)/rim,px=1./I.z;if(l>1.+px)discard;
  vec3 c=length(q-vec2(-.16,-.2))>.9?vec3(.80,.89,1.):vec3(1);
  vec2 r=u*l;for(int i=0;i<3;i++){float a=float(i)*2.2+.6;vec2 m=r-vec2(cos(a),sin(a))*.68;if(abs(m.x)<.13&&abs(m.y+m.x*m.x*2.)<.022)c=vec3(.70,.80,.96);}
  c=mix(c,vec3(.365,.345,.52),smoothstep(1.-(clamp(I.z*.07,1.5,2.6)+.8)*px,1.-(clamp(I.z*.07,1.5,2.6)-.8)*px,l));
  float a=clamp((1.-l)/px+.5,0.,1.);o=vec4(c*a,a);}`),
  dot: prog(QUAD + `layout(location=0) in vec4 a; layout(location=1) in float s; layout(location=2) in vec4 c; out vec2 q; out vec4 k;
void main(){q=K[gl_VertexID];k=c;float v=length(a.zw);vec2 d=v>1.?a.zw/v:vec2(1,0);float st=1.+min(v*.0035,2.2);
 gl_Position=clip(a.xy-C+(d*q.x*st+vec2(-d.y,d.x)*q.y)*s);}`,
    `in vec2 q; in vec4 k; out vec4 o; void main(){float d=length(q);if(d>1.)discard;float f=k.a>0.?smoothstep(1.,.8,d):pow(1.-d,2.6);o=k*f;}`),
  air: prog(QUAD + `uniform float front; float rnd(float i,uint k){uint h=uint(i)*747796405u+k*2891336453u;h=((h>>((h>>28)+4u))^h)*277803737u;h=(h>>22)^h;return float(h&0xffffffu)/16777216.;}
 out vec2 q; out float k; // 정점 셰이더만으로 도는 수천 개의 먼 눈송이와 가까운 흐린 눈송이
void main(){q=K[gl_VertexID];float i=float(gl_InstanceID)+front*7000.,a=rnd(i,1u),b=rnd(i,2u),z=rnd(i,3u);bool big=front>.5;
 float s=big?mix(4.,7.,z):mix(1.4,3.,z),sp=big?mix(90.,190.,z):mix(26.,62.,z);vec2 S=V+80.;
 float x=mod(a*S.x+windX*sp*3.4+sin(T*.7+i)*14.-C.x*(big?1.3:.25+.4*z),S.x)-40.,y=mod(b*S.y+T*sp-C.y*(big?1.2:.5),S.y)-40.;
 k=big?.5:.9;vec2 d=normalize(vec2(wind*3.2,1.));float st=1.+abs(wind)*(big?.8:1.6);gl_Position=clip(vec2(x,y)+(d*q.x*st+vec2(-d.y,d.x)*q.y)*s);}`,
    `in vec2 q; in float k; out vec4 o; void main(){float d=length(q);if(d>1.)discard;float a=smoothstep(1.,.75,d)*k;o=vec4(vec3(a),a);}`),
  night: prog(FULL, `out vec4 o; uniform float dark; void main(){o=vec4(vec3(.16,.17,.42)*dark,dark);}`),
  fog: prog(FULL, NOISE + `in vec2 uv; out vec4 o; // 바람에 쓸려 가는 눈안개
void main(){vec2 p=vec2(uv.x*V.x,(1.-uv.y)*V.y);float lo=smoothstep(.25,1.,p.y/V.y);
 float m=fbm(vec2((p.x+C.x)*.0042-windX*2.3,p.y*.017+T*.05))*smoothstep(.12,1.1,abs(wind))*(.25+.75*lo)+clamp(amt-.75,0.,1.)*.5*fbm(vec2((p.x+C.x)*.002-windX*1.2,p.y*.005-T*.1));
 float a=floor(clamp(m*1.1,0.,.8)*6.)/6.;o=vec4(vec3(.95,.97,1.)*a,a)*.8;}`)
};
function prog(vs, fs) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, HEAD + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) console.error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
  return { p, u };
}
const tex = (w, hh, i, f, t, filter) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); if (w) gl.texImage2D(gl.TEXTURE_2D, 0, i, w, hh, 0, f, t, null); return x; };
let TA, TB, TU, TH, vao = {};
const UI = layer(), tops = new Float32Array(2048);
function inst(key, sizes) { // 인스턴스마다 읽을 속성 배치
  const v = gl.createVertexArray(), b = gl.createBuffer(), n = sizes.reduce((a, c) => a + c); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b);
  sizes.reduce((o, s, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, n * 4, o * 4); gl.vertexAttribDivisor(i, 1); return o + s; }, 0); vao[key] = { v, b, n };
}
function gfxInit() {
  TA = tex(0, 0, 0, 0, 0, gl.LINEAR); TB = tex(0, 0, 0, 0, 0, gl.LINEAR); TU = tex(0, 0, 0, 0, 0, gl.LINEAR); TH = tex(1024, 1, gl.RG32F, gl.RG, gl.FLOAT, gl.NEAREST);
  vao.none = { v: gl.createVertexArray() }; inst('ball', [4, 2]); inst('shade', [4, 1]); inst('dot', [4, 1, 4]);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
}
if (GPU) gfxInit();
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); setTimeout(() => { save(); location.reload(); }, 600); });

function gfxSize(w, hh, k) {
  if (w === PW && hh === PH && k === pxScale) return;
  PW = w; PH = hh; pxScale = k;
  for (const c of GPU ? [cv, LA.canvas, LB.canvas, UI.canvas] : [flat.canvas]) { c.width = w; c.height = hh; }
}

function render(S) {
  if (!GPU) return render2D(S);
  const paint = (ctx, f, t, cx = 0, cy = 0) => { g = ctx; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, PW, PH); g.setTransform(pxScale, 0, 0, pxScale, -cx * pxScale, -cy * pxScale); f?.(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ctx.canvas); };
  gl.activeTexture(gl.TEXTURE0);
  paint(LA, () => { g.save(); g.setTransform(pxScale, 0, 0, pxScale, 0, 0); backdrop(S.cam); g.restore(); S.back?.(); }, TA, S.cam, S.cy); paint(LB, S.front, TB, S.cam, S.cy); paint(UI, S.ui, TU);
  const x0 = Math.floor(S.cam / COL) * COL - 6 * COL, n = Math.min(1024, Math.ceil(VW / COL) + 14);
  for (let i = 0; i < n; i++) { const x = x0 + i * COL; tops[i * 2 + 1] = S.bed ? S.bed(x) - S.top(x) : 999; tops[i * 2] = (S.top(x - 8) + 2 * S.top(x - 4) + 3 * S.top(x) + 2 * S.top(x + 4) + S.top(x + 8)) / 9 - S.cy; } // 살짝 다듬은 눈 표면
  gl.bindTexture(gl.TEXTURE_2D, TH); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1024, 1, gl.RG, gl.FLOAT, tops); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  const use = (P, o = {}) => {
    const { p, u } = P; gl.useProgram(p);
    gl.uniform2f(u.V ?? null, VW, H); gl.uniform2f(u.C ?? null, S.cam, S.cy);
    for (const [k, v] of Object.entries({ T: T % 3600, GY, wind, windX, amt: S.amt, ...o })) if (u[k]) typeof v === 'number' ? gl.uniform1f(u[k], v) : gl.uniform2f(u[k], ...v);
  };
  const full = t => { gl.bindTexture(gl.TEXTURE_2D, t); gl.bindVertexArray(vao.none.v); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const many = (key, P, rows) => { if (!rows?.length) return; const v = vao[key]; use(P); gl.bindVertexArray(v.v); gl.bindBuffer(gl.ARRAY_BUFFER, v.b); const a = new Float32Array(rows.length * v.n); rows.forEach((r, i) => a.set(r, i * v.n)); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STREAM_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, rows.length); };
  const air = (front, count) => { use(PROG.air, { front }); gl.bindVertexArray(vao.none.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.round(count * clamp(S.amt, 0, 1.6) * VW / 1000)); };

  gl.viewport(0, 0, PW, PH); gl.enable(gl.BLEND);
  use(PROG.tex, { flip: 1 }); full(TA); air(0, 420); many('dot', PROG.dot, S.far); many('ball', PROG.ball, S.behind);
  use(PROG.ground, { X0: x0 }); full(TH);
  many('shade', PROG.shade, S.shades); many('ball', PROG.ball, S.balls);
  use(PROG.tex, { flip: 1 }); full(TB);
  many('dot', PROG.dot, S.bits); air(1, 24);
  const dark = .2 * (1 - daylight()); if (dark > .01) { use(PROG.night, { dark }); full(TB); }
  if (Math.abs(wind) > .12 || S.amt > .75) { use(PROG.fog); full(TB); }
  if (S.ui) { use(PROG.tex, { flip: 1 }); full(TU); }
}

function render2D(S) { // WebGL2 가 없는 기기용
  g = flat; const world = () => g.setTransform(pxScale, 0, 0, pxScale, -S.cam * pxScale, -S.cy * pxScale), base = () => g.setTransform(pxScale, 0, 0, pxScale, 0, 0);
  base(); backdrop(S.cam);
  const bits = l => { for (const [x, y, , , s, r, gg, b, a] of l) if (a) circ(x, y, s * .8, '#fff'); };
  world(); S.back?.(); S.behind?.forEach(b => ballBody(g, b[0], b[1], b[2])); bits(S.far); base();
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= VW + COL; x += COL) g.lineTo(x, S.top(x + S.cam) - S.cy); g.lineTo(VW + 5, H); g.fill(); ink(g);
  world(); S.balls.forEach(b => ballBody(g, b[0], b[1], b[2])); S.front?.(); bits(S.bits); base(); S.ui?.();
}
