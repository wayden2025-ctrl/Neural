import { Component, createContext, useContext, useEffect, useMemo, useRef, useState, type Dispatch, type ReactNode, type RefObject, type SetStateAction } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { MathUtils, Vector3, type Group, type PerspectiveCamera } from 'three'
import type { MotionValue } from 'motion/react'
import { Warm } from '../show/studio'
import { flight } from '../ui/flight'

export type V3 = [number, number, number]
/** What every scene reads each frame: how far the page has scrolled through it, and its own time in seconds. */
export interface Play { p: number; t: number; dt: number; px: number; still: boolean }
const Now = createContext<RefObject<Play>>({ current: { p: 0, t: 0, dt: 0, px: 1, still: false } })
export const usePlay = () => useContext(Now)
/** A camera position for one point of the scroll: where it stands and what it looks at. */
export type Shot = [at: number, eye: V3, look: V3]
const aim = new Vector3()
const ease = (f: number) => f * f * (3 - 2 * f)
export const ramp = (v: number, a: number, b: number) => ease(MathUtils.clamp((v - a) / (b - a), 0, 1))

class Guard extends Component<{ children: ReactNode }, { bad: boolean }> { state = { bad: false }; static getDerivedStateFromError() { return { bad: true } } render() { return this.state.bad ? null : this.props.children } }
/** How sharp a scene is drawn. It is kept outside the scene, because a canvas that is handed a different value when its page updates is rebuilt, and that freezes the scroll. */
export function useSharp(max: number) { return useState(() => Math.min(max, Math.max(1, devicePixelRatio || 1))) }
/** Lowers the sharpness a step when frames run long, so motion stays smooth on slower computers. */
export function Pace({ set }: { set: Dispatch<SetStateAction<number>> }) {
  const s = useRef({ n: 0, sum: 0 })
  useFrame((_, raw) => { const ms = raw * 1000, q = s.current; if (ms > 90 || ms < 2) return; q.sum += ms; if (++q.n < 45) return; const mean = q.sum / q.n; q.n = q.sum = 0; if (mean > 21) set((d) => (d > 0.8 ? Math.max(0.8, d - 0.25) : d)) })
  return null
}
function Rig({ p, shots, still, aside, children }: { p?: MotionValue<number>; shots: Shot[]; still: boolean; aside: boolean; children: ReactNode }) {
  const play = useRef<Play>({ p: 0, t: 0, dt: 0, px: 1, still }), g = useRef<Group>(null), el = useThree((s) => s.gl.domElement), s = useRef({ a: 0, b: 0, va: 0, vb: 0, x: 0, y: 0, held: false, mx: 0, my: 0, fly: 0 })
  useEffect(() => {
    const q = s.current, down = (e: PointerEvent) => { q.held = true; q.x = e.clientX; q.y = e.clientY; el.style.cursor = 'grabbing' }, up = () => { q.held = false; el.style.cursor = 'grab' }
    const move = (e: PointerEvent) => { q.mx = e.clientX / innerWidth - 0.5; q.my = e.clientY / innerHeight - 0.5; if (!q.held) return; q.va = (e.clientX - q.x) * 0.005; q.vb = (e.clientY - q.y) * 0.003; q.x = e.clientX; q.y = e.clientY; q.a += q.va; q.b = MathUtils.clamp(q.b + q.vb, -0.45, 0.5) }
    el.style.cursor = 'grab'; el.addEventListener('pointerdown', down); addEventListener('pointermove', move, { passive: true }); addEventListener('pointerup', up); addEventListener('pointercancel', up)
    return () => { el.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up) }
  }, [el])
  useFrame(({ camera, size, viewport }, raw) => {
    const c = camera as PerspectiveCamera, w = play.current, q = s.current, dt = Math.min(raw, 0.05), to = MathUtils.clamp(p?.get() ?? 0, 0, 1), wide = size.width / size.height
    w.dt = dt; w.t += dt; w.p = MathUtils.damp(w.p, to, 7, dt); if (Math.abs(w.p - to) < 1e-4) w.p = to
    w.px = (size.height * viewport.dpr) / Math.tan((c.fov * Math.PI) / 360)
    let i = 0; while (i < shots.length - 2 && w.p > shots[i + 1][0]) i++
    const A = shots[i], B = shots[Math.min(shots.length - 1, i + 1)], f = B === A ? 0 : ease(MathUtils.clamp((w.p - A[0]) / (B[0] - A[0]), 0, 1)), k = MathUtils.clamp(1.15 / wide, 1, 2.6), m = (a: V3, b: V3, j: number) => MathUtils.lerp(a[j], b[j], f)
    const L: V3 = [m(A[2], B[2], 0), m(A[2], B[2], 1), m(A[2], B[2], 2)]
    c.position.set(L[0] + (m(A[1], B[1], 0) - L[0]) * k, L[1] + (m(A[1], B[1], 1) - L[1]) * k, L[2] + (m(A[1], B[1], 2) - L[2]) * k); c.lookAt(...L)
    // Pressing Start: the camera rushes toward the middle of the scene, slowly at first.
    q.fly = flight.on ? Math.min(1, q.fly + dt / 0.62) : 0; const dive = q.fly * q.fly * (3 - 2 * q.fly)
    if (dive) c.position.lerp(aim.set(...L), dive * 0.72)
    // While the title shows, the scene sits beside it on wide screens and above or below it on tall ones.
    const title = (aside ? 1 : 1 - ramp(w.p, 0.03, 0.15)) * (1 - dive), ox = wide > 1.1 ? 0.2 * title : 0, oy = wide > 1.1 ? 0.07 * (1 - title) : 0.02 + 0.03 * (1 - title)
    c.setViewOffset(size.width, size.height, -size.width * ox, -size.height * oy, size.width, size.height)
    if (!q.held) { q.a += q.va; q.va *= Math.exp(-3.2 * dt); q.b = MathUtils.damp(q.b, 0, 1.4, dt); q.a = MathUtils.damp(q.a, Math.round(q.a / (2 * Math.PI)) * 2 * Math.PI, w.p > 0.1 ? 0.9 : 0.25, dt) }
    if (g.current) { g.current.rotation.y = MathUtils.damp(g.current.rotation.y, q.a + q.mx * 0.22 + (still ? 0 : Math.sin(w.t * 0.3) * 0.1), 9, dt); g.current.rotation.x = MathUtils.damp(g.current.rotation.x, q.b + q.my * 0.12, 9, dt) }
  })
  return <Now.Provider value={play}><group ref={g}>{children}</group></Now.Provider>
}
/** Gives a scene its own running time when no scroll drives it, as inside a lab panel. */
export function Clock({ children }: { children: ReactNode }) {
  const play = useRef<Play>({ p: 0, t: 0, dt: 0, px: 1, still: false }); useFrame((_, raw) => { const w = play.current; w.dt = Math.min(raw, 0.05); w.t += w.dt })
  return <Now.Provider value={play}>{children}</Now.Provider>
}
/** Full-bleed stage for one world. It draws only while on screen, and waits for page slides to finish before it starts. */
export function Stage({ p, shots, seen, still = false, aside = false, children }: { p?: MotionValue<number>; shots: Shot[]; seen: boolean; still?: boolean; aside?: boolean; children: ReactNode }) {
  const [go, setGo] = useState(false), [ready, setReady] = useState(false), [warm, setWarm] = useState(false), max = useMemo(() => (matchMedia('(pointer: coarse)').matches ? 1.4 : 1.6), []), [sharp, setSharp] = useSharp(max)
  useEffect(() => { const t = setTimeout(() => setGo(true), document.documentElement.dataset.go ? 620 : 0); return () => clearTimeout(t) }, [])
  return <div className={'world-3d' + (ready ? ' ready' : '')} aria-hidden>{go && <Guard><Canvas flat frameloop={warm && seen ? 'always' : 'never'} dpr={sharp} camera={{ position: shots[0][1], fov: 36, near: 0.1, far: 120 }} gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}><Warm done={() => { setWarm(true); setTimeout(() => setReady(true), 60) }} /><Pace set={setSharp} /><Rig p={p} shots={shots} still={still} aside={aside}>{children}</Rig></Canvas></Guard>}</div>
}
