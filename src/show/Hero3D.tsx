import { Orbits } from './detail'
import { Warm } from './studio'
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Group, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, MathUtils, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Points, SpriteMaterial, SRGBColorSpace, Texture, Vector2, Vector3 } from 'three'
import type { MotionValue } from 'motion/react'
import type { Digits } from '../ui/useDigits'
import { useMedia } from '../ui/hooks'
import { Pace } from '../worlds/stage'
import { Many, Studio, Wires, type Item, type V3 } from './kit'
import { CELL, GX, n1, n2, out, OUT, routeFor, TURN } from './digitnet'
import { cloudGeometry, cloudMaterial, tilesMaterial } from './cloud'
import { G, GSCALE, loadAtlas, nearest, type Atlas } from './galaxy'

const SUN = '#FFD24A', SKY = '#5CC8FF', CORAL = '#FF9A4D'
const ramp = (a: number, b: number, v: number) => MathUtils.smoothstep(v, a, b)
const UP = new Vector3(0, 1, 0)
const BASE = -0.5 // the brain's resting angle, front toward the viewer's right
/** What the scene shows at each point of the scroll, plus the pointer. One object, changed in place every frame. */
interface Stage { p: number; m1: number; m2: number; /** The squares, then each group of balls, how far the votes have travelled (0 to 3), the lines, and the written numbers: all set by the scroll. */ net: RefObject<number>; g1: RefObject<number>; g2: RefObject<number>; g3: RefObject<number>; bar: RefObject<number>; front: RefObject<number>; lines: RefObject<number>; nums: RefObject<number>; tiles: number; spin: number; vel: number; mouse: Vector2; touch: number; held: number; hit: number; at: Vector3; hot: number; /** Turn of the galaxy, and the direction of the visitor's own digit in it. */ rc: number; rc0: number; you: number }

function Numeral({ n, on, alpha }: { n: number; on: boolean; alpha: RefObject<number> }) {
  const mat = useRef<SpriteMaterial>(null); useFrame(() => { if (mat.current) mat.current.opacity = alpha.current })
  const t = useMemo(() => { const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d')!; g.font = `600 72px "Onest Variable", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = on ? SUN : '#FFFFFF'; g.fillText(String(n), 48, 52); const x = new CanvasTexture(c); x.colorSpace = SRGBColorSpace; return x }, [n, on])
  useEffect(() => () => t.dispose(), [t])
  return <sprite position={[OUT + 0.55, out(n)[1], 0]} scale={on ? 0.5 : 0.36}><spriteMaterial ref={mat} map={t} transparent depthWrite={false} toneMapped={false} /></sprite>
}
/** What the computer gets: the number behind every square, written on it. */
function Values({ input, alpha }: { input: Float32Array; alpha: RefObject<number> }) {
  const mat = useRef<MeshBasicMaterial>(null), mesh = useRef<Mesh>(null), warm = useRef(0), t = useMemo(() => { const c = document.createElement('canvas'); c.width = c.height = 1120; const x = new CanvasTexture(c); x.colorSpace = SRGBColorSpace; x.anisotropy = 4; return x }, [])
  useEffect(() => { const g = (t.image as HTMLCanvasElement).getContext('2d')!; g.clearRect(0, 0, 1120, 1120); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 30px "Geist Mono Variable", monospace'; input.forEach((v, i) => { g.fillStyle = v > 0.04 ? '#06343C' : 'rgb(215 250 247 / .75)'; g.fillText(v > 0.04 ? (v > 0.95 ? '1' : v.toFixed(1).slice(1)) : '0', (i % 14) * 80 + 40, Math.floor(i / 14) * 80 + 42) }); t.needsUpdate = true }, [input, t])
  useEffect(() => () => t.dispose(), [t]); useFrame(() => { if (mat.current && mesh.current) { mat.current.opacity = alpha.current; mesh.current.visible = alpha.current > 0.01 || warm.current++ < 4 } })
  return <mesh ref={mesh} position={[0, 0, 0.09]} renderOrder={2}><planeGeometry args={[CELL * 14, CELL * 14]} /><meshBasicMaterial ref={mat} map={t} transparent depthTest={false} depthWrite={false} toneMapped={false} /></mesh>
}
function Net({ d, s, known }: { d: Digits; s: Stage; /** The votes have arrived, so the winner may light up. */ known: boolean }) {
  const { tr } = d, empty = d.empty || !known, on = s.net, { wires, on1, on2 } = useMemo(() => routeFor(tr), [tr]), drawing = useRef(false), gl = useThree((q) => q.gl)
  const px = useMemo(() => Array.from({ length: 196 }, (_, i): Item => { const v = tr.input[i], w = v > 0.04 ? 0.285 : 0.25; return { p: [((i % 14) - 6.5) * CELL, (6.5 - Math.floor(i / 14)) * CELL, v * 0.08], s: [w, w, 0.08 + v * 0.16], c: v > 0.04 ? (v > 0.45 ? '#F4FFFC' : '#A9E4DE') : '#14646B' } }), [tr])
  const [mid1, mid2] = useMemo(() => { const f = (a: Float32Array, at: (i: number) => V3, used: Set<number>, hot: string) => { const M = Math.max(1e-6, ...a); return Array.from(a, (v, i): Item => { const r = used.has(i) ? 0.17 + 0.07 * (v / M) : 0.11; return { p: at(i), s: [r, r, r], c: used.has(i) ? hot : '#2A7F84' } }) }; return [f(tr.h1, n1, on1, '#5CC8FF'), f(tr.h2, n2, on2, '#FF6E9C')] }, [tr, on1, on2])
  const M = Math.max(...tr.probs), ends = useMemo(() => Array.from(tr.probs, (v, i): Item => { const r = !empty && v === M ? 0.27 : 0.14; return { p: out(i), s: [r, r, r], c: !empty && v === M ? SUN : '#8CCFCD' } }), [tr, empty, M])
  const bars = useMemo(() => Array.from(tr.probs, (v, i): Item => { const L = d.empty ? 0.02 : 0.02 + v * 1.5; return { p: [OUT + 0.95 + L / 2, out(i)[1], 0], s: [L, 0.16, 0.13], c: v === M ? SUN : '#C9EFEA' } }), [tr, d.empty, M])
  const { ink: put } = d, ink = (e: ThreeEvent<PointerEvent>, fresh: boolean) => { if (!e.uv || on.current < 0.5) return; e.stopPropagation(); put(e.uv.x * 15 - 0.5, (1 - e.uv.y) * 15 - 0.5, fresh) }
  useEffect(() => {
    const el = gl.domElement, move = (e: TouchEvent) => { if (drawing.current) e.preventDefault() }, up = () => { if (drawing.current) d.lift(); drawing.current = false }
    el.addEventListener('touchmove', move, { passive: false }); addEventListener('pointerup', up); addEventListener('pointercancel', up)
    return () => { el.removeEventListener('touchmove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up) }
  })
  return <>
    <group position={[GX, 0, 0]} rotation={[0, TURN, 0]}><Many items={px} shape="box" speed={9} grow={on} /><Values input={tr.input} alpha={s.nums} />
      <mesh position={[0, 0, 0.12]} onPointerDown={(e) => { if (on.current < 0.5) return; drawing.current = true; ink(e, true) }} onPointerMove={(e) => { if (drawing.current) ink(e, false) }} onPointerOver={() => { if (on.current > 0.5) gl.domElement.style.cursor = 'crosshair' }} onPointerOut={() => { gl.domElement.style.cursor = '' }}><planeGeometry args={[CELL * 15, CELL * 15]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh></group>
    <Wires wires={wires} pos={SKY} neg={CORAL} layers={3} show={s.front} alpha={s.lines} speed={0.22} thick={1.25} />
    <Many grow={s.g1} items={mid1} speed={9} /><Many grow={s.g2} items={mid2} speed={9} /><Many grow={s.g3} items={ends} speed={9} /><Many grow={s.bar} items={bars} shape="box" speed={9} />
    {ends.map((_, i) => <Numeral key={i} n={i} on={!empty && tr.probs[i] === M} alpha={s.g3} />)}
  </>
}


/** The points themselves: a brain, then the squares of one picture, then the ink of 1,000 digits. */
function Cloud({ s, d, atlas, count }: { s: Stage; d: Digits; atlas: Atlas; count: number }) {
  const first = useRef(d.tr), geo = useMemo(() => cloudGeometry(count, first.current, atlas), [count, atlas]), mat = useMemo(cloudMaterial, []), t0 = useRef(-1), ref = useRef<Points>(null), { height, width } = useThree((q) => q.size), dpr = useThree((q) => q.viewport.dpr)
  useEffect(() => () => geo.dispose(), [geo]); useEffect(() => () => mat.dispose(), [mat])
  useFrame(({ clock, camera }, dt) => {
    const u = mat.uniforms, t = clock.elapsedTime, cam = camera as PerspectiveCamera, tall = width / height < 0.9
    if (t0.current < 0) t0.current = t
    u.uT.value = t; u.uBorn.value = Math.min(1, (t - t0.current) / 2.6); u.uM1.value = s.m1; u.uM2.value = s.m2; u.uNet.value = s.net.current; u.uTiles.value = s.tiles
    u.uPx.value = (height * dpr) / Math.tan((cam.fov * Math.PI) / 360) * (count < 50000 ? 1.35 : 1); u.uAsp.value = width / height; geo.setDrawRange(0, Math.round(count * (s.tiles > 0.98 || (s.net.current > 0.99 && s.m2 < 0.001) ? 1 / 36 : MathUtils.lerp(1, 0.34, Math.min(1, s.m1 * 1.6))))) // fewer points are drawn while they fly, none that cannot be seen
    u.uFocus.value = s.m2 > 0.5 ? cam.position.z : tall ? 15 : 13.2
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
const WIDE: Shot[] = [[0, [0, 0.3, 15], [0, 0, 0]]], HOME: Shot = [0, [0, 0.2, 16.5], [0, 0, 0]], VIEW = 2 * Math.tan((34 * Math.PI) / 360)
/** A camera that shows all of a box in the space between the words above and the buttons below, on any screen. */
function fit(x: number, w: number, h: number, wide: number, turn: number): [V3, V3] {
  const tall = wide < 0.9, a = tall ? 0.36 : 0.36, b = tall ? 0.8 : 0.9, r = Math.max(h / ((b - a) * VIEW), w / (0.92 * wide * VIEW)), y = ((a + b) / 2 - 0.5) * VIEW * r
  return [[x + Math.sin(turn) * r, y + r * 0.05, Math.cos(turn) * r], [x, y, 0]]
}
/** Each step holds still while it is read, and the camera moves between them. */
const shots = (wide: number): Shot[] => wide < 0.9
  ? [HOME, [0.2, ...fit(GX, 4.9, 4.7, wide, -0.2)], [0.35, ...fit(GX, 4.8, 4.6, wide, -0.1)], [0.45, ...fit(-2.7, 7.6, 5, wide, -0.08)], [0.51, ...fit(-2.1, 7.4, 5, wide, 0)], [0.6, ...fit(4.3, 7, 5, wide, 0.06)], [0.76, ...fit(4.6, 6.6, 5, wide, 0.1)], [0.9, ...fit(0, 10.6, 7.4, wide, 0)], [1, ...fit(0, 10, 7, wide, 0)]] // too narrow for all of it, so the camera follows the votes across
  : [WIDE[0], [0.2, ...fit(GX, 4.7, 4.7, wide, -0.2)], [0.35, ...fit(GX, 4.6, 4.6, wide, -0.1)], [0.45, ...fit(0.75, 14, 5, wide, -0.12)], [0.76, ...fit(0.75, 13.8, 4.9, wide, 0.08)], [0.9, ...fit(0, 13, 7.4, wide, 0)], [1, ...fit(0, 12.4, 7, wide, 0)]]
/** Scrolling carries the camera from the brain to one picture, back to see the whole network, and on to 1,000 digits. */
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
  const tmp = useMemo(() => new Vector3(), []), S = useMemo(() => shots(width / height), [width, height])
  useFrame(({ clock }, raw) => {
    const dt = Math.min(raw, 0.05), to = MathUtils.clamp(p.get(), 0, 1); s.p = first.current ? to : MathUtils.damp(s.p, to, 26, dt) // the page already glides, so the picture keeps up with it
    const q = s.p, end = 1 - ramp(0.76, 0.8, q), front = q < 0.45 ? 0 : MathUtils.clamp((q - 0.45) / 0.055, 0, 3)
    s.m1 = ramp(0.04, 0.17, q); s.m2 = ramp(0.77, 0.9, q); s.net.current = ramp(0.14, 0.18, q) * end; s.nums.current = ramp(0.17, 0.21, q) * (1 - ramp(0.34, 0.39, q)); s.tiles = ramp(0.86, 0.93, q)
    const show = ramp(0.36, 0.43, q) * end; s.front.current = front; s.lines.current = end; s.g1.current = show * (0.6 + 0.4 * ramp(0.8, 1.05, front)); s.g2.current = show * (0.6 + 0.4 * ramp(1.8, 2.05, front)); s.g3.current = show * (0.6 + 0.4 * ramp(2.75, 3, front)); s.bar.current = ramp(2.8, 3, front) * end
    const flow = s.spin * 0.7 + clock.elapsedTime * 0.035; if (s.m2 < 0.5) s.rc0 = 0.45 - s.you - flow; s.rc = s.rc0 + flow // the visitor's digit starts at the front
    if (!s.held) { s.spin += s.vel; s.vel *= Math.exp(-2.6 * dt); if (s.m1 > 0.02 && s.m2 < 0.02) s.spin = MathUtils.damp(s.spin, 0, 3, dt) }
    let i = 0; while (i < S.length - 2 && q > S[i + 1][0]) i++
    const f = MathUtils.clamp((q - S[i][0]) / (S[i + 1][0] - S[i][0]), 0, 1), e = f * f * (3 - 2 * f), back = tall ? 1 : Math.max(1, 1.55 / (width / height))
    cam.position.set(MathUtils.lerp(S[i][1][0], S[i + 1][1][0], e), MathUtils.lerp(S[i][1][1], S[i + 1][1][1], e), MathUtils.lerp(S[i][1][2], S[i + 1][1][2], e) * back)
    look.current.set(MathUtils.lerp(S[i][2][0], S[i + 1][2][0], e), MathUtils.lerp(S[i][2][1], S[i + 1][2][1], e), 0); cam.lookAt(look.current); first.current = false
    const o = g.current; if (!o) return
    o.rotation.y = MathUtils.damp(o.rotation.y, Math.sin(clock.elapsedTime * 0.3) * 0.03 + lean.current[0] * 0.12, 4, dt); o.rotation.x = MathUtils.damp(o.rotation.x, lean.current[1] * 0.06, 4, dt); o.position.y = Math.sin(clock.elapsedTime * 0.7) * 0.06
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
/** Rings round the brain. They draw in and go as it starts to come apart. */
function Halo({ s }: { s: Stage }) {
  const g = useRef<Group>(null), tall = useThree((t) => t.size.width < t.size.height * 1.05)
  useFrame(() => { const k = 1 - Math.min(1, s.m1 * 2.5); if (g.current) { g.current.visible = k > 0.01; g.current.scale.setScalar(0.4 + 0.6 * k) } })
  return <group ref={g} position={tall ? [0, 0.75, 0] : [3.2, -0.05, 0]}><Orbits r={tall ? 2 : 3.1} color="#9FF0EE" /></group>
}
export default function Hero3D({ d, p, seen, known }: { d: Digits; p: MotionValue<number>; seen: boolean; known: boolean }) {
  const [ready, setReady] = useState(false), [atlas, setAtlas] = useState<Atlas | null>(null), touch = useMedia('(pointer: coarse)'), [hot, setHot] = useState(-1), tag = useRef<HTMLDivElement>(null), net = useRef(0), g1 = useRef(0), g2 = useRef(0), g3 = useRef(0), bar = useRef(0), front = useRef(0), lines = useRef(0), nums = useRef(0), last = useRef(-1)
  const s = useMemo<Stage>(() => ({ p: 0, m1: 0, m2: 0, net, g1, g2, g3, bar, front, lines, nums, tiles: 0, spin: 0, vel: 0, mouse: new Vector2(9, 9), touch: 0, held: 0, hit: 99, at: new Vector3(), hot: -1, rc: 0, rc0: 0, you: 0 }), [])
  useEffect(() => { let on = true; loadAtlas().then((a) => on && setAtlas(a)); return () => { on = false } }, [])
  const label = useMemo(() => (i: number, x: number, y: number) => { if (i !== last.current) { last.current = i; setHot(i) } if (tag.current && i >= 0) tag.current.style.transform = `translate(${x}px, ${y}px)` }, [])
  const ok = hot >= 0 && G.label[hot] === G.pred[hot]
  return <div className={'hero-3d' + (ready ? ' ready' : '')} role="img" aria-label={`A brain made of points. Scrolling turns it into the squares of a handwritten digit, then a trained neural network reading it${d.empty ? '' : `, which it reads as ${d.ans}`}, and then into a map of 1,000 digits.`}>
    {atlas && <Canvas flat frameloop={ready && seen ? 'always' : 'never'} dpr={[1, 1.5]} camera={{ position: WIDE[0][1], fov: 34, near: 0.1, far: 80 }} gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}><Warm done={() => setReady(true)} /><Pace max={1.5} /><Studio /><Flight p={p} s={s} label={label}>
      <Net d={d} s={s} known={known} /><Cloud s={s} d={d} atlas={atlas} count={touch ? 46000 : 150000} /><Tiles s={s} atlas={atlas} /><You s={s} d={d} atlas={atlas} /><Halo s={s} />
    </Flight></Canvas>}
    <div ref={tag} className={'tag3d' + (hot >= 0 ? ' on' : '')} aria-hidden>{hot >= 0 && <span>{ok ? <>Read as <b>{G.pred[hot]}</b>, {G.sure[hot]}% sure</> : <>This is a {G.label[hot]}. Read as <b>{G.pred[hot]}</b></>}</span>}</div>
  </div>
}
