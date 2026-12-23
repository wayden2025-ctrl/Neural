import { Component, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Pace, useSharp } from '../worlds/stage'
import { Reflections, Warm } from './studio'
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Group, InstancedMesh, MathUtils, NormalBlending, Object3D, PerspectiveCamera, ShaderMaterial, Vector3 } from 'three'
import { useReduced, webgl } from '../ui/hooks'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Floor, Orbits } from './detail'

export type V3 = [number, number, number]
class Guard extends Component<{ fallback: ReactNode; children: ReactNode }, { bad: boolean }> {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  render() { return this.state.bad ? this.props.fallback : this.props.children }
}
/** A small photo studio made of light panels, so glossy objects have something to reflect. */
export function Studio({ calm }: { /** Softer light that keeps flat faces in their true color. */ calm?: boolean }) {
  return <><ambientLight intensity={calm ? 0.55 : 0.9} /><directionalLight position={[-3, 9, 5]} intensity={1.35} /><directionalLight position={[7, 2, 5]} intensity={calm ? 0.35 : 0.45} />
    <directionalLight position={[-5, 3, -6]} intensity={calm ? 0.7 : 1.1} color="#7FD8FF" /><directionalLight position={[6, 1, -5]} intensity={calm ? 0.6 : 0.9} color="#FF9AC8" />{!calm && <Reflections />}</>
}
/** Fits the model to the frame. With `side`, wide frames keep it in their right part and leave the left for words. */
function Fit({ fov, aspect, side }: { fov: number; aspect: number; side?: boolean }) {
  const cam = useThree((s) => s.camera) as PerspectiveCamera, { width, height } = useThree((s) => s.size)
  useLayoutEffect(() => { const off = side && width / height > 1.2 ? 0.2 : 0, a = off ? 1.2 : aspect, w = width * (1 - off * 1.9); if (off) cam.setViewOffset(width, height, -width * off, 0, width, height); else cam.clearViewOffset(); cam.fov = (Math.atan(Math.tan((fov * Math.PI) / 360) * Math.max(1, a / (w / height))) * 360) / Math.PI; cam.lookAt(0, 0, 0); cam.updateProjectionMatrix() }, [cam, width, height, fov, aspect, side])
  return null
}
/** Turns slowly by itself, leans toward the pointer, and swings a little as the page scrolls. */
function Sway({ children, turn }: { children: ReactNode; turn: number }) {
  const g = useRef<Group>(null), reduced = useReduced(), el = useThree((s) => s.gl.domElement), at = useRef<[number, number]>([0, 0])
  useEffect(() => { const f = (e: PointerEvent) => { at.current = [e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5] }; addEventListener('pointermove', f, { passive: true }); return () => removeEventListener('pointermove', f) }, [])
  useFrame(({ clock }, dt) => {
    if (!g.current || reduced) return
    const r = el.getBoundingClientRect(), s = (r.top + r.height / 2) / innerHeight - 0.5, d = Math.min(dt, 0.05)
    g.current.rotation.y = MathUtils.damp(g.current.rotation.y, Math.sin(clock.elapsedTime * 0.35) * turn + at.current[0] * 0.5 + s * 0.5, 4, d)
    g.current.rotation.x = MathUtils.damp(g.current.rotation.x, at.current[1] * 0.25 + s * 0.22, 4, d)
    g.current.position.y = Math.sin(clock.elapsedTime * 0.8) * 0.05
  })
  return <group ref={g}>{children}</group>
}
/** A transparent stage for display models. It draws only while on screen, and frees its graphics memory far from it. */
/** Scenes start one at a time, so several coming into range together never stall the scroll. */
const waiting: (() => void)[] = []; let pump = 0, moved = 0, since = 0
if (typeof addEventListener === 'function') addEventListener('scroll', () => { moved = performance.now() }, { passive: true })
export function inTurn(start: () => void) {
  if (!waiting.length) since = performance.now()
  waiting.push(start); const run = () => {
    const t = performance.now(); if (document.documentElement.dataset.go || (t - moved < 110 && t - since < 1100)) { pump = window.setTimeout(run, 60); return } // wait for a pause in the scroll, but not for long
    waiting.shift()?.(); since = t; pump = waiting.length ? window.setTimeout(run, 140) : 0 
  }
  if (!pump) pump = window.setTimeout(run, 0)
  return () => { const i = waiting.indexOf(start); if (i >= 0) waiting.splice(i, 1) }
}
export function Stage({ children, camera = [3.4, 2.6, 7.4], fov = 30, aspect = 1.45, turn = 0.35, fallback = null, side, bare, calm, lit }: { /** The scene brings its own lights, with shadows. */ lit?: boolean; children: ReactNode; camera?: V3; fov?: number; aspect?: number; turn?: number; fallback?: ReactNode; side?: boolean; /** Leaves out the floor and rings. */ bare?: boolean; calm?: boolean }) {
  const box = useRef<HTMLDivElement>(null), [near, setNear] = useState(false), [seen, setSeen] = useState(false), [ready, setReady] = useState(false), [warm, setWarm] = useState(false), [sharp, setSharp] = useSharp(1.5), reduced = useReduced()
  useEffect(() => {
    let drop = () => {}; const a = new IntersectionObserver(([e]) => { drop(); if (e.isIntersecting) drop = inTurn(() => setNear(true)); else { setNear(false); setReady(false); setWarm(false) } }, { rootMargin: '900px' }), b = new IntersectionObserver(([e]) => setSeen(e.isIntersecting))
    a.observe(box.current!); b.observe(box.current!); return () => { drop(); a.disconnect(); b.disconnect() }
  }, [])
  if (!webgl) return <div className="stage" ref={box}>{fallback}</div>
  return <div className={'stage' + (ready ? ' ready' : '')} ref={box} aria-hidden>{near && <Guard fallback={fallback}>
    <Canvas resize={{ offsetSize: true, scroll: false }} flat shadows={lit ? 'percentage' : false} frameloop={!warm ? 'never' : reduced ? 'demand' : seen ? 'always' : 'never'} dpr={sharp} camera={{ position: camera, fov, near: 0.1, far: 80 }} gl={{ antialias: true, alpha: true }} ><Warm done={() => { setWarm(true); setTimeout(() => setReady(true), 60) }} /><Pace set={setSharp} />
      <Fit fov={fov} aspect={aspect} side={side} />{!lit && <Studio calm={calm} />}<Sway turn={turn}>{children}{!bare && <><Floor y={-1.55} r={3.1} /><Orbits r={2.35} /></>}</Sway>
    </Canvas></Guard>}</div>
}

/* ---- wires: every connection in one mesh, with light that travels along it ---- */
export interface Wire { a: V3; b: V3; v: number; layer: number }
const SEG = 20, SIDE = 5
export function wireGeometry(ws: Wire[], thick = 1) {
  const n = ws.length * (SEG + 1) * SIDE, pos = new Float32Array(n * 3), info = new Float32Array(n * 4), idx = new Uint32Array(ws.length * SEG * SIDE * 6)
  let p = 0, q = 0
  ws.forEach((w, k) => {
    const m = (w.a[0] + w.b[0]) / 2, r = (0.007 + 0.03 * Math.abs(w.v)) * thick, base = k * (SEG + 1) * SIDE, rnd = (Math.sin(k * 12.9898) * 43758.5453) % 1
    for (let i = 0; i <= SEG; i++) {
      const t = i / SEG, u = 1 - t, b0 = u * u * u, b1 = 3 * u * u * t, b2 = 3 * u * t * t, b3 = t * t * t
      const x = b0 * w.a[0] + (b1 + b2) * m + b3 * w.b[0], y = (b0 + b1) * w.a[1] + (b2 + b3) * w.b[1], z = (b0 + b1) * w.a[2] + (b2 + b3) * w.b[2]
      for (let s = 0; s < SIDE; s++) { const a = (s / SIDE) * Math.PI * 2; pos[p * 3] = x; pos[p * 3 + 1] = y + Math.cos(a) * r; pos[p * 3 + 2] = z + Math.sin(a) * r; info.set([t, w.v, w.layer, Math.abs(rnd)], p * 4); p++ }
      if (i < SEG) for (let s = 0; s < SIDE; s++) { const c = base + i * SIDE + s, d = base + i * SIDE + ((s + 1) % SIDE); idx.set([c, c + SIDE, d, d, c + SIDE, d + SIDE], q); q += 6 }
    }
  })
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('info', new BufferAttribute(info, 4)); g.setIndex(new BufferAttribute(idx, 1)); return g
}
export function wireMaterial(pos: string, neg: string, layers: number, glow = false) {
  return new ShaderMaterial({
    transparent: true, depthWrite: false, blending: glow ? AdditiveBlending : NormalBlending,
    uniforms: { uT: { value: 0 }, uShow: { value: 99 }, uBack: { value: 0 }, uPulse: { value: 1 }, uAlpha: { value: 1 }, uP: { value: new Color(pos) }, uN: { value: new Color(neg) }, uL: { value: layers } },
    vertexShader: 'attribute vec4 info; varying vec4 vI; void main(){ vI=info; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float uT,uShow,uBack,uL,uPulse,uAlpha; uniform vec3 uP,uN; varying vec4 vI;
      void main(){ if(vI.x>uShow-vI.z) discard; float along=(vI.z+vI.x)/uL; if(uBack>.5) along=1.-along;
      float d=fract(along-uT+vI.w*.05); float p=(exp(-pow(d,2.)*900.)+exp(-pow(d-1.,2.)*900.)+.35*smoothstep(.86,1.,d))*uPulse; float s=abs(vI.y);
      vec3 c=mix(vI.y>0.?uP:uN,vec3(1.),min(1.,p*.75)); gl_FragColor=vec4(c,min(1.,.12+.6*s+p*(.25+.75*s))*uAlpha);
      #include <colorspace_fragment>
      }`,
  })
}
export function Wires({ wires, pos, neg, thick, speed = 0.32, layers, back, show, alpha }: { alpha?: React.RefObject<number>; wires: Wire[]; pos: string; neg: string; thick?: number; speed?: number; layers: number; back?: React.RefObject<number>; show?: React.RefObject<number> }) {
  const geo = useMemo(() => wireGeometry(wires, thick), [wires, thick]), mat = useMemo(() => wireMaterial(pos, neg, layers), [pos, neg, layers])
  useEffect(() => () => geo.dispose(), [geo]); useEffect(() => () => mat.dispose(), [mat])
  useFrame(({ clock }) => { mat.uniforms.uT.value = clock.elapsedTime * speed; if (back) mat.uniforms.uBack.value = back.current; if (show) mat.uniforms.uShow.value = show.current; if (alpha) mat.uniforms.uAlpha.value = alpha.current })
  return <mesh geometry={geo} material={mat} frustumCulled={false} />
}

/* ---- balls and blocks: many copies whose size, place, and color ease toward a target ---- */
export interface Item { p: V3; s: V3; c: string }
const o = new Object3D(), col = new Color()
export function Many({ items, shape = 'ball', from, speed = 5, gloss = 0.25, stagger = 0, grow }: { /** Scales every copy, for fading a group in and out. */ grow?: React.RefObject<number>; items: Item[]; shape?: 'ball' | 'box'; from?: V3[]; speed?: number; gloss?: number; stagger?: number }) {
  const ref = useRef<InstancedMesh>(null), n = items.length, reduced = useReduced(), inv = useThree((s) => s.invalidate)
  const now = useMemo(() => ({ p: Float32Array.from(items.flatMap((i, k) => from?.[k] ?? i.p)), s: new Float32Array(n * 3), c: Float32Array.from(items.flatMap((i) => new Color(i.c).toArray())), t: 0 }), [n]) // eslint-disable-line
  const block = useMemo(() => (shape === 'box' ? new RoundedBoxGeometry(1, 1, 1, 3, 0.07) : null), [shape]); useEffect(() => () => block?.dispose(), [block])
  const goal = useMemo(() => items.map((i) => ({ ...i, rgb: new Color(i.c).toArray() })), [items])
  useEffect(() => inv(), [goal, inv])
  useFrame((_, raw) => {
    const m = ref.current, by = grow ? grow.current : 1; if (!m) return
    m.visible = by > 0.004; if (!m.visible) return
    const dt = Math.min(raw, 0.05); now.t += dt
    for (let i = 0; i < n; i++) {
      const g = goal[i], k = reduced ? 1 : now.t < stagger * i ? 0 : 1 - Math.exp(-speed * dt)
      for (let a = 0; a < 3; a++) { const j = i * 3 + a; now.p[j] += (g.p[a] - now.p[j]) * k; now.s[j] += (g.s[a] - now.s[j]) * k; now.c[j] += (g.rgb[a] - now.c[j]) * k }
      o.position.fromArray(now.p, i * 3); o.scale.fromArray(now.s, i * 3).multiplyScalar(by); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, col.fromArray(now.c, i * 3))
    }
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true
  })
  return <instancedMesh ref={ref} args={[undefined, undefined, n]} frustumCulled={false}>{block ? <primitive object={block} attach="geometry" /> : <sphereGeometry args={[1, 48, 32]} />}<meshPhysicalMaterial roughness={gloss} metalness={0.05} clearcoat={0.8} clearcoatRoughness={0.15} envMapIntensity={0.4} /></instancedMesh>
}
export const at = (v: V3) => new Vector3(...v)
