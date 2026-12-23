import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { AddEquation, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, OneMinusSrcAlphaFactor, ShaderMaterial, SphereGeometry, type IUniform } from 'three'
import { glow } from '../show/cloud'
import type { V3 } from './stage'

type Uniforms = Record<string, IUniform>
export type Attrs = Record<string, [size: number, data: Float32Array]>
export const rgb = (h: string): V3 => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as V3
export const glsl = (h: string) => `vec3(${rgb(h).map((v) => v.toFixed(3)).join(',')})`
/** Frees a scene's graphics memory when it leaves the page. */
export function useFree(...things: { dispose: () => void }[]) { useEffect(() => () => things.forEach((t) => t.dispose()), things) } // eslint-disable-line

/** Many copies of one small shape in a single draw. `place` sets C (center), Z (size), K (color) and E (own light) for each copy. */
export function copies(shape: 'box' | 'ball', n: number, attrs: Attrs, detail = 24) {
  const b = shape === 'box' ? new BoxGeometry(1, 1, 1) : new SphereGeometry(0.5, detail, Math.round(detail * 0.7)), g = new InstancedBufferGeometry()
  g.setAttribute('position', b.getAttribute('position')); g.setAttribute('normal', b.getAttribute('normal')); g.setIndex(b.getIndex()); g.instanceCount = n
  for (const [k, [s, d]] of Object.entries(attrs)) g.setAttribute(k, new InstancedBufferAttribute(d, s))
  return g
}
export const solid = (decl: string, place: string, uniforms: Uniforms = {}, box = true) => new ShaderMaterial({
  uniforms: { uT: { value: 0 }, ...uniforms },
  vertexShader: `uniform float uT; varying vec3 vN,vK,vB,vV; varying float vE; ${decl}
    void main(){ vec3 C=vec3(0.),Z=vec3(1.),K=vec3(1.); float E=0.; ${place}
      vec4 mv=modelViewMatrix*vec4(C+position*Z,1.); vN=normalize(normalMatrix*normal); vK=K; vE=E; vB=position; vV=-mv.xyz; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `varying vec3 vN,vK,vB,vV; varying float vE;
    void main(){ vec3 n=normalize(vN),v=normalize(vV); float l=max(0.,dot(n,normalize(vec3(-.45,.8,.5)))), r=max(0.,dot(n,normalize(vec3(.8,-.1,.35)))), f=pow(1.-max(0.,dot(n,v)),3.);
      vec3 h=normalize(normalize(vec3(-.45,.8,.5))+v); float s=pow(max(0.,dot(n,h)),42.);
      vec3 c=vK*(.2+.78*l+.2*r)+vK*vE+vec3(.7,.8,1.)*(s*.45+f*.38)+vec3(1.,.6,.85)*pow(max(0.,dot(n,normalize(vec3(.6,.5,-.62)))),3.)*.22;
      ${box ? 'vec3 a=abs(vB)*2.; float e=max(min(a.x,a.y),max(min(a.y,a.z),min(a.x,a.z))); c+=(vK*.5+.12)*smoothstep(.86,.98,e);' : ''}
      gl_FragColor=vec4(c,1.); }`,
})
/** Round lights drawn as flat dots: a shaded ball in the middle with a soft halo. `place` sets P, K, R (radius) and H (halo strength). */
export const orbs = (decl: string, place: string, uniforms: Uniforms = {}) => new ShaderMaterial({
  ...glow, blendDst: OneMinusSrcAlphaFactor, uniforms: { uT: { value: 0 }, uPx: { value: 1 }, ...uniforms },
  vertexShader: `uniform float uT,uPx; varying vec3 vK; varying float vH; ${decl}
    void main(){ vec3 P=position,K=vec3(1.); float R=.1,H=.5; ${place} vec4 mv=modelViewMatrix*vec4(P,1.); mv.z+=R; gl_Position=projectionMatrix*mv; gl_PointSize=clamp(uPx*R*5./-mv.z,1.,160.); vK=K; vH=H; }`,
  fragmentShader: `varying vec3 vK; varying float vH; void main(){ vec2 q=gl_PointCoord*2.-1.; float d=length(q); if(d>1.) discard;
      if(vH>=1.){ vec3 g=vK*(pow(1.-d,2.6)+.9*exp(-d*d*26.)); gl_FragColor=vec4(g,max(g.r,max(g.g,g.b))); return; } // plain soft light, with no ball inside
      float b=d/.4, core=1.-smoothstep(.86,1.,b); vec3 n=vec3(q.x,-q.y,sqrt(max(0.,1.-min(1.,b*b))));
      float l=.55+.62*max(0.,dot(n/max(1.,length(n)*.999),normalize(vec3(-.45,.7,.6)))), s=pow(max(0.,dot(n,normalize(vec3(-.4,.6,.75)))),24.); float h=pow(1.-d,2.4)*vH;
      vec3 c=mix(vK*h,vK*l+s*.7,core); gl_FragColor=vec4(c,max(core,max(c.r,max(c.g,c.b)))); }`,
})
export function points(attrs: Attrs) { const g = new BufferGeometry(); for (const [k, [s, d]] of Object.entries(attrs)) g.setAttribute(k, new BufferAttribute(d, s)); return g }

/** Curved tubes in one mesh. Each keeps its center line and outward direction, so the shader can change its thickness freely. */
export interface Tube { at: (t: number) => V3; v: V3; id: number; layer: number }
export function tubeGeometry(ts: Tube[], seg = 28, side = 5) {
  const n = ts.length * (seg + 1) * side, P = new Float32Array(n * 3), O = new Float32Array(n * 3), I = new Float32Array(n * 3), V = new Float32Array(n * 3), X = new Uint32Array(ts.length * seg * side * 6); let p = 0, x = 0
  ts.forEach((w, k) => {
    const pts = Array.from({ length: seg + 1 }, (_, i) => w.at(i / seg)), base = k * (seg + 1) * side
    pts.forEach((c, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(seg, i + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, ref = Math.abs(d[1]) / L > 0.9 ? [1, 0, 0] : [0, 1, 0]
      let u = [d[1] * ref[2] - d[2] * ref[1], d[2] * ref[0] - d[0] * ref[2], d[0] * ref[1] - d[1] * ref[0]]; const U = Math.hypot(...u) || 1; u = u.map((q) => q / U); const q = [(d[1] * u[2] - d[2] * u[1]) / L, (d[2] * u[0] - d[0] * u[2]) / L, (d[0] * u[1] - d[1] * u[0]) / L]
      for (let s = 0; s < side; s++) { const th = (s / side) * Math.PI * 2, cs = Math.cos(th), sn = Math.sin(th); for (let j = 0; j < 3; j++) { P[p * 3 + j] = c[j]; O[p * 3 + j] = u[j] * cs + q[j] * sn; V[p * 3 + j] = w.v[j] } I[p * 3] = i / seg; I[p * 3 + 1] = w.id; I[p * 3 + 2] = w.layer; p++ }
      if (i < seg) for (let s = 0; s < side; s++) { const e = base + i * side + s, f = base + i * side + ((s + 1) % side); X[x++] = e; X[x++] = e + side; X[x++] = f; X[x++] = f; X[x++] = e + side; X[x++] = f + side }
    })
  })
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(P, 3)); g.setAttribute('aO', new BufferAttribute(O, 3)); g.setAttribute('aI', new BufferAttribute(I, 3)); g.setAttribute('aV', new BufferAttribute(V, 3)); g.setIndex(new BufferAttribute(X, 1)); return g
}
/** `body` reads t, id, layer and v, then sets K (color), A (brightness) and R (radius). It runs per vertex; `spark` runs per pixel. */
export const tubes = (decl: string, body: string, spark = '', uniforms: Uniforms = {}) => new ShaderMaterial({
  ...glow, side: DoubleSide, uniforms: { uT: { value: 0 }, ...uniforms },
  vertexShader: `attribute vec3 aO,aI,aV; uniform float uT; varying vec3 vK,vI,vV; varying float vA,vF; ${decl}
    void main(){ float t=aI.x,id=aI.y,layer=aI.z; vec3 v=aV,K=vec3(1.); float A=1.,R=.02; ${body} vec4 mv=modelViewMatrix*vec4(position+aO*R,1.); vec3 n=normalize(normalMatrix*aO); vF=abs(dot(n,normalize(-mv.xyz))); vK=K; vA=A; vI=aI; vV=aV; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform float uT; varying vec3 vK,vI,vV; varying float vA,vF; ${decl} void main(){ vec3 K=vK; float A=vA,t=vI.x,id=vI.y,layer=vI.z; vec3 v=vV; ${spark} vec3 o_=K*A*(.45+.75*vF); gl_FragColor=vec4(o_,max(o_.r,max(o_.g,o_.b))); }`,
})

/** A height field that eases between two shapes, with contour lines and light worked out per pixel. */
export const LIT = `vec3 lit(vec3 c,vec3 n,vec3 v){ if(!gl_FrontFacing) n=-n; float l=max(0.,dot(n,normalize(vec3(-.5,.75,.42)))), r=max(0.,dot(n,normalize(vec3(.85,.3,-.35)))), s=pow(max(0.,dot(n,normalize(normalize(vec3(-.5,.75,.42))+v))),36.); return c*(.24+.86*l)+vec3(.35,.5,1.)*r*.2+vec3(1.)*s*.22; }`
export function field(n: number) {
  const g = new BufferGeometry(), m = n + 1, P = new Float32Array(m * m * 3), I = new Uint32Array(n * n * 6); let k = 0
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const q = (j * m + i) * 3; P[q] = (i / n) * 2 - 1; P[q + 2] = (j / n) * 2 - 1 }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * m + i; I[k++] = a; I[k++] = a + m; I[k++] = a + 1; I[k++] = a + 1; I[k++] = a + m; I[k++] = a + m + 1 }
  g.setAttribute('position', new BufferAttribute(P, 3)); for (const s of ['aA', 'aB']) g.setAttribute(s, new BufferAttribute(new Float32Array(m * m * 3), 3)); g.setIndex(new BufferAttribute(I, 1)); return g
}
/** Writes height and both slopes of f into one side of the field. Coordinates run from -1 to 1. */
export function shape(g: BufferGeometry, side: 'aA' | 'aB', f: (x: number, y: number) => number) {
  const a = g.getAttribute(side) as BufferAttribute, d = a.array as Float32Array, m = Math.round(Math.sqrt(a.count)), h = new Float32Array(a.count)
  for (let i = 0; i < a.count; i++) h[i] = f(((i % m) / (m - 1)) * 2 - 1, (Math.floor(i / m) / (m - 1)) * 2 - 1)
  const s = (m - 1) / 2
  for (let i = 0; i < a.count; i++) { const x = i % m, y = Math.floor(i / m), l = x ? i - 1 : i, r = x < m - 1 ? i + 1 : i, u = y ? i - m : i, b = y < m - 1 ? i + m : i; d[i * 3] = h[i]; d[i * 3 + 1] = ((h[r] - h[l]) * s) / (r - l || 1); d[i * 3 + 2] = ((h[b] - h[u]) * s) / ((b - u) / m || 1) }
  a.needsUpdate = true
}
/** `ramp` runs from the lowest ground to the highest. */
export const ground = (rampOf: [string, string, string, string], size: number, tall: number, lines = 9) => new ShaderMaterial({
  side: DoubleSide, uniforms: { uT: { value: 0 }, uM: { value: 0 }, uUp: { value: 1 }, uTall: { value: tall }, uCur: { value: [99, 99] }, uOn: { value: 0 } },
  vertexShader: `attribute vec3 aA,aB; uniform float uM,uUp,uTall; varying vec3 vN,vV,vP; varying float vH;
    void main(){ vec3 a=mix(aA,aB,uM); vH=a.x; vec3 P=vec3(position.x*${size.toFixed(2)},a.x*uTall*uUp,position.z*${size.toFixed(2)}); vP=P; vN=normalize(normalMatrix*vec3(-a.y*uTall*uUp/${size.toFixed(2)},1.,-a.z*uTall*uUp/${size.toFixed(2)})); vec4 mv=modelViewMatrix*vec4(P,1.); vV=-mv.xyz; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform float uT,uOn; uniform vec2 uCur; varying vec3 vN,vV,vP; varying float vH; ${LIT}
    void main(){ float h=clamp(vH,0.,1.); vec3 a=${glsl(rampOf[0])},b=${glsl(rampOf[1])},d=${glsl(rampOf[2])},e=${glsl(rampOf[3])}; vec3 c=h<.3?mix(a,b,h/.3):h<.65?mix(b,d,(h-.3)/.35):mix(d,e,(h-.65)/.35); c=lit(c,normalize(vN),normalize(vV));
      float f=vH*${lines.toFixed(1)}, w=max(fwidth(f),1e-4), k=1.-smoothstep(.5,1.5,abs(fract(f-.5)-.5)/w); c=mix(c,vec3(1.),k*.4*(1.-smoothstep(.25,.7,w)));
      float s=fract(vH*1.1+uT*.09); c+=.13*smoothstep(.82,.98,s)*(1.-smoothstep(.98,1.,s)); float q=length(vP.xz-uCur); c+=uOn*.28*exp(-q*q*1.6); gl_FragColor=vec4(c,1.); }`,
})

/** Short words drawn once onto a texture, always facing the reader. */
export function Word({ text, at, size = 0.42, color = '#fff', dim = 1 }: { text: string; at: V3; size?: number; color?: string; dim?: number }) {
  const [t, a] = useMemo(() => {
    const cv = document.createElement('canvas'), g = cv.getContext('2d')!, F = '600 64px "Onest Variable", sans-serif'; g.font = F; const w = Math.ceil(g.measureText(text).width) + 24; cv.width = w; cv.height = 88
    const h = cv.getContext('2d')!; h.font = F; h.textAlign = 'center'; h.textBaseline = 'middle'; h.fillStyle = color; h.shadowColor = 'rgb(0 0 0 / .55)'; h.shadowBlur = 10; h.fillText(text, w / 2, 46)
    const x = new CanvasTexture(cv); x.minFilter = LinearFilter; x.generateMipmaps = false; return [x, w / 88] as const
  }, [text, color])
  useFree(t)
  return <sprite position={at} scale={[size * a, size, 1]} renderOrder={5}><spriteMaterial map={t} transparent opacity={dim} depthWrite={false} depthTest={false} /></sprite>
}
/** Slow specks of light around a scene, for depth. */
export function Dust({ color, n = 420, size = 9 }: { color: string; n?: number; size?: number }) {
  const g = useMemo(() => { const P = new Float32Array(n * 3), S = new Float32Array(n); for (let i = 0; i < n; i++) { const a = i * 2.39996, r = Math.sqrt((i + 0.5) / n); P[i * 3] = Math.cos(a) * r * size * 2; P[i * 3 + 1] = (((i * 7919) % 997) / 997 - 0.5) * size * 1.5; P[i * 3 + 2] = Math.sin(a) * r * size * 1.4; S[i] = ((i * 104729) % 1009) / 1009 } return points({ position: [3, P], aS: [1, S] }) }, [n, size])
  const m = useMemo(() => orbs('attribute float aS;', `P+=vec3(sin(uT*.16+aS*40.),sin(uT*.13+aS*70.),cos(uT*.11+aS*50.))*.5; K=${glsl(color)}*(.25+.5*aS); R=.014+.034*aS*aS; H=1.;`), [color])
  useFree(g, m); useFrame(({ clock, size: s, viewport, camera }) => { m.uniforms.uT.value = clock.elapsedTime; m.uniforms.uPx.value = (s.height * viewport.dpr) / Math.tan(((camera as unknown as { fov: number }).fov * Math.PI) / 360) })
  return <points geometry={g} material={m} frustumCulled={false} />
}
export const additive = { transparent: true, depthWrite: false, blendEquation: AddEquation } as const
