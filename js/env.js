// Clima, céu, luz e pós-processamento.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { WEATHER } from './data.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const num = (v, d = 0) => Number.isFinite(v) ? v : d;
const QUAL = {
  leve: { rain: 1000, splash: 0, shadow: 512, oct: 2, post: false },
  baixa: { rain: 2500, splash: 0, shadow: 1024, oct: 3, post: false },
  media: { rain: 6000, splash: 260, shadow: 2048, oct: 4, post: true },
  alta: { rain: 11000, splash: 520, shadow: 3072, oct: 5, post: true },
};

function noiseTexture(n = 128) {
  const d = new Uint8Array(n * n * 4);
  let s = 9157;
  for (let i = 0; i < d.length; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; d[i] = (s >> 16) & 255; }
  const t = new THREE.DataTexture(d, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

const SKY_V = /* glsl */`
varying vec3 vDir;
void main(){
  vDir = position;
  // só a rotação da câmera: o domo acompanha qualquer câmera e fica no plano distante
  vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
  gl_Position = p.xyww;
}`;
const SKY_F = /* glsl */`
varying vec3 vDir;
uniform sampler2D uNoise;
uniform vec3 uZen, uHor, uGlow, uSun, uMoon, uSunCol, uCloudLit, uCloudDark, uBoltDir;
uniform float uCloud, uFogAmt, uNight, uTime, uFlash, uRainbow, uEnv, uGray;
uniform vec2 uWind;
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return texture2D(uNoise,(i+f+.5)/128.).r; }
float fbm(vec2 p){ float a=.5, s=0., t=0.; for(int i=0;i<OCT;i++){ s+=a*n2(p); t+=a; p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s/t; }
float h3(vec3 p){ p=fract(p*vec3(.1031,.11369,.13787)); p+=dot(p,p.yzx+19.19); return fract((p.x+p.y)*p.z); }
void main(){
  vec3 d = normalize(vDir);
  float y = max(d.y, 0.);
  float sd = dot(d, uSun);
  float g = pow(1.-y, 3.2);
  vec3 col = mix(uZen, uHor, mix(g, 1., pow(1.-y, 22.)*.9));
  // clarão do sol espalhado perto do horizonte
  float az = pow(max(dot(normalize(d.xz+1e-5), normalize(uSun.xz+1e-5))*.5+.5, 0.), 4.);
  col += uGlow * (az*pow(1.-y, 6.)*.75 + pow(max(sd,0.), 10.)*.35);
  float clear = 1.-uGray;
  col += uSunCol * (pow(max(sd,0.), 90.)*.22 + pow(max(sd,0.), 900.)*.9) * clear;
  if(uEnv < .5) col += uSunCol * smoothstep(.99990,.99996,sd) * 26. * clear;
  // estrelas e lua
  if(uNight > .02 && d.y > 0.){
    vec3 sp = d*170., id = floor(sp); float h = h3(id);
    float st = smoothstep(.32,.0,length(fract(sp)-.5)) * step(.985,h);
    col += vec3(.8,.88,1.)*st*(.35+.65*fract(h*913.))*(.75+.25*sin(uTime*3.+h*900.))*uNight*smoothstep(.0,.25,d.y)*1.1;
    float band = pow(max(1.-abs(dot(d,normalize(vec3(.5,.35,-.7)))),0.),9.);
    col += vec3(.05,.06,.1)*band*fbm(d.xz*9.+d.y*5.)*uNight*.7;
    float md = dot(d,uMoon);
    col += vec3(.35,.42,.55)*(pow(max(md,0.),500.)*.35+pow(max(md,0.),30.)*.06)*uNight;
    float disc = smoothstep(.99982,.99989,md);
    col = mix(col, vec3(1.5,1.55,1.6)*(.65+.5*n2(d.xy*190.)), disc*uNight);
  }
  // nuvens em plano curvo
  if(d.y > .005){
    vec2 p = d.xz/(d.y+.16)*1.5;
    vec2 w = uWind;
    float warp = n2(p*.8+w*.5);
    float n = fbm(p*1.25+w+warp*.7);
    float cov = mix(.70,.22,uCloud);
    float den = smoothstep(cov, cov+mix(.17,.34,uCloud), n);
    float n1 = fbm(p*1.25+w+warp*.7 + normalize(uSun.xz+uMoon.xz*uNight*2.+1e-4)*.16);
    float lit = clamp(.62+(n-n1)*3.2,0.,1.);
    float thick = smoothstep(cov,cov+.45,n);
    vec3 cc = mix(uCloudDark, uCloudLit, lit*(1.-thick*mix(.35,.55,uGray)));
    cc += uSunCol*pow(max(sd,0.),12.)*(1.-thick)*.35*clear;
    cc += uGlow*az*.35;
    float bl = pow(max(dot(d,uBoltDir),0.),6.);
    cc += vec3(.62,.7,1.)*uFlash*(.35+2.2*bl)*(.4+n);
    float hz = smoothstep(.0,.2,d.y);
    col = mix(col, cc, den*hz*mix(.93,1.,uGray));
  }
  // arco-íris a 42 graus do ponto oposto ao sol
  if(uRainbow > .01){
    float a = degrees(acos(clamp(dot(d,-uSun),-1.,1.)));
    float t = (a-40.4)/2.2, t2 = (53.4-a)/3.2;
    vec3 rb = clamp(vec3(1.-abs(t-.95)*2.2, 1.-abs(t-.55)*2.4, 1.-abs(t-.15)*2.4),0.,1.);
    vec3 rb2 = clamp(vec3(1.-abs(t2-.95)*2.2, 1.-abs(t2-.55)*2.4, 1.-abs(t2-.15)*2.4),0.,1.);
    col += (rb*.5+rb2*.12)*uRainbow*smoothstep(-.02,.06,d.y);
  }
  col += vec3(.5,.58,.85)*uFlash*.12;
  float f = max(uFogAmt*exp(-y*mix(9.,.35,uFogAmt)), pow(1.-y,60.));
  col = mix(col, uHor, clamp(f,0.,1.));
  if(uEnv > .5 && d.y < 0.) col = mix(uHor, uHor*vec3(.34,.33,.28), smoothstep(0.,-.12,d.y));
  col += (h3(vec3(gl_FragCoord.xy,1.))-.5)/500.;
  gl_FragColor = vec4(max(col,0.),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// Volume de chuva preso à câmera; cada gota é um quad alongado na velocidade relativa.
const RAIN_V = /* glsl */`
attribute vec4 aOff;
uniform vec3 uCam, uDisp, uRel; uniform float uLen, uWidth, uNear, uHail;
varying vec2 vUv; varying float vA;
const vec3 B = vec3(46.,26.,46.);
void main(){
  vec3 c = mod(aOff.xyz*B + uDisp - uCam, B) - B*.5;
  float dist = length(c);
  vec3 dir = normalize(uRel);
  vec3 side = normalize(cross(dir, c + vec3(1e-3)));
  float len = uLen*(.6+.8*aOff.w);
  float wid = uWidth*(1.+dist*.055);
  if(uHail>.5){ len = wid = .012+.016*aOff.w; }
  vec3 p = c + dir*position.y*len + side*position.x*wid;
  vUv = position.xy*2.;
  vA = smoothstep(uNear, uNear+1.6, dist)*(1.-smoothstep(15.,23.,dist))*(.55+.45*aOff.w);
  gl_Position = projectionMatrix*viewMatrix*vec4(p+uCam,1.);
}`;
const RAIN_F = /* glsl */`
uniform vec3 uCol; uniform float uAlpha, uHail; varying vec2 vUv; varying float vA;
void main(){
  float a = uHail>.5 ? smoothstep(1.,.6,length(vUv)) : max(1.-vUv.x*vUv.x,0.)*max(1.-vUv.y*vUv.y,0.);
  gl_FragColor = vec4(uCol*(uHail>.5? 1.7-.5*length(vUv-vec2(-.3,.4)):1.), a*vA*uAlpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// Respingos no chão (coroas) e pedras de granizo quicando.
const SPL_V = /* glsl */`
attribute vec4 aOff;
uniform vec3 uFocus; uniform vec2 uSlope; uniform float uTime, uHail;
varying vec2 vUv; varying float vT;
float h(float n){ return fract(sin(n)*43758.5453); }
void main(){
  float per = uHail>.5 ? .9+aOff.w*.5 : .28+aOff.w*.16;
  float k = uTime/per + aOff.z*17.; float id = floor(k); vT = fract(k);
  float s = mod(id,512.)*.173+aOff.x*91.+aOff.y*37.;
  vec2 q = vec2(h(s),h(s+3.1));
  const float R = 34.;
  vec2 g = mod(q*R - uFocus.xz, R) - R*.5;       // posição estável no mundo
  if(uHail>.5) g += (vec2(h(s+7.),h(s+9.))-.5)*vT*1.4;
  vec3 c = vec3(g.x+uFocus.x, uFocus.y+dot(g,uSlope)+.02, g.y+uFocus.z);
  vec3 toC = cameraPosition-c; vec3 r = normalize(vec3(toC.z,0.,-toC.x)+1e-4);
  vec3 u = vec3(0.,1.,0.); float sz;
  if(uHail>.5){ float b = vT<.6 ? vT/.6 : (vT-.6)/.4; float H = vT<.6 ? .34 : .09;
    c.y += 4.*H*(.5+aOff.w)*b*(1.-b); sz = .022+.018*aOff.w; u = normalize(cross(r,normalize(toC))); if(u.y<0.) u=-u;
    c += r*position.x*sz + u*position.y*sz; }
  else { sz = .05+.11*vT; c += r*position.x*sz*1.5 + u*(position.y+.5)*sz*(1.1-vT*.5); }
  vUv = position.xy*2.;
  gl_Position = projectionMatrix*viewMatrix*vec4(c,1.);
}`;
const SPL_F = /* glsl */`
uniform vec3 uCol; uniform float uAlpha, uHail; varying vec2 vUv; varying float vT;
void main(){
  float a;
  if(uHail>.5) a = smoothstep(1.,.7,length(vUv));
  else { float y = vUv.y*.5+.5; float rim = abs(length(vec2(vUv.x, (y-.95)*1.15))-.82);
    a = smoothstep(.2,.02,rim)*step(y,.95)*(1.-vT)*(.55+.45*sin(vUv.x*19.)) + smoothstep(.25,.0,y)*(1.-abs(vUv.x))*(1.-vT)*.6; }
  gl_FragColor = vec4(uCol*(uHail>.5?1.7:1.), clamp(a,0.,1.)*uAlpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// Gotas no vidro. gota(uv) devolve deslocamento (xy), máscara (z) e brilho (w).
const DROPS = /* glsl */`
uniform float uT, uAmt, uAcc, uWipe, uWipeOn, uSpd;
vec3 hh(vec2 p){ vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); a+=dot(a,a.yxz+33.33); return fract((a.xxy+a.yzz)*a.zyx); }
// tempo desde a última passada do limpador, de 0 (acabou de limpar) a 1
float dry(vec2 p){
  float best = 1.;
  for(int i=0;i<2;i++){
    vec2 q = p - vec2(i==0?-.95:.12, -.62); float r = length(q);
    float a = atan(q.y,q.x)/3.14159;                // 0..1 da direita à esquerda
    if(r<.12||r>1.12||a<.02||a>.93) continue;
    float x=(a-.02)/.91, t1=x*.36, t2=.76-x*.36;
    float s = uWipe>t2?uWipe-t2 : uWipe>t1?uWipe-t1 : uWipe+1.-t2;
    best = min(best, s);
  }
  return best;
}
vec4 gota(vec2 p){
  vec4 o = vec4(0.);
  float lvl = uWipeOn>.5 ? min(uAcc, mix(.04,.75,smoothstep(0.,1.,dry(p)))) : uAcc;
  if(dry(p)>=1.) lvl = uAcc;
  lvl *= uAmt;
  for(int k=0;k<3;k++){
    float sc = k==0?14.:k==1?27.:48.;
    vec2 q = p*sc + float(k)*11.7, id = floor(q), f = fract(q)-.5;
    vec3 h = hh(id); float life = uT*(.05+.08*h.z)+h.x*7.; vec3 h2 = hh(id+floor(life)*13.1);
    if(h2.x > lvl*(k==0?.55:.85)) continue;
    float r = mix(.13,.36,h2.y)*smoothstep(0.,.08,fract(life))*smoothstep(1.,.85,fract(life));
    vec2 e = (f-(h2.yz-.5)*.3)*vec2(1.,.85+.2*h2.z);
    e.x += sin(e.y*9.+h2.x*30.)*.03;
    float d = length(e)/max(r,1e-3);
    if(d<1.){ float m = smoothstep(1.,.78,d);
      o = vec4(e/r*d, m, smoothstep(.35,.0,length(e/r-vec2(-.35,.45)))+smoothstep(.55,.98,d)*max(-e.y/r,0.)*.35); }
  }
  // gotas que escorrem, empurradas para cima com a velocidade
  vec2 g = p*vec2(9.,2.2); float col = floor(g.x); vec3 hc = hh(vec2(col,3.));
  float dirY = mix(1.,-.8,smoothstep(12.,28.,uSpd));
  g.y += uT*(.25+.45*hc.x)*dirY+hc.y*9.; vec2 id = vec2(col,floor(g.y)); vec3 h = hh(id);
  if(h.x < lvl*.6){
    vec2 f = vec2(fract(g.x)-.5-(h.y-.5)*.5-sin(g.y*7.+h.z*6.)*.05, fract(g.y)-.5);
    vec2 e = f/vec2(9.,2.2)*36.; float hy = dirY>0.? e.y+4. : -e.y+4.;
    float d = length(vec2(e.x,hy)*vec2(1.7,1.3));
    if(d<1.) o = vec4(vec2(e.x*1.7,hy)*d, smoothstep(1.,.75,d), smoothstep(.4,.0,length(vec2(e.x*1.7+.3,hy-.35))));
    else if(hy>0.){ float tr = smoothstep(.34,.1,abs(e.x))*smoothstep(11.,0.,hy); if(o.z<.1) o = vec4(e.x*1.6,0.,tr*.7,0.); }
  }
  return o;
}`;
const GLASS_UV = /* glsl */`
uniform mat4 uInvP; uniform mat3 uCabR;             // direção da vista -> eixos da cabine
vec2 vidro(vec2 uv){
  vec4 v = uInvP*vec4(uv*2.-1.,1.,1.); vec3 d = uCabR*normalize(v.xyz/v.w);
  return abs(d.x)>abs(d.z)*.8 ? vec2(d.z,d.y)/abs(d.x) : vec2(d.x*1.1+3.,d.y)/abs(d.z);
}`;
const QUAD_V = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const dropUniforms = () => ({ uT: { value: 0 }, uAmt: { value: 0 }, uAcc: { value: 0 }, uWipe: { value: 0 }, uWipeOn: { value: 0 }, uSpd: { value: 0 }, uInvP: { value: new THREE.Matrix4() }, uCabR: { value: new THREE.Matrix3() } });

export class Environment {
  constructor(scene, renderer, camera, { quality = 'alta' } = {}) {
    Object.assign(this, { scene, renderer, camera, night: 0, wet: 0, grip: 1, wind: 0, flash: 0, onThunder: null, ground: null, sunDir: new THREE.Vector3(0, 1, 0) });
    this.cur = null; this.t = 0; this.acc = 0; this.wiper = false; this.wipeT = 0; this.nextBolt = 5; this.flashT = 99; this.envT = 99; this.thunders = [];
    this.cloudOff = new THREE.Vector2(); this.disp = new THREE.Vector3(); this.camVel = new THREE.Vector3(); this.lastCam = null;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.fog = scene.fog = new THREE.FogExp2(0xbfd3e6, .0008);

    this.root = new THREE.Group(); this.root.name = 'ambiente'; scene.add(this.root);
    const C = () => ({ value: new THREE.Color() }), V = () => ({ value: new THREE.Vector3(0, 1, 0) }), F = () => ({ value: 0 });
    this.skyMat = new THREE.ShaderMaterial({ name: 'ceu', vertexShader: SKY_V, fragmentShader: SKY_F, side: THREE.DoubleSide, depthWrite: false, fog: false, defines: { OCT: 5 },
      uniforms: { uNoise: { value: noiseTexture() }, uZen: C(), uHor: C(), uGlow: C(), uSun: V(), uMoon: V(), uSunCol: C(), uCloudLit: C(), uCloudDark: C(), uBoltDir: V(), uCloud: F(), uFogAmt: F(), uNight: F(), uTime: F(), uFlash: F(), uRainbow: F(), uEnv: F(), uGray: F(), uWind: { value: this.cloudOff } } });
    const dome = new THREE.IcosahedronGeometry(1, 3);
    this.sky = new THREE.Mesh(dome, this.skyMat); this.sky.frustumCulled = false; this.sky.renderOrder = 1000; this.root.add(this.sky);
    this.envScene = new THREE.Scene(); const es = new THREE.Mesh(dome, this.skyMat); es.frustumCulled = false; this.envScene.add(es);
    this.pmrem = new THREE.PMREMGenerator(renderer);

    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true;
    const sc = this.sun.shadow.camera; this.half = 90; sc.left = sc.bottom = -90; sc.right = sc.top = 90; sc.near = 1; sc.far = 420;
    this.sun.shadow.bias = -.00025; this.sun.shadow.normalBias = .07;
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x554d3c, .5);
    this.root.add(this.sun, this.sun.target, this.hemi);
    this.lightDir = new THREE.Vector3(0, 1, 0);

    // chuva, granizo e respingos
    const quads = (n) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
      const a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); g.setAttribute('aOff', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = 0; return g; };
    const mk = (n, vs, fs, u) => { const m = new THREE.Mesh(quads(n), new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u })); m.frustumCulled = false; m.renderOrder = 50; m.visible = false; this.root.add(m); return m; };
    const ru = (h) => ({ uCam: V(), uDisp: V(), uRel: V(), uLen: { value: .5 }, uWidth: { value: .01 }, uNear: { value: .6 }, uHail: { value: h }, uCol: C(), uAlpha: F() });
    const su = (h) => ({ uFocus: V(), uSlope: { value: new THREE.Vector2() }, uTime: F(), uHail: { value: h }, uCol: C(), uAlpha: F() });
    this.rain = mk(11000, RAIN_V, RAIN_F, ru(0)); this.hail = mk(1500, RAIN_V, RAIN_F, ru(1));
    this.splash = mk(520, SPL_V, SPL_F, su(0)); this.hops = mk(420, SPL_V, SPL_F, su(1));

    this.bolt = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 5.6, 8), side: THREE.DoubleSide, fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.bolt.frustumCulled = false; this.bolt.visible = false; this.root.add(this.bolt);

    // gotas sem pós-processamento (qualidade baixa): quad a ~1,7 m, atrás do painel
    this.du = dropUniforms();
    this.glass = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...this.du, uP: { value: new THREE.Matrix4() }, uMain: { value: 0 }, uTint: C() },
      vertexShader: 'uniform mat4 uP; uniform float uMain; varying vec2 vUv; void main(){ vUv=uv; vec4 c=uP*vec4(0.,0.,-1.7,1.); gl_Position=vec4(position.xy,c.z/c.w,uMain>.5?1.:0.); }',
      fragmentShader: `varying vec2 vUv; uniform vec3 uTint; ${DROPS}${GLASS_UV} void main(){ vec4 g=gota(vidro(vUv)); gl_FragColor=vec4(uTint*(.55+g.y*-.35+g.w*1.6), g.z*(.22+g.w*.6)); }` }));
    this.glass.frustumCulled = false; this.glass.renderOrder = 2000; this.glass.visible = false; this.root.add(this.glass);
    this.glass.onBeforeRender = (_, __, cam) => { this.glass.material.uniforms.uMain.value = cam === this.camera ? 1 : 0; this.glass.material.uniformsNeedUpdate = true; };

    this.setQuality(quality);
  }

  setQuality(q) {
    this.quality = QUAL[q] ? q : 'alta'; const Q = this.q = QUAL[this.quality];
    this.skyMat.defines.OCT = Q.oct; this.skyMat.needsUpdate = true;
    this.sun.shadow.mapSize.set(Q.shadow, Q.shadow); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null;
    this.composer?.renderTarget1.dispose(); this.composer?.renderTarget2.dispose(); this.bloom?.dispose(); this.composer = this.bloom = this.dropPass = null;
    if (Q.post) this._buildPost();
  }

  _buildPost() {
    const s = this.renderer.getDrawingBufferSize(new THREE.Vector2()); const w = Math.max(1, s.x), h = Math.max(1, s.y);
    const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) });
    const c = this.composer = new EffectComposer(this.renderer, rt); c.setPixelRatio(1); c.setSize(w, h);
    c.addPass(new RenderPass(this.scene, this.camera));
    const dp = this.dropPass = new ShaderPass(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, uNF: { value: new THREE.Vector2(.1, 6000) }, ...this.du }, vertexShader: QUAD_V,
      fragmentShader: /* glsl */`varying vec2 vUv; uniform sampler2D tDiffuse, tDepth; uniform vec2 uNF; ${DROPS}${GLASS_UV}
      float dist(vec2 u){ float z=texture2D(tDepth,u).r*2.-1.; return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x)); }
      void main(){
        vec3 c = texture2D(tDiffuse,vUv).rgb;
        if(dist(vUv) > 1.75){                      // só o que se vê através do vidro
          vec4 g = gota(vidro(vUv));
          if(g.z > .001){
            vec2 u = clamp(vUv - g.xy*.075*g.z, .002, .998);
            vec3 r = dist(u) > 1.75 ? texture2D(tDiffuse,u).rgb : c;
            float edge = smoothstep(.55,1.,length(g.xy));
            r = min(r, 6.)*(1.-edge*.4) + (r*.6+.05*c+.02)*g.w*.7;
            c = mix(c, r, g.z);
          }
        }
        gl_FragColor = vec4(c,1.);
      }` }));
    dp.enabled = false; const rend = dp.render.bind(dp);
    dp.render = (r, wb, rb, ...a) => { dp.uniforms.tDepth.value = rb.depthTexture; rend(r, wb, rb, ...a); };
    c.addPass(dp);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), .22, .55, 1); c.addPass(this.bloom);
    c.addPass(new OutputPass());
    this.grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uN: { value: 0 } }, vertexShader: QUAD_V, fragmentShader: /* glsl */`
      varying vec2 vUv; uniform sampler2D tDiffuse; uniform float uN;
      void main(){
        vec3 c = texture2D(tDiffuse,vUv).rgb; float l = dot(c,vec3(.299,.587,.114));
        c = mix(vec3(l), c, 1.1); c = mix(c, c*c*(3.-2.*c), .12);
        c += mix(vec3(-.006,.0,.012), vec3(.012,.004,-.01), smoothstep(.1,.8,l))*(1.-uN);
        vec2 q = vUv-.5; c *= 1.-dot(q,q)*.42;
        c += (fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
        gl_FragColor = vec4(c,1.);
      }` });
    c.addPass(this.grade);
  }

  resize(w, h) {
    this.renderer.setSize(w, h, false);
    const s = this.renderer.getDrawingBufferSize(new THREE.Vector2()); this.composer?.setSize(s.x, s.y);
  }
  setWiper(on) { if (on && !this.wiper) this.wipeT = 0; this.wiper = !!on; }

  _weather(key, dt) {
    const w = WEATHER[key] || WEATHER.limpo, T = { rain: w.rain, cloud: w.cloud, fog: w.fog, wind: w.wind, grip: w.grip, hail: w.hail ? 1 : 0, storm: w.storm ? 1 : 0, sunrain: key === 'solchuva' ? 1 : 0, bright: key === 'neblina' ? 1 : 0 };
    if (!this.cur) { this.cur = T; this.wet = clamp(T.rain * 1.8); this.acc = T.rain ? .8 : 0; this.key = key; return; }
    if (key !== this.key) { this.key = key; this.from = { ...this.cur }; this.trans = 0; }
    if (this.from) { this.trans = Math.min(1, this.trans + dt / 8); const k = smooth(0, 1, this.trans); for (const n in T) this.cur[n] = lerp(this.from[n], T[n], k); if (this.trans >= 1) this.from = null; }
  }

  _strike(focus) {
    const a = Math.random() * 6.283, camA = Math.atan2(-this.camera.matrixWorld.elements[10], -this.camera.matrixWorld.elements[8]);
    const ang = Math.random() < .65 ? camA + (Math.random() - .5) * 1.3 : a, R = 420 + Math.random() * 1100, H = 420;
    const base = new THREE.Vector3(focus.x + Math.cos(ang) * R, focus.y - 10, focus.z + Math.sin(ang) * R), side = new THREE.Vector3(-Math.sin(ang), 0, Math.cos(ang));
    const pos = [], idx = [];
    const path = (x, y, len, w, lean, depth) => {
      const n = Math.ceil(len / 13); let px = x, py = y, i0 = pos.length / 3;
      for (let i = 0; i <= n; i++) {
        const ww = w * (depth ? 1 - i / n : 1 - .4 * i / n) * R / 700, p = base.clone().addScaledVector(side, px); p.y += py;
        pos.push(p.x - side.x * ww, p.y, p.z - side.z * ww, p.x + side.x * ww, p.y, p.z + side.z * ww);
        if (i < n) { const k = i0 + i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
        if (depth < 2 && i > 3 && Math.random() < (depth ? .06 : .17)) path(px, py, len * (.12 + Math.random() * .22), w * .45, (Math.random() < .5 ? -1 : 1) * (.5 + Math.random() * .7), depth + 1);
        px += (Math.random() - .5) * 21 + lean * 13; py -= len / n;
      }
    };
    path((Math.random() - .5) * 60, H, H, 1.5, (Math.random() - .5) * .35, 0);
    this.bolt.geometry.dispose(); const g = this.bolt.geometry = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    this.skyMat.uniforms.uBoltDir.value.set(Math.cos(ang), .25, Math.sin(ang)).normalize();
    this.flashT = 0; this.flashK = clamp(1.25 - R / 1900, .45, 1);
    this.thunders.push(this.t + R / 343); this.onThunder?.(R / 343);
  }
  /** Força um raio agora (testes, roteiro). */
  strike() { this._strike(this.lastFocus || this.camera.position); }

  update(dt, { hour = 12, weather = 'limpo', focus, speed = 0, inCabin = false, heading } = {}) {
    dt = clamp(num(dt, .016), 0, .1); hour = ((num(hour, 12) % 24) + 24) % 24; this.t += dt;
    focus = focus || this.camera.position; this.lastFocus = focus; this.camera.updateMatrixWorld();
    this._weather(weather, dt); const W = this.cur, U = this.skyMat.uniforms, cam = this.camera.getWorldPosition(this._cp ||= new THREE.Vector3());
    this.rainLevel = W.rain;

    // astros: nasce 6h, põe 18h; hemisfério sul, sol inclinado ao norte (-z)
    const a = (hour - 6) / 12 * Math.PI, sun = this.sunDir.set(Math.cos(a), Math.sin(a), -.42 * Math.abs(Math.sin(a)) - .12).normalize(), el = sun.y;
    U.uSun.value.copy(sun); const moon = U.uMoon.value.set(-Math.cos(a) * .8, Math.max(.12, -Math.sin(a) * .75), .45).normalize();
    const day = smooth(-.13, .22, el), low = smooth(-.16, .02, el) * (1 - smooth(.06, .42, el)); this.night = 1 - smooth(-.14, .1, el);
    // com sol entre nuvens, a chuva não acinzenta o céu
    const gray = smooth(.3, .95, W.cloud), storm = smooth(.93, 1, W.cloud) * smooth(.4, .9, W.rain + W.hail * .4);
    const C = this._c ||= Array.from({ length: 8 }, () => new THREE.Color());
    const zen = U.uZen.value.setRGB(.004, .007, .018).lerp(C[0].setRGB(.075, .2, .52), day).lerp(C[1].setRGB(.1, .13, .3), low * .75);
    const hor = U.uHor.value.setRGB(.014, .021, .042).lerp(C[0].setRGB(.5, .66, .84), day).lerp(C[1].setRGB(.74, .4, .25), low * .72);
    const lum = lerp(.022, lerp(.62, .2, storm), day) * lerp(1, .5, low) * (1 - .3 * W.rain);
    const cinza = C[2].setRGB(lum * .93, lum * .98, lum * 1.05).lerp(C[3].setRGB(lum * 1.15, lum * .92, lum * .82), low * .5);
    zen.lerp(C[4].copy(cinza).multiplyScalar(.62), gray); hor.lerp(cinza, gray * .92);
    if (W.bright > 0) hor.lerp(C[4].setRGB(.6, .63, .66).multiplyScalar(lerp(.035, 1, day) * lerp(1, .62, low)), W.bright);
    U.uGlow.value.setRGB(1.25, .42, .11).multiplyScalar(low * (1 - gray * .85) * 1.15);
    const sunC = U.uSunCol.value.setRGB(1, .95, .86).lerp(C[5].setRGB(1, .47, .16), 1 - smooth(.0, .38, el)); const sunVis = smooth(-.03, .06, el);
    sunC.multiplyScalar(sunVis);
    U.uCloudLit.value.setRGB(.03, .038, .06).lerp(C[0].setRGB(1.02, 1.02, 1.03), day).lerp(C[1].setRGB(1.15, .56, .34), low * .8).lerp(C[2].copy(cinza).multiplyScalar(1.22), gray);
    U.uCloudDark.value.setRGB(.01, .013, .025).lerp(C[0].setRGB(.46, .52, .62), day).lerp(C[1].setRGB(.32, .2, .27), low * .8).lerp(C[2].copy(cinza).multiplyScalar(lerp(.58, .36, storm)), gray);
    U.uCloud.value = W.cloud; U.uGray.value = gray; U.uNight.value = this.night * (1 - gray * .97); U.uTime.value = this.t % 1000;
    U.uFogAmt.value = clamp(W.fog * W.fog * 1.1 + W.rain * .12, 0, 1); U.uRainbow.value = smooth(.05, .3, W.rain) * (1 - gray) * smooth(.02, .2, el) * (1 - smooth(.62, .8, el)) + W.sunrain * smooth(.02, .2, el) * .1;
    const gust = 1 + .35 * Math.sin(this.t * .37) + .2 * Math.sin(this.t * 1.13); this.wind = clamp(W.wind * gust, 0, 1.4);
    this.cloudOff.x = (this.cloudOff.x + dt * (.004 + W.wind * .035)) % 128; this.cloudOff.y = (this.cloudOff.y + dt * (.002 + W.wind * .012)) % 128;

    // raios
    if (W.storm > .6) { this.nextBolt -= dt; if (this.nextBolt <= 0) { this._strike(focus); this.nextBolt = 4 + Math.random() * 13; } }
    this.flashT += dt; const ft = this.flashT, p = (t0, k) => ft < t0 ? 0 : Math.exp(-(ft - t0) * k);
    this.flash = ft > 1.6 ? 0 : clamp(Math.max(p(0, 16), p(.11, 11) * .7, p(.24, 6)) * (this.flashK || 1)); U.uFlash.value = this.flash;
    this.bolt.visible = this.flash > .04; this.bolt.material.opacity = clamp(this.flash * 1.3);

    // luzes
    const useSun = el > -.035, dir = useSun ? sun : moon;
    if (!this._lit || this.lightDir.dot(dir) < .99998) { this.lightDir.copy(dir); if (this.lightDir.y < .07) { this.lightDir.y = .07; this.lightDir.normalize(); } this._lit = true; }
    const direct = 1 - .93 * smooth(.32, .92, W.cloud);
    if (useSun) { this.sun.color.copy(C[5].setRGB(1, .955, .88)).lerp(C[6].setRGB(1, .55, .26), 1 - smooth(.02, .42, el)); this.sun.intensity = 3.9 * smooth(-.03, .2, el) * direct; }
    else { this.sun.color.setRGB(.52, .66, 1); this.sun.intensity = .95 * smooth(.035, .16, -el) * (1 - .75 * gray); }
    if (this.flash > .02) this.sun.intensity += this.flash * .9;
    this.hemi.color.setRGB(.42, .53, .85).lerp(C[0].setRGB(.94, .96, 1), day).lerp(C[1].setRGB(1, .78, .66), low * .5);
    this.hemi.groundColor.setRGB(.1, .12, .17).lerp(C[0].setRGB(.42, .38, .3), day);
    this.hemi.intensity = lerp(.85, lerp(1.05, .85, gray), day) + this.flash * 2.4;
    this.scene.environmentIntensity = lerp(1.7, .8, day);
    this.renderer.toneMappingExposure = lerp(1.6, 1, day) * (1 + gray * .14 * day);
    // sombra: centro preso à grade de texels do mapa
    const L = this.lightDir, X = (this._x ||= new THREE.Vector3()), Y = (this._y ||= new THREE.Vector3()), T = this.sun.target.position, tex = this.half * 2 / this.q.shadow;
    X.set(0, 1, 0).cross(L).normalize(); Y.copy(L).cross(X); const sx = Math.round(focus.dot(X) / tex) * tex, sy = Math.round(focus.dot(Y) / tex) * tex, sz = Math.round(focus.dot(L));
    T.set(0, 0, 0).addScaledVector(X, sx).addScaledVector(Y, sy).addScaledVector(L, sz); this.sun.position.copy(T).addScaledVector(L, 210); this.sun.target.updateMatrixWorld();

    this.fog.color.copy(hor); if (this.flash > 0) this.fog.color.add(C[7].setRGB(.2, .23, .33).multiplyScalar(this.flash * .5));
    this.fog.density = 2 / (2700 * Math.pow(120 / 2700, clamp(W.fog + W.rain * .06, 0, 1)));

    // pista molhada e aderência
    this.wet = clamp(this.wet + (W.rain > .03 ? dt * (W.rain * .055 + .012) * (this.wet < clamp(W.rain * 1.8) ? 1 : -.2) : -dt / 100));
    this.grip = Math.min(lerp(1, W.grip, W.rain > .02 ? clamp(this.wet * 1.4) : 1), 1 - .2 * this.wet);

    // partículas
    const v = this._v ||= new THREE.Vector3();
    if (this.lastCam && dt > 0) { v.copy(cam).sub(this.lastCam).divideScalar(dt); if (v.lengthSq() > 3600) v.copy(this.camVel); this.camVel.lerp(v, 1 - Math.exp(-dt * 10)); }
    (this.lastCam ||= new THREE.Vector3()).copy(cam);
    const drizzle = 1 - smooth(.14, .3, W.rain), fall = this._f ||= new THREE.Vector3(); fall.set(this.wind * 9, -lerp(11.5, 4.2, drizzle), this.wind * 3.2);
    this.disp.addScaledVector(fall, dt); this.disp.x %= 46; this.disp.y %= 26; this.disp.z %= 46;
    const partCol = C[7].copy(hor).multiplyScalar(1.15).addScalar(.02 + .1 * day); partCol.addScalar(this.flash * .5);
    const put = (m, n, alpha, len, wid, near) => { m.visible = n > 0 && alpha > .005; if (!m.visible) return; m.geometry.instanceCount = Math.floor(n); const u = m.material.uniforms; u.uCam.value.copy(cam); u.uDisp.value.copy(this.disp); u.uRel.value.copy(fall).sub(this.camVel); u.uLen.value = len; u.uWidth.value = wid; u.uNear.value = near; u.uAlpha.value = alpha; u.uCol.value.copy(partCol); };
    const rel = Math.min(26, v.copy(fall).sub(this.camVel).length()), near = inCabin ? 2.1 : .5;
    put(this.rain, this.q.rain * clamp(.25 + W.rain * .75) * smooth(0, .1, W.rain), lerp(.46, .26, drizzle) * smooth(0, .12, W.rain) * lerp(1, .8, W.sunrain), clamp(rel * .042, .1, .85), lerp(.011, .007, drizzle), near);
    put(this.hail, 1500 * W.hail, .9 * W.hail, .03, .03, near);
    if (this.ground) { const G = (x, z) => { const g = this.ground(x, z); return typeof g === 'number' ? g : num(g?.y ?? g?.h, focus.y); }; const s = this._s ||= new THREE.Vector2(); s.set((G(focus.x + 6, focus.z) - G(focus.x - 6, focus.z)) / 12, (G(focus.x, focus.z + 6) - G(focus.x, focus.z - 6)) / 12); this.splash.material.uniforms.uSlope.value.copy(s); this.hops.material.uniforms.uSlope.value.copy(s); this._gy = G(focus.x, focus.z); }
    for (const [m, n, al] of [[this.splash, this.q.splash * clamp(W.rain * 1.6) * smooth(.12, .3, W.rain), .5], [this.hops, 420 * W.hail, .95]]) {
      m.visible = n >= 1; if (!m.visible) continue; m.geometry.instanceCount = Math.floor(n); const u = m.material.uniforms; u.uFocus.value.set(focus.x, this._gy ?? focus.y, focus.z); u.uTime.value = this.t % 3600; u.uAlpha.value = al; u.uCol.value.copy(partCol);
    }

    // vidro
    this.acc = clamp(this.acc + (W.rain > .03 ? dt * (.05 + W.rain * .22) : -dt * .06), 0, 1); this.wipeT = (this.wipeT + dt / lerp(2.6, 1.25, smooth(.15, .6, W.rain))) % 1;
    const D = this.du, glass = inCabin && this.acc > .01; D.uT.value = this.t % 2000; D.uAmt.value = clamp(.3 + W.rain * .7); D.uAcc.value = this.acc; D.uWipe.value = this.wipeT; D.uWipeOn.value = this.wiper ? 1 : 0; D.uSpd.value = Math.abs(num(speed));
    D.uInvP.value.copy(this.camera.projectionMatrixInverse);
    if (Number.isFinite(heading)) { const c = Math.cos(heading), s = Math.sin(heading); D.uCabR.value.set(c, 0, s, 0, 1, 0, -s, 0, c).multiply((this._m3 ||= new THREE.Matrix3()).setFromMatrix4(this.camera.matrixWorld)); }
    else D.uCabR.value.set(0, 0, -1, 0, 1, 0, 1, 0, 0);
    if (this.dropPass) { this.dropPass.enabled = glass; this.dropPass.uniforms.uNF.value.set(this.camera.near, this.camera.far); }
    this.glass.visible = glass && !this.composer; this.glass.material.uniforms.uP.value.copy(this.camera.projectionMatrix); this.glass.material.uniforms.uTint.value.copy(hor).addScalar(.05);
    if (this.grade) this.grade.uniforms.uN.value = this.night;

    // reflexos do ambiente, refeitos só quando o céu mudou
    this.envT += dt; const sig = hour * 4 + W.cloud * 5 + W.fog * 5 + W.rain * 3;
    if (!this.envRT || (this.envT > 1.5 && Math.abs(sig - this.envSig) > .35)) this._bake(sig);
  }

  _bake(sig) {
    const U = this.skyMat.uniforms, f = U.uFlash.value; U.uEnv.value = 1; U.uFlash.value = 0;
    const rt = this.pmrem.fromScene(this.envScene, 0, .1, 10, { size: 128 }); U.uEnv.value = 0; U.uFlash.value = f;
    this.scene.environment = rt.texture; this.envRT?.dispose(); this.envRT = rt; this.envSig = sig; this.envT = 0;
  }

  render() { if (this.composer) this.composer.render(); else this.renderer.render(this.scene, this.camera); }
}
