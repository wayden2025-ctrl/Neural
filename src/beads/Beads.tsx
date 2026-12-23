import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, CustomBlending, HalfFloatType, MathUtils, NoBlending, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, Points, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderTarget, type Group, type PerspectiveCamera } from 'three'
import type { MotionValue } from 'motion/react'
import { Pace, useSharp } from '../worlds/stage'
import { Warm } from '../show/studio'
import { ground } from './ground'
import { COUNT, type Shape, type Tag } from './bag'
import { blend, type Plate } from './plates'

const FLOOR = -3
/** Where each bead is right now. They leave from left to right, bow outward and settle. */
const FLOW = `attribute vec3 aP,bP; attribute vec4 aL,bL; attribute float aS; uniform float uM,uT,uCalm;
  float ease(float x){ return x<.5?4.*x*x*x:1.-pow(-2.*x+2.,3.)*.5; }
  vec3 flow(out float w,out vec4 look){ float order=(bP.x*.5+aP.x*.5)/9.+.5, late=clamp(order*.8+aS*.2,0.,1.), x=clamp(uM*1.62-late*.62,0.,1.); w=ease(x); float up=sin(w*3.14159)*(1.-uCalm);
    vec3 q=mix(aP,bP,w); float g=aS*6.283; q+=up*(vec3(sin(g*3.+q.y*1.4),cos(g*5.+q.x*.9),sin(g*7.+q.x*1.1))*.55+normalize(q+vec3(.001))*(.35+.5*aS)); look=mix(aL,bL,smoothstep(.2,.8,w)); return q; }`
const beads = () => new ShaderMaterial({
  blending: NoBlending, alphaToCoverage: true,
  uniforms: { uM: { value: 0 }, uT: { value: 0 }, uCalm: { value: 0 }, uPx: { value: 1 }, uFog: { value: new Color() }, uCur: { value: new Vector2(9, 9) }, uAsp: { value: 1 }, uPush: { value: 0 }, uNear: { value: 12 } },
  vertexShader: `${FLOW} uniform float uPx,uAsp,uPush,uNear; uniform vec2 uCur; varying vec3 vK; varying float vF,vD,vS;
    void main(){ float w; vec4 look; vec3 q=flow(w,look); vec4 e=modelViewMatrix*vec4(q,1.); vec4 s=projectionMatrix*e; vec2 d=(s.xy/s.w-uCur)*vec2(uAsp,1.); float l=length(d), near=exp(-l*l*34.)*uPush; e.xy+=d/max(l,.001)*near*.34; e.z+=near*.5;
      gl_Position=projectionMatrix*e; float R=look.a*${(0.16).toFixed(2)}; float px=R*uPx/-e.z; gl_PointSize=px+1.5; vS=(px+1.5)/max(px,.1); if(R<.001){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=0.; } vK=look.rgb; vF=smoothstep(uNear-3.4,uNear+6.5,-e.z)*.48; vD=smoothstep(-3.2,2.8,q.y); }`,
  fragmentShader: `uniform vec3 uFog; varying vec3 vK; varying float vF,vD,vS;
    void main(){ vec2 p=gl_PointCoord*2.-1.; float d=length(p)*vS, a=clamp((1.-d)/(fwidth(p.x)*vS)+.5,0.,1.), r=min(1.,d*d); if(a<.04) discard; p*=vS; vec3 n=vec3(p.x,-p.y,sqrt(max(0.,1.-r)));
      float k=dot(n,normalize(vec3(-.5,.72,.55)))*.5+.5; vec3 c=vK*mix(uFog*.42+.12,vec3(1.16),k*k)*(.86+.16*vD); c+=pow(max(0.,dot(n,normalize(vec3(-.36,.6,.75)))),20.)*.2; c=mix(c,uFog,vF); gl_FragColor=vec4(c*a,a); }`,
})
/** The soft shadow. Every eighth bead drops a wide blot into a small picture, which is then stretched over the floor. */
const blots = () => new ShaderMaterial({
  blending: AdditiveBlending, depthTest: false, depthWrite: false, uniforms: { uM: { value: 0 }, uT: { value: 0 }, uCalm: { value: 0 }, uPx: { value: 1 } },
  vertexShader: `${FLOW} uniform float uPx; varying float vA; void main(){ float w; vec4 look; vec3 q=flow(w,look); float h=max(0.,q.y-(${FLOOR.toFixed(2)})); vec4 e=modelViewMatrix*vec4(q.x+h*.14,${FLOOR.toFixed(2)},q.z-h*.1,1.); gl_Position=projectionMatrix*e; float R=.42+h*.13; gl_PointSize=R*uPx/-e.z; vA=look.a>.01?.017/(R*R):0.; }`,
  fragmentShader: `varying float vA; void main(){ vec2 p=gl_PointCoord*2.-1.; float r=dot(p,p); if(r>1.) discard; gl_FragColor=vec4(vA*(1.-r)*(1.-r),0.,0.,1.); }`,
})
const cast = () => new ShaderMaterial({ // drawn first and mixed by hand, so it always stays under the beads
  blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, depthTest: false, depthWrite: false, uniforms: { uMap: { value: null }, uInk: { value: new Color() } },
  vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'uniform sampler2D uMap; uniform vec3 uInk; varying vec2 vU; void main(){ float a=(1.-exp(-texture2D(uMap,vU).r*.55))*.34; gl_FragColor=vec4(uInk*a,a); }',
})

/** What a page shows: how each shape looks, and how to make it. */
export interface Deck { plates: Plate[]; build: (i: number) => Shape }
type Buffers = { pos: BufferAttribute; look: BufferAttribute; tags: Tag[] }
function Field({ deck, at, calm, paint, names }: { deck: Deck; at: MotionValue<number>; calm: boolean; paint: ReturnType<typeof ground>; names: RefObject<HTMLDivElement | null> }) {
  const { plates, build } = deck, shown = useRef(-1), spot = useMemo(() => new Vector3(), [])
  const all = useRef<(Buffers | undefined)[]>([]), pair = useRef([-1, -1]), g = useRef<Group>(null), el = useThree((s) => s.gl.domElement), s = useRef({ f: -1, a: 0, b: 0, va: 0, x: 0, y: 0, down: false, mx: 0, my: 0, push: 0 })
  const [solid, soft, m, h, sheet, over, dark, blot, rt] = useMemo(() => {
    const seed = new Float32Array(COUNT); for (let i = 0; i < COUNT; i++) seed[i] = ((i * 7919) % 10007) / 10007
    const mk = (every: number) => { const q = new BufferGeometry(); q.setAttribute('aS', new BufferAttribute(seed, 1)); if (every > 1) { const ix = new Uint32Array(Math.floor(COUNT / every)); for (let i = 0; i < ix.length; i++) ix[i] = i * every; q.setIndex(new BufferAttribute(ix, 1)) } else q.setDrawRange(0, COUNT); return q }
    const soft = mk(8), h = blots(), dark = new Scene(), blot = new Points(soft, h), over = cast(), rt = new WebGLRenderTarget(4, 4, { type: HalfFloatType, depthBuffer: false }); blot.frustumCulled = false; blot.matrixAutoUpdate = false; dark.add(blot); over.uniforms.uMap.value = rt.texture
    return [mk(1), soft, beads(), h, new PlaneGeometry(2, 2), over, dark, blot, rt] as const
  }, [])
  const need = (i: number) => (all.current[i] ??= (() => { const b = build(i); return { pos: new BufferAttribute(b.pos, 3), look: new BufferAttribute(b.look, 4, true), tags: b.tags } })())
  useEffect(() => { // the rest are made one at a time while nothing else is happening
    let live = true, id = 0; const idle = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 60))
    const next = () => { if (!live) return; const here = Math.max(0, Math.floor(s.current.f)), i = plates.map((_, k) => k).filter((k) => !all.current[k]).sort((p, q) => Math.abs(p - here - 0.4) - Math.abs(q - here - 0.4))[0]; if (i === undefined) return; need(i); id = idle(next, { timeout: 900 }) as number }
    void document.fonts.load('800 100px "Bricolage Grotesque Variable"', 'lowerwidestnewest').finally(() => { if (live) id = idle(next, { timeout: 900 }) as number })
    return () => { live = false; window.cancelIdleCallback?.(id); solid.dispose(); soft.dispose(); m.dispose(); h.dispose(); sheet.dispose(); over.dispose(); rt.dispose() }
  }, []) // eslint-disable-line
  useEffect(() => {
    const q = s.current, down = (e: PointerEvent) => { q.down = true; q.x = e.clientX; q.y = e.clientY; el.style.cursor = 'grabbing' }, up = () => { q.down = false; el.style.cursor = 'grab' }
    const move = (e: PointerEvent) => { const r = el.getBoundingClientRect(); q.mx = ((e.clientX - r.left) / r.width) * 2 - 1; q.my = 1 - ((e.clientY - r.top) / r.height) * 2; q.push = e.pointerType === 'mouse' && e.target === el ? 1 : 0; if (!q.down) return; q.va = (e.clientX - q.x) * 0.0055; q.a += q.va; q.b = MathUtils.clamp(q.b + (e.clientY - q.y) * 0.003, -0.5, 0.5); q.x = e.clientX; q.y = e.clientY }
    el.style.cursor = 'grab'; el.addEventListener('pointerdown', down); addEventListener('pointermove', move, { passive: true }); addEventListener('pointerup', up); addEventListener('pointercancel', up)
    return () => { el.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up) }
  }, [el])
  const tint = useMemo(() => plates.map((p) => ({ fog: new Color().setStyle(p.fog, ''), ink: new Color().setStyle(p.ink === '#FFFFFF' ? '#021018' : p.ink, '') })), [plates])
  useFrame(({ camera, size, viewport, clock, gl }, raw) => {
    const q = s.current, dt = Math.min(raw, 0.05), c = camera as PerspectiveCamera, last = plates.length - 1, to = MathUtils.clamp(at.get(), 0, last)
    q.f = q.f < 0 || calm || Math.abs(to - q.f) > 2.5 ? to : MathUtils.damp(q.f, to, 9, dt); const i = Math.min(last, Math.floor(q.f)), j = Math.min(last, i + 1), k = calm ? Math.round(blend(q.f - i)) : blend(q.f - i)
    if (pair.current[0] !== i || pair.current[1] !== j) { const A = need(i), B = need(j); for (const o of [solid, soft]) { o.setAttribute('aP', A.pos); o.setAttribute('aL', A.look); o.setAttribute('bP', B.pos); o.setAttribute('bL', B.look); if (!o.getAttribute('position')) o.setAttribute('position', A.pos) } pair.current = [i, j] }
    const P = plates[i], Q = plates[j], e = MathUtils.smootherstep(k, 0, 1), wide = size.width / size.height, side = wide > 1.05, big = MathUtils.lerp(P.size, Q.size, e), T = calm ? 0 : clock.elapsedTime
    // Wide screens keep the shape right of the text. Tall ones keep it above.
    const far = 16.4 / big * (side ? MathUtils.clamp(1.5 / wide, 1, 1.45) : MathUtils.clamp(0.95 / wide, 1, 2.2)); c.position.set(0, 0, far); c.lookAt(0, 0, 0); c.setViewOffset(size.width, size.height, side ? -size.width * 0.185 : 0, size.height * (side ? 0.055 : 0.2), size.width, size.height)
    if (!q.down) { q.a += q.va; q.va *= Math.exp(-3.4 * dt); q.b = MathUtils.damp(q.b, 0, 1.2, dt); q.a = MathUtils.damp(q.a, Math.round(q.a / 6.2832) * 6.2832, 0.5, dt) }

    const spin = i === 0 ? (1 - e) * T * 0.12 : 0, go = calm ? 0 : (q.f - Math.round(q.f)) * 0.55
    if (g.current) { g.current.rotation.set(MathUtils.lerp(P.turn[1], Q.turn[1], e) + q.b + (calm ? 0 : Math.sin(T * 0.31) * 0.025), MathUtils.lerp(P.turn[0], Q.turn[0], e) + Math.sin(e * Math.PI) * 0.35 + (Math.abs(q.f - Math.round(q.f)) < 0.5 ? go * (1 - Math.sin(e * Math.PI)) : 0) + spin + q.a + (calm ? 0 : Math.sin(T * 0.24) * 0.11), 0) }
    const u = m.uniforms, v = h.uniforms, px = (size.height * viewport.dpr) / Math.tan((c.fov * Math.PI) / 360)
    for (const o of [u, v]) { o.uM.value = k; o.uT.value = T; o.uCalm.value = calm ? 1 : 0; o.uPx.value = px }
    const W = Math.round(size.width / 5), H = Math.round(size.height / 5); if (rt.width !== W || rt.height !== H) rt.setSize(W, H); v.uPx.value = H / Math.tan((c.fov * Math.PI) / 360)
    u.uNear.value = far; u.uAsp.value = wide; u.uFog.value.copy(tint[i].fog).lerp(tint[j].fog, e); over.uniforms.uInk.value.copy(tint[i].ink).lerp(tint[j].ink, e)
    u.uCur.value.set(MathUtils.damp(u.uCur.value.x, q.mx, 14, dt), MathUtils.damp(u.uCur.value.y, q.my, 14, dt)); u.uPush.value = MathUtils.damp(u.uPush.value, q.down || calm ? 0 : q.push, 6, dt)
    if (g.current) { g.current.updateMatrixWorld(); blot.matrixWorld.copy(g.current.matrixWorld); blot.matrix.copy(g.current.matrixWorld) } c.updateMatrixWorld()
    const was = gl.getClearAlpha(); gl.setRenderTarget(rt); gl.setClearAlpha(0); gl.clear(); gl.render(dark, c); gl.setRenderTarget(null); gl.setClearAlpha(was)
    paint?.(i, j, k, T)
    // Names are ordinary text laid over the picture, so they stay sharp. They show while a shape is at rest.
    const box = names.current, n = Math.round(q.f), tags = all.current[n]?.tags; if (box && tags && g.current) {
      if (shown.current !== n) { shown.current = n; box.replaceChildren(...tags.map((t) => Object.assign(document.createElement('span'), { textContent: t.t }))) }
      const o = MathUtils.clamp(1 - Math.abs(q.f - n - 0.1) / 0.34, 0, 1) * 3; box.style.opacity = String(Math.min(1, o)); if (o > 0) tags.forEach((t, l) => { spot.set(...t.p).applyMatrix4(g.current!.matrixWorld).project(c); (box.children[l] as HTMLElement).style.transform = `translate(${((spot.x + 1) / 2) * size.width}px, ${((1 - spot.y) / 2) * size.height}px) translate(-50%, -50%)` })
    }
  }, -1)
  return <><mesh geometry={sheet} material={over} frustumCulled={false} renderOrder={0} /><group ref={g}><points geometry={solid} material={m} frustumCulled={false} renderOrder={1} /></group></>
}
export interface BeadsProps { at: MotionValue<number>; seen: boolean; calm: boolean; sky: RefObject<HTMLCanvasElement | null>; /** Shapes by name, for pages that share them. */ ids?: string[] }
/** Every shape of a page in one field of beads. `at` runs from 0, the opening, to the last shape. */
export default function Beads({ deck, at, seen, calm, sky }: BeadsProps & { deck: Deck }) {
  const names = useRef<HTMLDivElement>(null), [go, setGo] = useState(false), [ready, setReady] = useState(false), [paint, setPaint] = useState<ReturnType<typeof ground>>(null), max = useMemo(() => (matchMedia('(pointer: coarse)').matches ? 1.5 : 1.75), []), [sharp, setSharp] = useSharp(max)
  useEffect(() => { const t = setTimeout(() => setGo(true), document.documentElement.dataset.go ? 620 : 0); return () => clearTimeout(t) }, [])
  useEffect(() => { const g = ground(sky.current!, deck.plates); setPaint(() => g); return () => g?.free() }, [sky, deck])
  return <div className={'beads' + (ready ? ' ready' : '')} aria-hidden>{go && <Canvas flat linear frameloop={ready && seen ? 'always' : 'never'} dpr={sharp} camera={{ position: [0, 0, 15], fov: 30, near: 1, far: 60 }} gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}><Warm done={() => setReady(true)} /><Pace set={setSharp} /><Field deck={deck} at={at} calm={calm} paint={paint} names={names} /></Canvas>}<div className="names" ref={names} /></div>
}
