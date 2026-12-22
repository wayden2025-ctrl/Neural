import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Group, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, MathUtils, PerspectiveCamera, PlaneGeometry, Points, SpriteMaterial, SRGBColorSpace, Texture, Vector2, Vector3 } from 'three'
import type { MotionValue } from 'motion/react'
import type { Digits } from '../ui/useDigits'
import { useMedia, useReduced } from '../ui/hooks'
import { Pace } from '../worlds/stage'
import { Many, Studio, Wires, type Item, type V3 } from './kit'
import { CELL, GX, n1, n2, out, OUT, TURN, wiresFor } from './digitnet'
import { cloudGeometry, cloudMaterial, tilesMaterial } from './cloud'
import { G, GSCALE, loadAtlas, nearest, type Atlas } from './galaxy'

const SUN = '#FFD24A', SKY = '#BFE6FF', CORAL = '#FF9A6B'
const ramp = (a: number, b: number, v: number) => MathUtils.smoothstep(v, a, b)
const UP = new Vector3(0, 1, 0)
const BASE = -0.5 // the brain's resting angle, front toward the viewer's right
/** What the scene shows at each point of the scroll, plus the pointer. One object, changed in place every frame. */
interface Stage { p: number; m1: number; m2: number; net: RefObject<number>; tiles: number; spin: number; vel: number; mouse: Vector2; touch: number; held: number; hit: number; at: Vector3; hot: number; /** Turn of the galaxy, and the direction of the visitor's own digit in it. */ rc: number; rc0: number; you: number }

function Numeral({ n, on, alpha }: { n: number; on: boolean; alpha: RefObject<number> }) {
  const mat = useRef<SpriteMaterial>(null); useFrame(() => { if (mat.current) mat.current.opacity = alpha.current })
  const t = useMemo(() => { const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d')!; g.font = `600 72px "Onest Variable", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = on ? SUN : '#FFFFFF'; g.fillText(String(n), 48, 52); const x = new CanvasTexture(c); x.colorSpace = SRGBColorSpace; return x }, [n, on])
  useEffect(() => () => t.dispose(), [t])
  return <sprite position={[OUT + 0.55, out(n)[1], 0]} scale={on ? 0.5 : 0.36}><spriteMaterial ref={mat} map={t} transparent depthWrite={false} toneMapped={false} /></sprite>
}
function Net({ d, on }: { d: Digits; on: RefObject<number> }) {
  const { tr, empty, own } = d, reduced = useReduced(), wires = useMemo(() => wiresFor(tr), [tr]), show = useRef(99), born = useRef(-1), drawing = useRef(false), gl = useThree((s) => s.gl), was = useRef(0)
  // A new digit sends its lines out from the pixels again. Your own drawing updates at once.
  useEffect(() => { if (!own.current && !reduced) born.current = -1 }, [tr, own, reduced])
  useFrame(({ clock }) => { if (was.current < 0.25 && on.current >= 0.25 && !own.current) born.current = -1; was.current = on.current; if (reduced || own.current) { show.current = 99; return } if (born.current < 0) born.current = clock.elapsedTime + 0.25; show.current = Math.max(0, (clock.elapsedTime - born.current) * 1.7) })
  const px = useMemo(() => Array.from({ length: 196 }, (_, i): Item => { const v = tr.input[i], s = 0.1 + 0.18 * Math.min(1, v * 1.6); return { p: [((i % 14) - 6.5) * CELL, (6.5 - Math.floor(i / 14)) * CELL, v * 0.24], s: [s, s, 0.08 + v * 0.5], c: v > 0.04 ? (v > 0.45 ? '#F4FFFC' : '#BDF0EA') : '#4FB5B2' } }), [tr])
  const balls = useMemo(() => { const f = (a: Float32Array, at: (i: number) => V3, hot: string, warm: string) => { const M = Math.max(1e-6, ...a); return Array.from(a, (v, i): Item => { const s = 0.17 + 0.17 * (v / M); return { p: at(i), s: [s, s, s], c: v / M > 0.6 ? hot : v / M > 0.2 ? warm : v > 0 ? '#7FD6D0' : '#2F9C9C' } }) }; return [...f(tr.h1, n1, '#35B8FF', '#8FD8FF'), ...f(tr.h2, n2, '#FF5C93', '#FF9FC0')] }, [tr])
  const M = Math.max(...tr.probs), ends = useMemo(() => Array.from(tr.probs, (v, i): Item => { const on = !empty && v === M, s = on ? 0.27 : 0.16; return { p: out(i), s: [s, s, s], c: on ? SUN : '#C9EFEA' } }), [tr, empty, M])
  const bars = useMemo(() => Array.from(tr.probs, (v, i): Item => { const L = empty ? 0.02 : 0.02 + v * 1.5; return { p: [OUT + 0.95 + L / 2, out(i)[1], 0], s: [L, 0.13, 0.13], c: v === M ? SUN : '#C9EFEA' } }), [tr, empty, M])
  const { ink: put } = d, ink = (e: ThreeEvent<PointerEvent>, fresh: boolean) => { if (!e.uv || on.current < 0.5) return; e.stopPropagation(); put(e.uv.x * 15 - 0.5, (1 - e.uv.y) * 15 - 0.5, fresh) }
  useEffect(() => {
    const el = gl.domElement, move = (e: TouchEvent) => { if (drawing.current) e.preventDefault() }, up = () => { if (drawing.current) d.lift(); drawing.current = false }
    el.addEventListener('touchmove', move, { passive: false }); addEventListener('pointerup', up); addEventListener('pointercancel', up)
    return () => { el.removeEventListener('touchmove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up) }
  })
  return <>
    <group position={[GX, 0, 0]} rotation={[0, TURN, 0]}><Many items={px} shape="box" speed={6} grow={on} />
      <mesh position={[0, 0, 0.12]} onPointerDown={(e) => { if (on.current < 0.5) return; drawing.current = true; ink(e, true) }} onPointerMove={(e) => { if (drawing.current) ink(e, false) }} onPointerOver={() => { if (on.current > 0.5) gl.domElement.style.cursor = 'crosshair' }} onPointerOut={() => { gl.domElement.style.cursor = '' }}><planeGeometry args={[CELL * 15, CELL * 15]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh></group>
    <Wires wires={wires} pos={SKY} neg={CORAL} layers={3} show={show} alpha={on} speed={0.28} />
    <Many grow={on} items={balls} speed={5} stagger={0.02} /><Many grow={on} items={ends} speed={5} stagger={0.03} /><Many grow={on} items={bars} shape="box" speed={5} stagger={0.03} />
    {ends.map((_, i) => <Numeral key={i} n={i} on={!empty && tr.probs[i] === M} alpha={on} />)}
  </>
}


/** The points themselves: a brain, then the network, then the ink of 1,000 digits. */
function Cloud({ s, d, atlas, count }: { s: Stage; d: Digits; atlas: Atlas; count: number }) {
  const first = useRef(d.tr), geo = useMemo(() => cloudGeometry(count, first.current, atlas), [count, atlas]), mat = useMemo(cloudMaterial, []), t0 = useRef(-1), ref = useRef<Points>(null), { height, width } = useThree((q) => q.size), dpr = useThree((q) => q.viewport.dpr)
  useEffect(() => () => geo.dispose(), [geo]); useEffect(() => () => mat.dispose(), [mat])
  useFrame(({ clock, camera }, dt) => {
    const u = mat.uniforms, t = clock.elapsedTime, cam = camera as PerspectiveCamera, tall = width / height < 0.9
    if (t0.current < 0) t0.current = t
    u.uT.value = t; u.uBorn.value = Math.min(1, (t - t0.current) / 2.6); u.uM1.value = s.m1; u.uM2.value = s.m2; u.uNet.value = s.net.current; u.uTiles.value = s.tiles
    u.uPx.value = (height * dpr) / Math.tan((cam.fov * Math.PI) / 360) * (count < 50000 ? 1.35 : 1); u.uAsp.value = width / height; u.uFocus.value = s.m2 > 0.5 ? 16 : tall ? 15 : 13.2
    u.uRA.value = s.spin + BASE + Math.sin(t * 0.22) * 0.28; u.uRC.value = s.rc; u.uTouch.value = MathUtils.damp(u.uTouch.value, s.touch, 5, Math.min(dt, 0.05)); u.uMouse.value.lerp(s.mouse, 1 - Math.exp(-14 * Math.min(dt, 0.05)))
    if (tall) u.uA.value.set(0, 0.75, 0, 2); else u.uA.value.set(3.2, -0.05, 0, 3.6)
    const A = u.uA.value, e = u.uEye.value as Vector3, a = -u.uRA.value; e.copy(cam.position); ref.current?.worldToLocal(e); e.set((e.x - A.x) / A.w, (e.y - A.y) / A.w, (e.z - A.z) / A.w); e.applyAxisAngle(UP, a)
    s.hit += dt; u.uHitT.value = s.hit; u.uHitP.value.copy(s.at)
  })
  return <points ref={ref} geometry={geo} material={mat} frustumCulled={false} />
}
/** The same digits as crisp pictures, which fade in once the points have gathered. */
function Tiles({ s, atlas }: { s: Stage; atlas: Atlas }) {
  const tex = useMemo(() => { const t = new Texture(atlas.img); t.minFilter = LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t }, [atlas]), mat = useMemo(() => tilesMaterial(tex), [tex]), { width, height } = useThree((q) => q.size), ref = useRef<Group>(null), warm = useRef(0)
  const geo = useMemo(() => { const g = new InstancedBufferGeometry(), q = new PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.getAttribute('position')); g.setAttribute('uv', q.getAttribute('uv')); g.setAttribute('aC', new InstancedBufferAttribute(G.pos, 3)); g.setAttribute('aI', new InstancedBufferAttribute(Float32Array.from({ length: G.n * 3 }, (_, i) => { const k = Math.floor(i / 3); return i % 3 === 0 ? k : i % 3 === 1 ? G.label[k] : G.label[k] === G.pred[k] ? 0 : 1 }), 3)); g.instanceCount = G.n; return g }, [])
  useEffect(() => () => { tex.dispose(); mat.dispose() }, [tex, mat]); useEffect(() => () => geo.dispose(), [geo])
  useFrame(() => { const u = mat.uniforms; u.uOn.value = s.tiles; u.uRC.value = s.rc; u.uAsp.value = width / height; u.uMouse.value.copy(s.mouse); u.uHot.value = s.hot; if (ref.current) ref.current.visible = s.tiles > 0.004 || warm.current++ < 4 }) // drawn unseen at first, so it is ready when it is needed
  return <group ref={ref}><mesh geometry={geo} material={mat} frustumCulled={false} /></group>
}
/** The digit on show, placed among the five known digits the network finds most similar. */
function You({ s, d, atlas }: { s: Stage; d: Digits; atlas: Atlas }) {
  const near = useMemo(() => nearest(atlas, d.tr.h2), [atlas, d.tr]), g = useRef<Group>(null), mat = useRef<SpriteMaterial>(null), now = useRef(new Vector3()), warm = useRef(0), lines = useMemo(() => { const q = new BufferGeometry(); q.setAttribute('position', new BufferAttribute(new Float32Array(30), 3)); return q }, []), lm = useRef<{ opacity: number }>(null)
  const goal = useMemo(() => { const v = new Vector3(); let w = 0; near.forEach(([e, i]) => { const k = 1 / (e + 1e-3); v.addScaledVector(new Vector3(...G.pos.slice(i * 3, i * 3 + 3)), k); w += k }); v.divideScalar(w).multiplyScalar(GSCALE); s.you = Math.atan2(v.x, v.z); return v.addScaledVector(v.clone().normalize(), 0.7) }, [near, s])
  const map = useMemo(() => { const c = document.createElement('canvas'); c.width = c.height = 224; const q = c.getContext('2d')!, m = document.createElement('canvas'); m.width = m.height = 14; const im = new ImageData(14, 14); d.input.forEach((v, i) => { im.data.set([255, 214, 90, v * 255], i * 4) }); m.getContext('2d')!.putImageData(im, 0, 0); q.fillStyle = 'rgb(0 44 54 / .88)'; q.beginPath(); q.arc(112, 112, 104, 0, 7); q.fill(); q.lineWidth = 9; q.strokeStyle = '#FFD24A'; q.stroke(); q.drawImage(m, 42, 42, 140, 140); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t }, [d.input])
  useEffect(() => () => map.dispose(), [map]); useEffect(() => () => lines.dispose(), [lines])
  useFrame((_, dt) => {
    if (!g.current || !mat.current || !lm.current) return
    g.current.visible = (s.tiles > 0.02 && !d.empty) || warm.current++ < 4; g.current.rotation.y = s.rc; now.current.lerp(goal, 1 - Math.exp(-3.5 * Math.min(dt, 0.05))); g.current.children[0].position.copy(now.current); mat.current.opacity = s.tiles; lm.current.opacity = s.tiles * 0.9
    const a = lines.getAttribute('position') as BufferAttribute; near.forEach(([, i], k) => { a.setXYZ(k * 2, now.current.x, now.current.y, now.current.z); a.setXYZ(k * 2 + 1, G.pos[i * 3] * GSCALE, G.pos[i * 3 + 1] * GSCALE, G.pos[i * 3 + 2] * GSCALE) }); a.needsUpdate = true
  })
  return <group ref={g} visible={false}><sprite scale={0.95} renderOrder={3}><spriteMaterial ref={mat} map={map} transparent depthTest={false} depthWrite={false} toneMapped={false} /></sprite><lineSegments geometry={lines} frustumCulled={false} renderOrder={2}><lineBasicMaterial ref={lm as never} color={SUN} transparent depthWrite={false} depthTest={false} blending={AdditiveBlending} toneMapped={false} /></lineSegments></group>
}

type Shot = [number, V3, V3]
const WIDE: Shot[] = [[0, [0, 0.3, 15], [0, 0, 0]], [0.2, [-3.4, 1.6, 10.4], [-2.6, 1.2, 0]], [0.4, [1.2, 2.4, 11.4], [1.2, 1.5, 0]], [0.6, [6.2, 1.8, 11.4], [3.4, 1.55, 0]], [0.82, [1.4, 1.6, 15.5], [0, 1.3, 0]], [1, [-0.6, 2.4, 18.4], [0, 1.75, 0]]]
const NARROW: Shot[] = [[0, [0, 0.2, 16.5], [0, 0, 0]], [0.2, [-3.4, 1.4, 14.5], [-3.6, 0.9, 0]], [0.4, [0.6, 1.8, 14], [0.8, 0.8, 0]], [0.6, [6.4, 1.2, 14], [5.1, 0.5, 0]], [0.82, [1, 1.4, 20], [0, 1, 0]], [1, [-0.4, 1.8, 24], [0, 1.4, 0]]]
/** Scrolling carries the camera from the brain, along the network, and into the galaxy. */
function Flight({ p, s, label, children }: { p: MotionValue<number>; s: Stage; label: (i: number, x: number, y: number) => void; children: React.ReactNode }) {
  const g = useRef<Group>(null), { width, height } = useThree((q) => q.size), cam = useThree((q) => q.camera) as PerspectiveCamera, el = useThree((q) => q.gl.domElement), look = useRef(new Vector3()), lean = useRef([0, 0]), first = useRef(true), tall = width / height < 0.9
  useEffect(() => {
    let x0 = 0, y0 = 0, moved = 0; const v = new Vector3()
    const ndc = (e: PointerEvent) => { const r = el.getBoundingClientRect(); s.mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); s.touch = e.clientY > r.top && e.clientY < r.bottom ? 1 : 0; lean.current = [e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5] }
    const free = () => s.net.current < 0.4
    const down = (e: PointerEvent) => { ndc(e); if (!free()) return; s.held = 1; x0 = e.clientX; y0 = e.clientY; moved = 0; if (e.pointerType === 'mouse') el.style.cursor = 'grabbing' }
    const move = (e: PointerEvent) => { ndc(e); if (!s.held) { if (e.target === el && free()) el.style.cursor = 'grab'; return } const dx = e.clientX - x0; moved += Math.abs(dx) + Math.abs(e.clientY - y0); s.vel = dx * 0.006; s.spin += dx * 0.006; x0 = e.clientX; y0 = e.clientY }
    const up = (e: PointerEvent) => {
      if (!s.held) return; s.held = 0; el.style.cursor = free() ? 'grab' : ''; if (e.pointerType !== 'mouse') s.touch = 0
      if (moved < 6 && s.m1 < 0.3) { // a press sends a wave out from the spot that was touched
        v.set(s.mouse.x, s.mouse.y, 0.5).unproject(cam).sub(cam.position).normalize(); const c = tall ? [0, 0.75, 2] : [3.2, -0.05, 3.6], t = -cam.position.z / v.z, a = -(s.spin + BASE); const x = (cam.position.x + v.x * t - c[0]) / c[2], y = (cam.position.y + v.y * t - c[1]) / c[2], z = 0.4
        s.at.set(x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)); s.hit = 0
      }
    }
    el.addEventListener('pointerdown', down); addEventListener('pointermove', move, { passive: true }); addEventListener('pointerup', up); addEventListener('pointercancel', up)
    return () => { el.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up) }
  }, [el, cam, s, tall])
  const tmp = useMemo(() => new Vector3(), [])
  useFrame(({ clock }, raw) => {
    const dt = Math.min(raw, 0.05), S = tall ? NARROW : WIDE; s.p = first.current ? p.get() : MathUtils.damp(s.p, MathUtils.clamp(p.get(), 0, 1), 7, dt)
    const q = s.p; s.m1 = ramp(0.04, 0.17, q); s.m2 = ramp(0.64, 0.82, q); s.net.current = ramp(0.12, 0.18, q) * (1 - ramp(0.63, 0.68, q)); s.tiles = ramp(0.78, 0.87, q)
    const flow = s.spin * 0.7 + clock.elapsedTime * 0.035; if (s.m2 < 0.5) s.rc0 = 0.45 - s.you - flow; s.rc = s.rc0 + flow // the visitor's digit starts at the front
    if (!s.held) { s.spin += s.vel; s.vel *= Math.exp(-2.6 * dt); if (s.m1 > 0.02 && s.m2 < 0.02) s.spin = MathUtils.damp(s.spin, 0, 3, dt) }
    let i = 0; while (i < S.length - 2 && q > S[i + 1][0]) i++
    const f = MathUtils.clamp((q - S[i][0]) / (S[i + 1][0] - S[i][0]), 0, 1), e = f * f * (3 - 2 * f), back = tall ? 1 : Math.max(1, 1.55 / (width / height))
    cam.position.set(MathUtils.lerp(S[i][1][0], S[i + 1][1][0], e), MathUtils.lerp(S[i][1][1], S[i + 1][1][1], e), MathUtils.lerp(S[i][1][2], S[i + 1][1][2], e) * back)
    look.current.set(MathUtils.lerp(S[i][2][0], S[i + 1][2][0], e), MathUtils.lerp(S[i][2][1], S[i + 1][2][1], e), 0); cam.lookAt(look.current); first.current = false
    const o = g.current; if (!o) return
    o.rotation.y = MathUtils.damp(o.rotation.y, Math.sin(clock.elapsedTime * 0.3) * 0.05 + lean.current[0] * 0.2, 4, dt); o.rotation.x = MathUtils.damp(o.rotation.x, lean.current[1] * 0.1, 4, dt); o.position.y = Math.sin(clock.elapsedTime * 0.7) * 0.06
    // the digit nearest to the pointer, while the galaxy is on show
    let hot = -1, bx = 0, by = 0
    if (s.tiles > 0.6 && s.touch && !s.held) {
      const a = s.rc, c = Math.cos(a), n = Math.sin(a); let best = 0.0045
      for (let k = 0; k < G.n; k++) { const x = G.pos[k * 3] * GSCALE, z = G.pos[k * 3 + 2] * GSCALE; tmp.set(x * c + z * n, G.pos[k * 3 + 1] * GSCALE, -x * n + z * c).applyMatrix4(o.matrixWorld); const depth = cam.position.z - tmp.z; if (depth < 2) continue; tmp.project(cam); const e2 = ((tmp.x - s.mouse.x) * width / height) ** 2 + (tmp.y - s.mouse.y) ** 2 + depth * 0.00008; if (e2 < best) { best = e2; hot = k; bx = tmp.x; by = tmp.y } }
    }
    s.hot = hot; label(hot, ((bx + 1) / 2) * width, ((1 - by) / 2) * height)
  }, -1)
  return <group ref={g}>{children}</group>
}
export default function Hero3D({ d, p, seen }: { d: Digits; p: MotionValue<number>; seen: boolean }) {
  const [ready, setReady] = useState(false), [atlas, setAtlas] = useState<Atlas | null>(null), touch = useMedia('(pointer: coarse)'), [hot, setHot] = useState(-1), tag = useRef<HTMLDivElement>(null), net = useRef(0), last = useRef(-1)
  const s = useMemo<Stage>(() => ({ p: 0, m1: 0, m2: 0, net, tiles: 0, spin: 0, vel: 0, mouse: new Vector2(9, 9), touch: 0, held: 0, hit: 99, at: new Vector3(), hot: -1, rc: 0, rc0: 0, you: 0 }), [])
  useEffect(() => { let on = true; loadAtlas().then((a) => on && setAtlas(a)); return () => { on = false } }, [])
  const label = useMemo(() => (i: number, x: number, y: number) => { if (i !== last.current) { last.current = i; setHot(i) } if (tag.current && i >= 0) tag.current.style.transform = `translate(${x}px, ${y}px)` }, [])
  const ok = hot >= 0 && G.label[hot] === G.pred[hot]
  return <div className={'hero-3d' + (ready ? ' ready' : '')} role="img" aria-label={`A brain made of points. Scrolling turns it into a trained neural network reading a handwritten digit${d.empty ? '' : `, which it reads as ${d.ans}`}, and then into a map of 1,000 digits.`}>
    {atlas && <Canvas flat frameloop={seen ? 'always' : 'never'} dpr={[1, touch ? 1.5 : 1.75]} camera={{ position: WIDE[0][1], fov: 34, near: 0.1, far: 80 }} gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }} onCreated={() => requestAnimationFrame(() => setReady(true))}><Pace max={touch ? 1.5 : 1.75} /><Studio /><Flight p={p} s={s} label={label}>
      <Net d={d} on={net} /><Cloud s={s} d={d} atlas={atlas} count={touch ? 46000 : 150000} /><Tiles s={s} atlas={atlas} /><You s={s} d={d} atlas={atlas} />
    </Flight></Canvas>}
    <div ref={tag} className={'tag3d' + (hot >= 0 ? ' on' : '')} aria-hidden>{hot >= 0 && <span>{ok ? <>Read as <b>{G.pred[hot]}</b>, {G.sure[hot]}% sure</> : <>This is a {G.label[hot]}. Read as <b>{G.pred[hot]}</b></>}</span>}</div>
  </div>
}
