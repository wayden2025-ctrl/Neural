import { AddEquation, BufferAttribute, BufferGeometry, CustomBlending, MaxEquation, OneFactor, OneMinusSrcAlphaFactor, OneMinusSrcColorFactor, ShaderMaterial, Vector2, Vector3, Vector4 } from 'three'
import type { MlpTrace } from '../engine/digits'
import { rng } from '../engine/rng'
import { n1, n2, out, pixel, wiresFor } from './digitnet'
import { G, GSCALE, TINT, type Atlas } from './galaxy'

/* ---- the brain: two folded halves, temporal lobes, cerebellum, and stem, with the front toward +x ---- */
const hash = (x: number, y: number, z: number) => { let h = (x * 374761393 + y * 668265263 + z * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1 }
const sm = (t: number) => t * t * t * (t * (t * 6 - 15) + 10), mix = (a: number, b: number, t: number) => a + (b - a) * t
export function noise(x: number, y: number, z: number) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = sm(x - i), v = sm(y - j), w = sm(z - k)
  return mix(mix(mix(hash(i, j, k), hash(i + 1, j, k), u), mix(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v), mix(mix(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), mix(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w)
}
/** Height of the surface folds, 0 in a groove and 1 on a ridge. Grooves run where warped noise crosses zero. */
function fold(x: number, y: number, z: number) {
  const a = noise(x * 2.1 + 9, y * 2.1, z * 2.1) * 0.55, b = noise(x * 2.1, y * 2.1 + 31, z * 2.1) * 0.55
  const n = noise(x * 5.4 + a * 2.8, y * 5.4 + b * 2.8, z * 5.4 + 7) + 0.35 * noise(x * 8.6 + b, y * 8.6, z * 8.6 + a)
  return 1 - Math.exp(-((n / 0.15) ** 2))
}
export type Blob = { c: [number, number, number]; r: [number, number, number]; w: number; kind: 0 | 1 | 2 }
export const BLOBS: Blob[] = [-1, 1].flatMap((s): Blob[] => [
  { c: [0, 0.08, s * 0.27], r: [1.04, 0.72, 0.42], w: 0.355, kind: 0 }, { c: [0.2, -0.36, s * 0.42], r: [0.56, 0.24, 0.23], w: 0.08, kind: 0 }, { c: [-0.66, -0.5, s * 0.21], r: [0.36, 0.24, 0.29], w: 0.05, kind: 1 },
]).concat({ c: [-0.36, -0.78, 0], r: [0.13, 0.42, 0.13], w: 0.03, kind: 2 })
const inside = (b: Blob, x: number, y: number, z: number) => ((x - b.c[0]) / b.r[0]) ** 2 + ((y - b.c[1]) / b.r[1]) ** 2 + ((z - b.c[2]) / b.r[2]) ** 2
function brainPoint(R: () => number, P: Float32Array, N: Float32Array, i: number): number {
  for (;;) {
    let q = R(), b = BLOBS[0]; for (const k of BLOBS) { b = k; if ((q -= k.w) < 0) break }
    const u = R() * 2 - 1, t = R() * 6.2832, s = Math.sqrt(1 - u * u), dx = s * Math.cos(t), dy = u, dz = s * Math.sin(t)
    let x = b.c[0] + dx * b.r[0], y = b.c[1] + dy * b.r[1], z = b.c[2] + dz * b.r[2]
    if (b.kind === 0) { if (y < -0.2 && b.r[0] > 1) y = -0.2 + (y + 0.2) * 0.55; if (b.r[0] > 1 && z * b.c[2] < 0.012) z = Math.sign(b.c[2]) * (0.012 + Math.abs(z) * 0.12); y += 0.05 * x * (1 - x) } // flat underside, narrow gap between the halves
    if (BLOBS.some((o) => o !== b && inside(o, x, y, z) < 0.9)) continue
    let h: number, gx = 0, gy = 0, gz = 0
    if (b.kind === 0) { const e = 0.02; h = fold(x, y, z); gx = (fold(x + e, y, z) - h) / e; gy = (fold(x, y + e, z) - h) / e; gz = (fold(x, y, z + e) - h) / e }
    else if (b.kind === 1) { const f = (v: number) => 0.5 + 0.5 * Math.sin(v * 62 + x * 9); h = f(y); gy = (f(y + 0.004) - h) / 0.004 / 5 }
    else h = 0.5 + 0.5 * Math.sin(t * 5)
    if (R() > 0.25 + 0.95 * h) continue
    let nx = dx / b.r[0], ny = dy / b.r[1], nz = dz / b.r[2]; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l
    const depth = b.kind === 0 ? 0.075 : 0.02, d = (h - 1) * depth, g = gx * nx + gy * ny + gz * nz
    P[i * 3] = x + nx * d; P[i * 3 + 1] = y + ny * d; P[i * 3 + 2] = z + nz * d
    nx -= (gx - g * nx) * depth; ny -= (gy - g * ny) * depth; nz -= (gz - g * nz) * depth; const m = Math.hypot(nx, ny, nz)
    N[i * 3] = nx / m; N[i * 3 + 1] = ny / m; N[i * 3 + 2] = nz / m
    return h
  }
}

/** Every point has three homes: on the brain, in the network, and in the ink of one of 1,000 digits. */
export function cloudGeometry(n: number, tr: MlpTrace, atlas: Atlas) {
  const R = rng(11), A = new Float32Array(n * 3), N = new Float32Array(n * 3), B = new Float32Array(n * 3), C = new Float32Array(n * 3), O = new Float32Array(n * 2), S = new Float32Array(n * 4), K = new Float32Array(n * 3)
  const ws = wiresFor(tr), lit = Array.from(tr.input, (v, i) => [v, i]).filter(([v]) => v > 0.1).map(([, i]) => i)
  const ink = Array.from({ length: G.n }, (_, k) => { const o: number[] = []; for (let i = 0; i < 784; i++) if (atlas.px[k * 784 + i] > 110) o.push(i); return o })
  for (let i = 0; i < n; i++) {
    const dust = i % 36 === 0; for (let k = 0; k < 4; k++) S[i * 4 + k] = R()
    if (dust) { const r = 5 + 11 * R(), u = R() * 2 - 1, t = R() * 6.2832, s = Math.sqrt(1 - u * u); for (const X of [A, B, C]) { X[i * 3] = r * s * Math.cos(t); X[i * 3 + 1] = r * u * 0.6; X[i * 3 + 2] = r * s * Math.sin(t) - 3 } K.set([0.5, i % 10, 1], i * 3); continue }
    const h = brainPoint(R, A, N, i), q = R(); let b: number[]
    if (q < 0.5) { const w = ws[Math.floor(R() * ws.length)], t = R(), v = 1 - t, m = (w.a[0] + w.b[0]) / 2, b0 = v * v * v, b1 = 3 * v * v * t, b2 = 3 * v * t * t, b3 = t * t * t; b = [b0 * w.a[0] + (b1 + b2) * m + b3 * w.b[0], (b0 + b1) * w.a[1] + (b2 + b3) * w.b[1], (b0 + b1) * w.a[2] + (b2 + b3) * w.b[2]] }
    else if (q < 0.78) { const c = pixel(lit[Math.floor(R() * lit.length)]), j = () => (R() - 0.5) * 0.28; b = [c[0] + j(), c[1] + j(), c[2] + j() + 0.1] }
    else { const j = Math.floor(R() * 42), c = j < 16 ? n1(j) : j < 32 ? n2(j - 16) : out(j - 32), u = R() * 2 - 1, t = R() * 6.2832, s = Math.sqrt(1 - u * u) * 0.24; b = [c[0] + s * Math.cos(t), c[1] + u * 0.24, c[2] + s * Math.sin(t)] }
    B.set(b, i * 3)
    const k = i % G.n, L = ink[k], e = L[Math.floor(R() * L.length)]
    C.set([G.pos[k * 3], G.pos[k * 3 + 1], G.pos[k * 3 + 2]], i * 3); O.set([((e % 28) + R()) / 28 - 0.5, 0.5 - (Math.floor(e / 28) + R()) / 28], i * 2); K.set([h, G.label[k], 0], i * 3)
  }
  const g = new BufferGeometry(), put = (name: string, a: Float32Array, s: number) => g.setAttribute(name, new BufferAttribute(a, s))
  put('position', A, 3); put('aN', N, 3); put('aB', B, 3); put('aC', C, 3); put('aO', O, 2); put('aR', S, 4); put('aK', K, 3); return g
}

/** True when another part of the brain stands between this point and the eye. */
const HIDE = `float hidden(vec3 p){ vec3 d=normalize(uEye-p); float o=0.;
      ${BLOBS.map((b) => `{ vec3 R=vec3(${b.r.map((v) => (v * 0.82).toFixed(3)).join(',')}),q=(p-vec3(${b.c.map((v) => v.toFixed(3)).join(',')}))/R,e=d/R; float a=dot(e,e),h=dot(q,e),k=h*h-a*(dot(q,q)-1.); if(k>0.&&(-h+sqrt(k))/a>.02) o=1.; }`).join('\n      ')}
      return o; }`
const ROT = 'mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}'
const PAL = `const vec3 PAL[10]=vec3[10](${TINT.map((c) => `vec3(${c.map((v) => v.toFixed(3)).join(',')})`).join(',')});`
/** Light that adds up. Coverage equals brightness, so the canvas still blends with the page behind it. */
export const glow = { transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcColorFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneMinusSrcAlphaFactor } as const
export const cloudMaterial = () => new ShaderMaterial({
  ...glow,
  uniforms: { uT: { value: 0 }, uBorn: { value: 0 }, uM1: { value: 0 }, uM2: { value: 0 }, uNet: { value: 0 }, uTiles: { value: 0 }, uPx: { value: 1 }, uRA: { value: 0 }, uRC: { value: 0 }, uAsp: { value: 1 }, uTouch: { value: 0 }, uMouse: { value: new Vector2(9, 9) }, uA: { value: new Vector4(0, 0, 0, 3) }, uHitP: { value: new Vector3() }, uHitT: { value: 99 }, uFocus: { value: 15 }, uEye: { value: new Vector3(0, 0, 4) } },
  vertexShader: `attribute vec3 aN,aB,aC,aK; attribute vec2 aO; attribute vec4 aR;
    uniform float uT,uBorn,uM1,uM2,uNet,uTiles,uPx,uRA,uRC,uAsp,uTouch,uHitT,uFocus; uniform vec2 uMouse; uniform vec4 uA; uniform vec3 uHitP,uEye; varying vec4 vC;
    ${HIDE}
    ${ROT} ${PAL}
    float late(float m,float s){return smoothstep(0.,1.,clamp(m*1.7-s*.7,0.,1.));}
    vec3 swirl(vec3 p,float s){return vec3(sin(p.y*1.3+s*6.3+uT*.4),sin(p.z*1.1+s*4.1+uT*.3),cos(p.x*1.2+s*5.2-uT*.35));}
    void main(){
      bool dust=aK.z>.5; float s=aR.x; mat3 RA=ry(uRA);
      // the wave leaves the brain from the front, so near points go first
      float m1=late(uM1,clamp(.5-position.x*.32+s*.34,0.,1.)), m2=late(uM2,s), bt=late(uBorn,s);
      vec3 A=RA*position, n=normalize(RA*aN+1e-5), P;
      float beat=pow(.5+.5*sin(dot(position,vec3(4.2,3.1,3.7))+2.*sin(position.x*3.+uT*.5)-uT*1.9),18.);
      float hd=distance(position,uHitP), rd=(hd-min(uHitT,9.)*1.25)*6.5, ring=exp(-min(rd*rd,60.))*(1.-smoothstep(.2,1.9,uHitT));
      A*=1.+.014*sin(uT*.9)+ring*.09;
      A=A*uA.w+uA.xyz;
      if(dust){ P=position+swirl(position*.3,s)*.35; }
      else {
        A+=swirl(position*2.+3.,s)*(1.-bt)*(1.-bt)*(3.+4.*aR.y);
        P=mix(A,aB,m1)+swirl(A*.6,s)*sin(m1*3.14159)*(.5+1.3*aR.y);
        P=mix(P,ry(uRC)*(aC*${GSCALE.toFixed(2)}),m2)+swirl(P*.5,s)*sin(m2*3.14159)*(.4+1.5*aR.y);
      }
      vec4 mv=modelViewMatrix*vec4(P,1.); if(!dust) mv.xy+=aO*.46*m2;
      vec4 c=projectionMatrix*mv; vec2 dd=(c.xy/c.w-uMouse)*vec2(uAsp,1.); float near=exp(-dot(dd,dd)*26.)*uTouch*(1.-m1)*(dust?0.:1.);
      mv.xyz+=normalize(vec3(dd,.35))*near*(.18+.4*aR.y);
      gl_Position=projectionMatrix*mv;
      vec3 nv=normalize(normalMatrix*n); float face=dot(nv,normalize(-mv.xyz)), lit=.5+.5*dot(nv,normalize(vec3(-.5,.75,.45))), rim=pow(1.-clamp(face,0.,1.),2.5);
      float u=clamp(position.x*.46+.5+.12*position.y,0.,1.);
      vec3 cA=u>.66?mix(vec3(1.,.4,.28),vec3(1.,.74,.2),(u-.66)/.34):u>.33?mix(vec3(.95,.28,.66),vec3(1.,.4,.28),(u-.33)/.33):mix(vec3(.3,.5,1.),vec3(.95,.28,.66),u/.33);
      cA*=.1+1.25*lit*lit*lit*(.1+.9*aK.x*aK.x); cA+=vec3(.2,.75,.9)*rim*.3;
      cA=mix(cA,vec3(1.,.93,.75),min(1.,beat*.75*aK.x+ring*1.1+near*.75));
      float aA=smoothstep(-.05,.45,face)*(1.-hidden(position))*smoothstep(-1.16,-.8,position.y)*.62;
      vec3 cB=mix(vec3(.75,.93,1.),vec3(1.,.72,.55),step(.62,aR.z)), cC=PAL[int(aK.y+.5)];
      vec3 col=mix(mix(cA,cB,m1),cC,m2); float a=mix(mix(aA,mix(.6,.05,uNet),m1),mix(.7,.1,uTiles),m2)*bt; a*=1.-.72*max(sin(m1*3.14159),sin(m2*3.14159));
      if(dust){ col=mix(vec3(.55,.85,.95),cC,.35); a=(.2+.3*sin(uT*.8+s*40.)*aR.y)*uBorn; }
      float blur=dust?1.1:clamp(abs(-mv.z-uFocus)*.16*(1.-m1*(1.-m2)),0.,2.2), z=(m1<.5&&!dust?.0175:.022)+.014*aR.z; z*=1.+blur;
      gl_PointSize=clamp(uPx*z/-mv.z,1.,44.); a/=1.+blur*blur*1.4; a*=smoothstep(.6,2.2,-mv.z);
      vC=vec4(col,a);
    }`,
  fragmentShader: 'varying vec4 vC; void main(){ vec2 q=gl_PointCoord-.5; float d=dot(q,q)*4.; if(d>1.) discard; float f=(1.-d); vec3 c=vC.rgb*vC.a*f*1.35; gl_FragColor=vec4(c,max(c.r,max(c.g,c.b))); }',
})
/** Overlapping digits keep the brighter color, so crowded groups stay readable. */
export const tilesMaterial = (map: unknown) => new ShaderMaterial({
  ...glow, blendEquation: MaxEquation, blendDst: OneFactor, blendDstAlpha: OneFactor,
  uniforms: { uMap: { value: map }, uOn: { value: 0 }, uRC: { value: 0 }, uAsp: { value: 1 }, uMouse: { value: new Vector2(9, 9) }, uHot: { value: -1 }, uT: { value: 0 } },
  vertexShader: `attribute vec3 aC; attribute vec3 aI; uniform float uOn,uRC,uAsp,uHot,uT; uniform vec2 uMouse; varying vec2 vT,vU; varying vec4 vC; varying float vW,vH;
    ${ROT} ${PAL}
    void main(){ vec4 mv=modelViewMatrix*vec4(ry(uRC)*(aC*${GSCALE.toFixed(2)}),1.); vec4 c=projectionMatrix*mv; vec2 dd=(c.xy/c.w-uMouse)*vec2(uAsp,1.); float near=exp(-dot(dd,dd)*30.);
      vH=step(abs(aI.x-uHot),.5); mv.xy+=position.xy*(.46+.12*near+.5*vH); mv.z+=vH*.5; gl_Position=projectionMatrix*mv; vU=uv;
      vT=(vec2(mod(aI.x,${G.cols}.),${G.rows - 1}.-floor(aI.x/${G.cols}.))+uv)/vec2(${G.cols}.,${G.rows}.); vW=aI.z;
      vC=vec4(mix(PAL[int(aI.y+.5)],vec3(1.),.25*near+.6*vH),uOn*(1.05+.4*near+.4*vH)*smoothstep(.8,3.,-mv.z)*clamp(1.75-(-mv.z)*.04,.35,1.15)); }`,
  fragmentShader: `uniform sampler2D uMap; varying vec2 vT,vU; varying vec4 vC; varying float vW,vH;
    void main(){ float i=texture2D(uMap,vT).r; vec2 q=abs(vU-.5); float d=length(vU-.5)*2.; float ring=max(vW*.55,vH)*(1.-smoothstep(.02,.07,abs(d-.93))); vec3 c=(vC.rgb*i+vec3(1.,.95,.9)*ring)*vC.a; gl_FragColor=vec4(c,max(c.r,max(c.g,c.b))); }`,
})
