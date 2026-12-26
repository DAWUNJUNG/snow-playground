'use strict';
// GPU 그림: 하늘(오로라·달·산맥) → 뒤 그림 → 눈밭 → 눈덩이 → 앞 그림 → 눈송이 → 빛 번짐·눈안개
// WebGL2 가 없으면 render() 가 2D 로 대신 그린다
const gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
const GPU = !!gl && !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
// webgl2 컨텍스트를 얻고도 실수 버퍼를 못 쓰는 드문 기기는 캔버스를 바꿔 2D 로 간다
const flat = GPU ? null : gl ? (() => { const c = document.createElement('canvas'); c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'; cv.after(c); return c.getContext('2d'); })() : cv.getContext('2d');
const layer = () => document.createElement('canvas').getContext('2d');
const LA = layer(), LB = layer(); // 뒤 그림, 앞 그림
let pxScale = 1, PW = 1, PH = 1, fbo = null;

const NOISE = `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float cell(ivec2 q){uint h=uint(q.x)*374761393u+uint(q.y)*668265263u;h=(h^(h>>13))*1274126177u;h^=h>>16;return float(h&0xffffffu)/16777216.;} // 반복 무늬가 없는 칸 난수
float hash3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float noise3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+7.1;a*=.5;}return s;}
`;
const HEAD = `#version 300 es
precision highp float; precision highp int;
uniform vec2 V; uniform vec2 C; uniform float T, GY, wind, windX, amt; // V 화면 크기, C 카메라
`;
const LIT = `
uniform vec3 Lp[6]; uniform vec3 Lc[6];
const vec3 MOON=normalize(vec3(.32,-.74,.58));
vec3 lamps(vec3 p, vec3 n){vec3 s=vec3(0);for(int i=0;i<6;i++){vec3 d=vec3(Lp[i].xy-p.xy,38.-p.z);float l=length(d),k=clamp(1.-l/max(Lp[i].z,1.),0.,1.);s+=Lc[i]*k*k*(.25+.75*max(dot(n,d/l),0.));}return s;}
`;
const FULL = `out vec2 uv; void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);uv=p*.5+.5;gl_Position=vec4(p,0,1);}`;
const QUAD = `const vec2 K[4]=vec2[4](vec2(-1,-1),vec2(1,-1),vec2(-1,1),vec2(1,1));
vec4 clip(vec2 p){return vec4(p.x/V.x*2.-1.,1.-p.y/V.y*2.,0,1);}`;

const PROG = GPU && {
  sky: prog(FULL, NOISE + `in vec2 uv; out vec4 o;
float ridge(float x,float s){return fbm(vec2(x,s))*.75+.25*(1.-abs(noise(vec2(x*2.7,s+9.))*2.-1.));}
float pine(vec2 p,float w,float h0,float s){ // 침엽수 숲 실루엣
  float r=0.;for(int k=0;k<2;k++){float x=p.x+float(k)*w*.5,i=floor(x/w),f=(fract(x/w)-.5)*w,r1=hash(vec2(i,s+float(k))),t=h0*(.6+.7*r1),u=(p.y+t)/t;
   if(u>0.){float saw=fract(u*7.);r=max(r,smoothstep(1.2,-1.2,abs(f+(r1-.5)*w*.4)-w*.42*u*(.55+.5*saw)));}}return r;}
void main(){
  vec2 p=vec2(uv.x*V.x,(1.-uv.y)*V.y);float y=p.y/GY;
  vec3 c=mix(vec3(.012,.018,.075),vec3(.05,.085,.27),smoothstep(0.,.55,y));c=mix(c,vec3(.30,.20,.42),smoothstep(.45,.85,y));c=mix(c,vec3(.72,.38,.42),smoothstep(.74,1.02,y)*.7);
  for(int k=0;k<2;k++){vec2 q=p/(k==0?17.:31.)-C.x*.0006,i=floor(q);float r=hash(i+float(k)*31.);if(r>.86){vec2 f=fract(q)-.5-(vec2(hash(i+3.),hash(i+8.))-.5)*.7;float tw=.55+.45*sin(T*(1.+r*3.)+r*90.);c+=vec3(.8,.9,1.2)*tw*exp(-dot(f,f)*(k==0?420.:560.))*(k==0?.9:2.)*(1.-smoothstep(.4,.8,y));}}
  // 오로라: 흔들리는 커튼 세 겹
  float X=p.x*.0021+C.x*.00006;
  for(int k=0;k<3;k++){float z=float(k),x=X*(1.+z*.35)+z*4.+T*.012*(1.+z);float b=.42-.1*z+.16*(fbm(vec2(x*1.6,T*.03+z*7.))-.5)*2.;
   float d=b-y,ray=.45+.9*pow(noise(vec2(x*17.+fbm(vec2(x*3.,T*.08))*5.,T*.14+z)),1.6);
   float I=(d>0.?exp(-d*(5.2+z)):exp(d*46.))*ray*(.35+.9*noise(vec2(x*.9+3.,T*.05+z)));
   c+=I*mix(vec3(.08,.95,.62),mix(vec3(.18,.42,1.1),vec3(.85,.2,.9),smoothstep(.12,.4,d)),smoothstep(.0,.22,d))*(.36-.07*z);}
  vec2 m=p-vec2(V.x*.56-C.x*.03,118.);float md=length(m); // 달
  c+=vec3(.62,.66,.95)*(.26*exp(-md*.02)+.13*exp(-md*.005));
  float cr=fbm(m*.05+4.);vec3 mc=vec3(1.12,1.06,.92)*(.42+.95*cr)*(.72+.28*smoothstep(46.,-30.,m.x*.6+m.y*.5));c=mix(c,mc,smoothstep(43.5,41.5,md));
  float cl=smoothstep(.52,.85,fbm(vec2(p.x*.0032+C.x*.0001-windX*.02-T*.004,p.y*.012)));c=mix(c,vec3(.24,.25,.46),cl*.42*smoothstep(.95,.3,y));
  // 먼 산맥: 달빛 받는 능선과 안개
  for(int k=0;k<3;k++){float z=float(k),par=.06+.08*z,x=(p.x+C.x*par)*(.0026+.0009*z)+z*13.;
   float r=GY-(250.-72.*z)-(190.-40.*z)*(ridge(x,z*3.)-.45),d=p.y-r;
   if(d>-1.5){float e=(ridge(x+.012,z*3.)-ridge(x-.012,z*3.))*7.;float g=fbm(vec2(x*7.+d*.006*clamp(e*3.,-1.,1.),d*.014+z));
    float snow=smoothstep(.36,.6,g+.34*exp(-d*.012));vec3 mcol=mix(vec3(.055,.075,.2),vec3(.42,.5,.86)*(.62-.5*clamp(e,-1.,1.)),snow);
    mcol=mix(mcol,mix(vec3(.22,.2,.45),vec3(.56,.36,.52),smoothstep(.55,1.,y)),clamp(.62-.17*z+d*.0022,0.,1.));c=mix(c,mcol,clamp(d+1.5,0.,1.));}}
  for(int k=0;k<2;k++){float z=float(k),gx=p.x+C.x*(.34+.2*z),g=GY-(86.-34.*z)-16.*noise(vec2(gx*.006,z*5.));float f=pine(vec2(gx,p.y-g),30.+12.*z,64.+34.*z,z*17.);
   vec3 pc=mix(vec3(.17,.2,.42),vec3(.055,.09,.2),z);pc+=vec3(.2,.26,.42)*smoothstep(.55,.8,noise(vec2(gx*.21,p.y*.17)))*.22;c=mix(c,pc,f*step(p.y,g+30.));
   c=mix(c,mix(vec3(.42,.42,.7),vec3(.34,.42,.72),z),smoothstep(g-14.,g+24.,p.y)*.9);}
  o=vec4(c,1);}`),
  tex: prog(FULL, `in vec2 uv; out vec4 o; uniform sampler2D A; uniform float flip; void main(){o=texture(A,vec2(uv.x,flip>.5?1.-uv.y:uv.y));}`),
  ground: prog(FULL, NOISE + LIT + `in vec2 uv; out vec4 o; uniform sampler2D HT; uniform float X0;
float top(float x){float f=(x-X0)/4.;int i=int(floor(f));return mix(texelFetch(HT,ivec2(clamp(i,0,1023),0),0).r,texelFetch(HT,ivec2(clamp(i+1,0,1023),0),0).r,fract(f));}
float relief(vec2 w,float m){return fbm(vec2(w.x*.011,w.y*.03))*15.+fbm(w*vec2(.06,.13))*2.6+m*34.*(1.-abs(fbm(w*vec2(.0105,.0085)+3.)*2.-1.));}
void main(){
  vec2 p=vec2(uv.x*V.x,(1.-uv.y)*V.y),w=p+C;float x=w.x,h=top(x),d=p.y-h;if(d<-1.)discard;
  float s=(top(x+26.)+top(x+12.)-top(x-12.)-top(x-26.))/76.,f=smoothstep(0.,70.,d),m=smoothstep(110.,330.,GY-h)*smoothstep(8.,90.,d);
  vec2 n2=normalize(vec2(s,-1.));float r0=relief(w,m);vec2 g=vec2(relief(w+vec2(2,0),m)-r0,relief(w+vec2(0,2),m)-r0)*.5;
  vec3 n=normalize(vec3(n2*mix(1.,.5,f)-g*mix(.35,.8,f),mix(.42,.86,f)));
  float df=clamp(dot(n,MOON)*.85+.15,0.,1.);
  vec3 c=mix(vec3(.10,.15,.40),vec3(.78,.84,1.0),pow(df,1.3));
  c+=vec3(.05,.05,.10)*max(-n.y,0.);                              // 하늘빛
  c=mix(c,c*vec3(.44,.52,.82),smoothstep(20.,330.,d)*.8);          // 아래로 갈수록 푸르게
  c+=vec3(.20,.24,.32)*exp(-max(d,0.)*.22);                        // 달빛 받은 가장자리
  c+=lamps(vec3(p,0.),n)*vec3(.42,.40,.38);
  ivec2 q=ivec2(floor(w/2.2));float k=cell(q);                             // 반짝이는 눈 결정
  if(k>.9925)c+=vec3(1.5,1.7,2.1)*pow(.5+.5*sin(T*(1.2+k*2.)+cell(q+7)*60.+C.x*.05),14.)*(.35+df)*smoothstep(260.,0.,d);
  float a=clamp(d+1.,0.,1.);o=vec4(c*a,a);}`),
  shade: prog(QUAD + `layout(location=0) in vec4 a; layout(location=1) in float r; out vec2 q; out float k;
void main(){q=K[gl_VertexID];k=a.w;vec2 e=q*vec2(a.z*1.7,a.z*.42),c=vec2(cos(r),sin(r));gl_Position=clip(a.xy+vec2(e.x*c.x-e.y*c.y,e.x*c.y+e.y*c.x)-C);}`,
    `in vec2 q; in float k; out vec4 o; void main(){float d=dot(q,q);float a=.62*k*exp(-d*3.2)*(1.-smoothstep(.7,1.,d));o=vec4(vec3(.05,.08,.26)*a,a);}`),
  ball: prog(QUAD + `layout(location=0) in vec4 a; layout(location=1) in vec2 b; out vec2 q; flat out vec4 I; flat out vec2 ao; out vec2 p;
void main(){q=K[gl_VertexID]*1.08;I=a;ao=b;p=a.xy-C+q*a.z;gl_Position=clip(p);}`, NOISE + LIT + `
in vec2 q; in vec2 p; flat in vec4 I; flat in vec2 ao; out vec4 o;
float bump(vec3 v,float r){return noise3(v*2.4)*.55+noise3(v*6.)*.28+noise3(v*r*.32)*.13;}
void main(){
  float cs=cos(-I.w),sn=sin(-I.w);mat2 M=mat2(cs,sn,-sn,cs);float an=atan(q.y,q.x);
  float rim=1.+.018*(noise(vec2(cos(an-I.w),sin(an-I.w))*5.+I.z)-.5)*2.,l=length(q)/rim,px=1.3/I.z;if(l>1.+px)discard;
  float z=sqrt(max(1.-l*l,0.));vec3 n=vec3(q/rim,z),v=vec3(M*n.xy,z)+I.z*.37;
  float b0=bump(v,I.z);const float e=.03;vec3 gr=vec3(bump(v+vec3(e,0,0),I.z),bump(v+vec3(0,e,0),I.z),bump(v+vec3(0,0,e),I.z))-b0;gr/=e;gr.xy=gr.xy*M;
  vec3 N=normalize(n-gr*.10);
  float d=dot(N,MOON),df=smoothstep(-.35,1.,d);
  vec3 c=mix(vec3(.18,.24,.46),vec3(.92,.96,1.04),pow(df,1.2));
  c+=vec3(.08,.10,.18)*smoothstep(-.6,.2,d)*(1.-smoothstep(.2,.7,d));          // 눈 속으로 스며드는 빛
  c+=vec3(.20,.24,.36)*max(N.y,0.)*.75;                                       // 눈밭에서 되비치는 빛
  c*=.84+.32*b0;
  c+=vec3(.30,.52,.62)*pow(1.-z,3.2)*(.35+.65*max(-N.y,0.));                  // 오로라 테두리 빛
  vec2 uvb=q;c*=1.-ao.x*.5*smoothstep(.62,1.05,-uvb.y)*smoothstep(.75,.2,abs(uvb.x));c*=1.-ao.y*.42*smoothstep(.6,1.05,uvb.y);
  c+=lamps(vec3(p,I.z*z),N)*.5;
  vec2 g=floor(v.xy*I.z/2.1);float k=hash(g+floor(v.z*3.));if(k>.985)c+=vec3(1.5,1.7,2.)*pow(.5+.5*sin(T*2.+k*900.+I.w*3.),12.)*df;
  float a=clamp((1.-l)/px+.5,0.,1.);o=vec4(c*a,a);}`),
  dot: prog(QUAD + `layout(location=0) in vec4 a; layout(location=1) in float s; layout(location=2) in vec4 c; out vec2 q; out vec4 k;
void main(){q=K[gl_VertexID];k=c;float v=length(a.zw);vec2 d=v>1.?a.zw/v:vec2(1,0);float st=1.+min(v*.0035,2.2);
 k.rgb*=c.a>0.?1./sqrt(st):1.;gl_Position=clip(a.xy-C+(d*q.x*st+vec2(-d.y,d.x)*q.y)*s);}`,
    `in vec2 q; in vec4 k; out vec4 o; void main(){float d=length(q);if(d>1.)discard;float f=k.a>0.?smoothstep(1.,.35,d):pow(1.-d,2.6);o=k*f;}`),
  air: prog(QUAD + `uniform float front; float rnd(float i,uint k){uint h=uint(i)*747796405u+k*2891336453u;h=((h>>((h>>28)+4u))^h)*277803737u;h=(h>>22)^h;return float(h&0xffffffu)/16777216.;}
 out vec2 q; out float k; // 정점 셰이더만으로 도는 수천 개의 먼 눈송이와 가까운 흐린 눈송이
void main(){q=K[gl_VertexID];float i=float(gl_InstanceID)+front*7000.,a=rnd(i,1u),b=rnd(i,2u),z=rnd(i,3u);bool big=front>.5;
 float s=big?mix(4.,15.,z*z):mix(.8,2.2,z),sp=big?mix(90.,190.,z):mix(26.,62.,z);vec2 S=V+80.;
 float x=mod(a*S.x+windX*sp*3.4+sin(T*.7+i)*14.-C.x*(big?1.3:.25+.4*z),S.x)-40.,y=mod(b*S.y+T*sp-C.y*(big?1.2:.5),S.y)-40.;
 k=big?.16-.1*z:.35+.4*z;vec2 d=normalize(vec2(wind*3.2,1.));float st=1.+abs(wind)*(big?.8:1.6);gl_Position=clip(vec2(x,y)+(d*q.x*st+vec2(-d.y,d.x)*q.y)*s);}`,
    `in vec2 q; in float k; out vec4 o; void main(){float d=length(q);if(d>1.)discard;float a=smoothstep(1.,.3,d)*k;o=vec4(vec3(.86,.92,1.1)*a,a*.8);}`),
  down: prog(FULL, `in vec2 uv; out vec4 o; uniform sampler2D A; uniform vec2 px; uniform float cut;
void main(){vec3 c=vec3(0);for(int i=0;i<4;i++)c+=texture(A,uv+px*vec2(i%2==0?-1.:1.,i<2?-1.:1.)).rgb;c*=.25;if(cut>0.){float m=max(c.r,max(c.g,c.b));c*=smoothstep(cut,cut+.7,m);}o=vec4(min(c,vec3(6)),1);}`),
  up: prog(FULL, `in vec2 uv; out vec4 o; uniform sampler2D A; uniform vec2 px;
void main(){vec3 c=texture(A,uv).rgb*4.;for(int i=0;i<4;i++){float s=i%2==0?-1.:1.;c+=texture(A,uv+px*(i<2?vec2(s,0):vec2(0,s))).rgb*2.;c+=texture(A,uv+px*vec2(s,i<2?-1.:1.)).rgb;}o=vec4(c/16.,1);}`),
  end: prog(FULL, NOISE + `in vec2 uv; out vec4 o; uniform sampler2D A,B,U;
void main(){vec2 p=vec2(uv.x*V.x,(1.-uv.y)*V.y);vec3 c=texture(A,uv).rgb+texture(B,uv).rgb*.42;
 float aw=abs(wind),lo=smoothstep(.25,1.,p.y/V.y); // 바람에 쓸려 가는 눈안개
 float m=fbm(vec2((p.x+C.x)*.0042-windX*2.3,p.y*.017+T*.05))*smoothstep(.12,1.1,aw)*(.25+.75*lo);
 m+=clamp(amt-.75,0.,1.)*.5*fbm(vec2((p.x+C.x)*.002-windX*1.2,p.y*.005-T*.1));
 c=mix(c,vec3(.62,.70,.95),clamp(m*.85,0.,.72));
 c=mix(c,1.-exp(-c*1.5),.3);vec2 q=uv-.5;c*=1.-dot(q,q)*.62;
 c+=(hash(uv*V+fract(T))-.5)*.012;vec4 u=texture(U,vec2(uv.x,1.-uv.y));o=vec4(c*(1.-u.a)+u.rgb,1);}`)
};
function prog(vs, fs) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, HEAD + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) console.error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
  return { p, u };
}
const tex = (w, hh, i, f, t, filter) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); if (w) gl.texImage2D(gl.TEXTURE_2D, 0, i, w, hh, 0, f, t, null); return x; };
const target = (w, hh) => { w = Math.max(1, w | 0); hh = Math.max(1, hh | 0); const t = tex(w, hh, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h: hh }; };
let TA, TB, TU, TH, vao = {};
const UI = layer(), tops = new Float32Array(1024);
function inst(key, sizes) { // 인스턴스마다 읽을 속성 배치
  const v = gl.createVertexArray(), b = gl.createBuffer(), n = sizes.reduce((a, c) => a + c); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b);
  sizes.reduce((o, s, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, n * 4, o * 4); gl.vertexAttribDivisor(i, 1); return o + s; }, 0); vao[key] = { v, b, n };
}
function gfxInit() {
  TA = tex(0, 0, 0, 0, 0, gl.LINEAR); TB = tex(0, 0, 0, 0, 0, gl.LINEAR); TU = tex(0, 0, 0, 0, 0, gl.LINEAR); TH = tex(1024, 1, gl.R32F, gl.RED, gl.FLOAT, gl.NEAREST);
  vao.none = { v: gl.createVertexArray() }; inst('ball', [4, 2]); inst('shade', [4, 1]); inst('dot', [4, 1, 4]);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
}
if (GPU) gfxInit();
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); setTimeout(() => { save(); location.reload(); }, 600); });

function gfxSize(w, hh, k) {
  if (w === PW && hh === PH && k === pxScale) return;
  PW = w; PH = hh; pxScale = k;
  for (const c of GPU ? [cv, LA.canvas, LB.canvas, UI.canvas] : [flat.canvas]) { c.width = w; c.height = hh; }
  if (!GPU) return;
  if (fbo) for (const t of [fbo.sky, fbo.main, ...fbo.mip]) { gl.deleteTexture(t.t); gl.deleteFramebuffer(t.f); }
  fbo = { sky: target(w / 2, hh / 2), main: target(w, hh), mip: [2, 4, 8, 16, 32, 64].map(d => target(w / d, hh / d)) };
}

function render(S) {
  if (!GPU) return render2D(S);
  const paint = (ctx, f, t, cx = 0, cy = 0) => { g = ctx; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, PW, PH); g.setTransform(pxScale, 0, 0, pxScale, -cx * pxScale, -cy * pxScale); f?.(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ctx.canvas); };
  gl.activeTexture(gl.TEXTURE0);
  paint(LA, S.back, TA, S.cam, S.cy); paint(LB, S.front, TB, S.cam, S.cy); paint(UI, S.ui, TU);
  const x0 = Math.floor(S.cam / COL) * COL - 6 * COL, n = Math.min(1024, Math.ceil(VW / COL) + 14);
  for (let i = 0; i < n; i++) { const x = x0 + i * COL; tops[i] = (S.top(x - 8) + 2 * S.top(x - 4) + 3 * S.top(x) + 2 * S.top(x + 4) + S.top(x + 8)) / 9 - S.cy; } // 살짝 다듬은 눈 표면
  gl.bindTexture(gl.TEXTURE_2D, TH); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1024, 1, gl.RED, gl.FLOAT, tops); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  const use = (P, o = {}) => {
    const { p, u } = P; gl.useProgram(p);
    gl.uniform2f(u.V ?? null, VW, H); gl.uniform2f(u.C ?? null, S.cam, S.cy);
    for (const [k, v] of Object.entries({ T: T % 3600, GY, wind, windX, amt: S.amt, ...o })) if (u[k]) typeof v === 'number' ? gl.uniform1f(u[k], v) : gl.uniform2f(u[k], ...v);
    if (u.Lp) { const a = new Float32Array(18), b = new Float32Array(18); S.lights.slice(0, 6).forEach((l, i) => { a.set([l.x - S.cam, l.y - S.cy, l.r], i * 3); b.set(l.c, i * 3); }); gl.uniform3fv(u.Lp, a); gl.uniform3fv(u.Lc, b); }
  };
  const to = t => { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.f : null); gl.viewport(0, 0, t ? t.w : PW, t ? t.h : PH); };
  const full = t => { gl.bindTexture(gl.TEXTURE_2D, t); gl.bindVertexArray(vao.none.v); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const many = (key, P, rows) => { if (!rows?.length) return; const v = vao[key]; use(P); gl.bindVertexArray(v.v); gl.bindBuffer(gl.ARRAY_BUFFER, v.b); const a = new Float32Array(rows.length * v.n); rows.forEach((r, i) => a.set(r, i * v.n)); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STREAM_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, rows.length); };
  const air = (front, count) => { use(PROG.air, { front }); gl.bindVertexArray(vao.none.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.round(count * clamp(S.amt, 0, 1.6) * VW / 1000)); };

  gl.disable(gl.BLEND); to(fbo.sky); use(PROG.sky); full(null);
  to(fbo.main); use(PROG.tex, { flip: 0 }); full(fbo.sky.t);
  gl.enable(gl.BLEND);
  air(0, 2600); use(PROG.tex, { flip: 1 }); full(TA); many('dot', PROG.dot, S.far); many('ball', PROG.ball, S.behind);
  use(PROG.ground, { X0: x0 }); full(TH);
  many('shade', PROG.shade, S.shades); many('ball', PROG.ball, S.balls);
  use(PROG.tex, { flip: 1 }); full(TB);
  many('dot', PROG.dot, S.glow); many('dot', PROG.dot, S.bits); air(1, 90);
  gl.disable(gl.BLEND);
  let src = fbo.main; // 빛 번짐: 밝은 곳만 줄여 가며 흐린 뒤 다시 키우며 더한다
  for (const m of fbo.mip) { to(m); use(PROG.down, { px: [.5 / src.w, .5 / src.h], cut: src === fbo.main ? 1.02 : 0 }); full(src.t); src = m; }
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  for (let i = fbo.mip.length - 1; i > 0; i--) { const s = fbo.mip[i]; to(fbo.mip[i - 1]); use(PROG.up, { px: [1 / s.w, 1 / s.h] }); full(s.t); }
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.BLEND);
  to(null); use(PROG.end); gl.uniform1i(PROG.end.u.B, 1); gl.uniform1i(PROG.end.u.U, 2);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, fbo.mip[0].t); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, TU); gl.activeTexture(gl.TEXTURE0); full(fbo.main.t);
}

function render2D(S) { // WebGL2 가 없는 기기용
  g = flat; const world = () => g.setTransform(pxScale, 0, 0, pxScale, -S.cam * pxScale, -S.cy * pxScale), base = () => g.setTransform(pxScale, 0, 0, pxScale, 0, 0);
  base(); g.fillStyle = grad(g, 0, 0, 0, H, '#0b1036', '#2b3478', '#a8688f'); g.fillRect(0, 0, VW, H); circ(VW * .56, 118, 42, '#fff3cf');
  const bits = l => { for (const [x, y, , , s, r, gg, b, a] of l) if (a) circ(x, y, s * .8, '#fff'); };
  world(); S.back?.(); S.behind?.forEach(b => ballBody(g, b[0], b[1], b[2])); bits(S.far); base();
  g.fillStyle = grad(g, 0, H * .4, 0, H, '#ffffff', '#b4c1ec'); g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= VW + COL; x += COL) g.lineTo(x, S.top(x + S.cam) - S.cy); g.lineTo(VW + 5, H); g.fill();
  world(); S.balls.forEach(b => ballBody(g, b[0], b[1], b[2])); S.front?.(); bits(S.bits); base(); S.ui?.();
}
