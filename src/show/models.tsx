import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { BufferAttribute, DoubleSide, Group, Mesh, PlaneGeometry, BufferGeometry, type Texture } from 'three'
import { createNet, dataset, forward, trainEpoch } from '../engine/mlp'
import { gradient, initOpt, optStep, SURFACES } from '../engine/optim'
import { digitCnn, SAMPLES } from '../engine/models'
import { filter3, KERNELS } from '../engine/digits'
import { createQ, greedyPath, runEpisode, WORLDS, type Q } from '../engine/gridworld'
import { rng } from '../engine/rng'
import { lm, PROMPTS } from '../engine/lm'
import { inkRgb, seqRgb, signedRgb } from '../ui/draw'
import { mapTexture } from '../three/maps'
import { sampleScene } from '../labs/FilterLab'
import { Preview } from '../ui/Preview'
import { useReduced } from '../ui/hooks'
import { contours } from '../ui/draw'
import { Many, Stage, Wires, type Item, type V3, type Wire } from './kit'

const WHITE = '#ECEAF8', SUN = '#FFD24A', CORAL = '#FF9A6B', INK = '#23233A'
const every = (ms: number, run = true) => { const [n, set] = useState(0), on = useContext(Awake) && run; useEffect(() => { if (!on) return; const t = setInterval(() => { if (!document.hidden) set((v) => v + 1) }, ms); return () => clearInterval(t) }, [ms, on]); return n }

/** A trained 2-5-4-1 network. A test point circles through the data and every ball shows its real activation. */
const NET = (() => { const d = dataset('moons', 0.12, 150); let n = createNet([2, 5, 4, 1], 'tanh', 4); for (let e = 0; e < 60; e++) n = trainEpoch(n, d, 0.35, 10, 0, e); return n })
function NetworkModel({ back }: { back?: boolean }) {
  const net = useMemo(NET, []), reduced = useReduced(), k = every(900, !reduced), dir = useRef(0)
  const pos = useMemo(() => net.sizes.map((n, l): V3[] => Array.from({ length: n }, (_, i): V3 => { const x = (l - 1.5) * 1.55, a = (i / n) * Math.PI * 2 + l * 0.4, r = n === 1 ? 0 : 0.5 + n * 0.17; return [x, r * Math.cos(a), r * Math.sin(a)] })), [net])
  const act = useMemo(() => forward(net, [0.8 * Math.cos(k * 0.6), 0.6 * Math.sin(k * 0.6)]).a, [net, k])
  const items = useMemo(() => pos.flatMap((ps, l) => ps.map((p, i): Item => { const v = l === 3 ? act[l][i] * 2 - 1 : act[l][i], s = 0.2 + 0.13 * Math.min(1, Math.abs(v)) + (l === 3 ? 0.12 : 0); return { p, s: [s, s, s], c: l === 3 ? SUN : v >= 0 ? WHITE : back ? INK : CORAL } })), [pos, act, back])
  const wires = useMemo(() => net.weights.flatMap((m, l) => m.flatMap((row, j) => row.map((w, i): Wire => ({ a: pos[l][i], b: pos[l + 1][j], v: Math.max(-1, Math.min(1, w / 2.2)), layer: l })))), [net, pos])
  useFrame(({ clock }) => { dir.current = back && Math.floor(clock.elapsedTime / 3.1) % 2 ? 1 : 0 })
  const rings = useRef<Group>(null); useFrame(({ clock }) => rings.current?.children.forEach((c, i) => c.rotation.set(clock.elapsedTime * 0.5 + i, clock.elapsedTime * 0.35 + i * 2, 0)))
  return <><Wires wires={wires} pos={WHITE} neg={back ? INK : CORAL} layers={3} thick={1.3} back={dir} /><Many items={items} speed={4} stagger={0.05} /><group ref={rings}>{items.map((it, i) => <mesh key={i} position={it.p}><torusGeometry args={[it.s[0] * 1.5, 0.008, 6, 64]} /><meshBasicMaterial color={WHITE} transparent opacity={0.55} /></mesh>)}</group></>
}

function terrain(f: (x: number, y: number) => number, r: number, size: number, tall: number, lo: [number, number, number], hi: [number, number, number]) {
  const n = 90, g = new PlaneGeometry(size, size, n, n), p = g.attributes.position, c = new Float32Array(p.count * 3); g.rotateX(-Math.PI / 2)
  let a = Infinity, b = -Infinity; const v = Array.from({ length: p.count }, (_, i) => { const h = f((p.getX(i) / size) * 2 * r, (p.getZ(i) / size) * 2 * r); a = Math.min(a, h); b = Math.max(b, h); return h })
  v.forEach((h, i) => { const t = (h - a) / (b - a); p.setY(i, t * tall); for (let k = 0; k < 3; k++) c[i * 3 + k] = ((lo[k] + (hi[k] - lo[k]) * t) / 255) ** 2.2 })
  g.setAttribute('color', new BufferAttribute(c, 3)); g.computeVertexNormals()
  const y = (h: number) => ((h - a) / (b - a)) * tall, levels = Array.from({ length: 11 }, (_, i) => a + ((i + 0.5) / 11) * (b - a)), k = size / 2 / r
  const lines = new BufferGeometry(); lines.setAttribute('position', new BufferAttribute(new Float32Array(contours(f, r, levels, 70).flatMap((segs, l) => segs.flatMap(([p0, q0, p1, q1]) => [p0 * k, y(levels[l]) + 0.012, q0 * k, p1 * k, y(levels[l]) + 0.012, q1 * k]))), 3))
  return { g, y, lines }
}
/** Momentum at a rate of 0.05 rolling down the rippled bowl: the run described in the lesson. */
function DescentModel() {
  const S = SURFACES[4], { g, y, lines } = useMemo(() => terrain(S.f, S.range, 4.2, 1.7, [14, 58, 168], [128, 200, 255]), [S]), ball = useRef<Mesh>(null)
  const path = useMemo(() => { const out: V3[] = []; let s = initOpt(S.start); for (let i = 0; i < 130; i++) { out.push([(s.p[0] / S.range) * 2.1, y(S.f(...s.p)) + 0.13, (s.p[1] / S.range) * 2.1]); s = optStep('momentum', s, gradient(S.f, s.p), 0.05) } return out }, [S, y])
  const trail = useMemo(() => path.filter((_, i) => i % 3 === 0).map((p, i): Item => ({ p: [p[0], p[1] - 0.08, p[2]], s: [0.035, 0.035, 0.035], c: i % 2 ? '#FFB37A' : '#FF8A4C' })), [path])
  useFrame(({ clock }) => { const t = Math.min(path.length - 1.01, (clock.elapsedTime % 7) * 26), i = Math.floor(t), k = t - i, a = path[i], b = path[i + 1]; ball.current?.position.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k) })
  return <group position={[0, -0.8, 0]}><mesh geometry={g}><meshPhysicalMaterial vertexColors side={DoubleSide} roughness={0.35} clearcoat={0.4} envMapIntensity={0.25} /></mesh><lineSegments geometry={lines}><lineBasicMaterial color="#FFFFFF" transparent opacity={0.55} /></lineSegments><mesh ref={ball}><sphereGeometry args={[0.15, 32, 24]} /><meshPhysicalMaterial color={SUN} roughness={0.2} clearcoat={1} /></mesh><Many items={trail} stagger={0.03} /></group>
}
function WaveModel() {
  const f = useMemo(() => (x: number, y: number) => Math.sin(x) * Math.cos(y), []), { g, y, lines } = useMemo(() => terrain(f, 3, 4.2, 1.5, [14, 58, 168], [128, 200, 255]), [f]), tip = useRef<Group>(null)
  useFrame(({ clock }) => { const a = clock.elapsedTime * 0.5, x = 1.7 * Math.cos(a), z = 1.7 * Math.sin(a * 1.3), gx = Math.cos(x) * Math.cos(z), gz = -Math.sin(x) * Math.sin(z); if (tip.current) { tip.current.position.set(x * 0.7, y(f(x, z)), z * 0.7); tip.current.rotation.set(Math.atan(gz * 0.9), 0, -Math.atan(gx * 0.9)) } })
  return <group position={[0, -0.7, 0]}><mesh geometry={g}><meshPhysicalMaterial vertexColors side={DoubleSide} roughness={0.35} clearcoat={0.4} envMapIntensity={0.25} /></mesh><lineSegments geometry={lines}><lineBasicMaterial color="#FFFFFF" transparent opacity={0.55} /></lineSegments>
    <group ref={tip}><mesh position={[0, 0.03, 0]}><boxGeometry args={[0.8, 0.03, 0.8]} /><meshPhysicalMaterial color={SUN} transparent opacity={0.86} roughness={0.2} /></mesh><mesh position={[0, 0.12, 0]}><sphereGeometry args={[0.1, 24, 18]} /><meshPhysicalMaterial color="#FF7A3D" roughness={0.2} clearcoat={1} /></mesh></group></group>
}

function Sheet({ t, size, position, edge = WHITE }: { t: Texture; size: [number, number]; position?: V3; edge?: string }) {
  useEffect(() => () => t.dispose(), [t])
  return <group position={position}><mesh><boxGeometry args={[size[0] + 0.07, size[1] + 0.07, 0.05]} /><meshPhysicalMaterial color={edge} roughness={0.3} clearcoat={0.6} envMapIntensity={0.3} /></mesh><mesh position={[0, 0, 0.028]}><planeGeometry args={size} /><meshBasicMaterial map={t} toneMapped={false} /></mesh></group>
}
/** A digit and the real maps each stage makes from it. The stages open and close like a book. */
function CnnModel() {
  const k = Math.floor(every(4200, !useReduced())), root = useRef<Group>(null)
  const st = useMemo(() => { const x = SAMPLES[[3, 7, 5, 8, 2][k % 5]][0], t = digitCnn.run(x); return [{ size: 28, maps: [x] }, ...t.stages.filter((s) => s.maps.length > 1)].slice(0, 4).map((s, l) => ({ w: [1.7, 0.74, 0.74, 0.52][l], cols: [1, 2, 2, 4][l], maps: s.maps.slice(0, 16).map((m) => { const M = Math.max(1e-6, ...m); return mapTexture(s.size, s.size, (i) => (l ? seqRgb(m[i] / M) : inkRgb(m[i]))) }) })) }, [k])
  useFrame(({ clock }) => root.current?.children.forEach((c, i) => { c.position.x = (i - 1.5) * (1.12 + 0.18 * Math.sin(clock.elapsedTime * 0.8)) }))
  return <group ref={root}>{st.map((s, l) => <group key={l} rotation={[0, 0.9, 0]}>{s.maps.map((t, i) => { const rows = Math.ceil(s.maps.length / s.cols); return <Sheet key={i} t={t} size={[s.w, s.w]} position={[((i % s.cols) - (s.cols - 1) / 2) * (s.w + 0.14), ((rows - 1) / 2 - Math.floor(i / s.cols)) * (s.w + 0.14), 0]} /> })}</group>)}</group>
}
/** The attention weights of the first sentence in the lab, as a skyline. */
function AttentionModel() {
  const reduced = useReduced(), k = every(3200, !reduced), t = useMemo(() => lm.run(lm.split(PROMPTS[0].text)), []), H = [[0, 3], [1, 0], [0, 1], [1, 2]][k % 4]
  const items = useMemo(() => { const A = t.layers[H[0]].heads[H[1]].weights, n = A.length, g = 3.5 / n, out: Item[] = []; for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { const v = A[i][j], h = 0.06 + v * 1.7; out.push({ p: [(j - n / 2 + 0.5) * g, h / 2, (i - n / 2 + 0.5) * g], s: [g * 0.84, h, g * 0.84], c: v > 0.5 ? SUN : v > 0.12 ? WHITE : '#F3A9C6' }) } return out }, [t, H[0], H[1]]) // eslint-disable-line
  return <group position={[0.2, -0.6, 0]}><mesh position={[0, -0.05, 0]}><boxGeometry args={[3.75, 0.08, 3.75]} /><meshPhysicalMaterial color="#A72A5E" roughness={0.4} /></mesh><Many items={items} shape="box" speed={5} stagger={0.004} /></group>
}
function TransformerModel() {
  const root = useRef<Group>(null)
  const sheets = useMemo(() => { const t = lm.run(lm.split(PROMPTS[0].text)), T = t.tokens.length, heads = (l: number) => mapTexture(T * 4, T, (i) => seqRgb(t.layers[l].heads[Math.floor((i % (T * 4)) / T)].weights[Math.floor(i / (T * 4))][i % T])), num = (a: ArrayLike<number>[], w: number, k: number) => mapTexture(w, T, (i) => signedRgb(a[Math.floor(i / w)][i % w] / k)); return [num(t.layers[0].input, 64, 0.7), heads(0), num(t.layers[0].mlpHidden, 128, 2), heads(1), num(t.layers[1].mlpHidden, 128, 2), num(t.final, 64, 2)] }, [])
  useFrame(({ clock }) => root.current?.children.forEach((c, i) => { c.position.y = (i - 2.5) * (0.42 + 0.2 * Math.sin(clock.elapsedTime * 0.7)); c.rotation.z = 0 }))
  return <group ref={root}>{sheets.map((t, i) => <group key={i} rotation={[-Math.PI / 2, 0, 0]}><Sheet t={t} size={[3.7, 1.9]} edge={i === 1 || i === 3 ? SUN : WHITE} /></group>)}</group>
}
/** A Q-learning agent training for real. Column height is the value it has learned for each square. */
function GridModel() {
  const W = WORLDS[0].world, reduced = useReduced(), k = every(420, !reduced), q = useRef<{ q: Q; r: () => number; n: number }>({ q: createQ(W), r: rng(11), n: 0 }), agent = useRef<Mesh>(null), route = useRef<V3[]>([])
  const items = useMemo(() => {
    const s = q.current; if (s.n > 260) { s.q = createQ(W); s.n = 0 }
    for (let i = 0; i < (reduced ? 200 : 8); i++, s.n++) runEpisode(W, s.q, { alpha: 0.3, gamma: 0.95, epsilon: 0.2, slip: 0 }, s.r)
    const place = (i: number, h: number): V3 => [((i % W.w) - (W.w - 1) / 2) * 0.5, h, (Math.floor(i / W.w) - (W.h - 1) / 2) * 0.5], H = (i: number) => (W.cells[i] === 'pit' ? 0.04 : W.cells[i] === 'goal' ? 1.35 : 0.14 + Math.max(0, ...s.q[i]) * 1.15)
    const g = greedyPath(W, s.q); route.current = g.reached ? g.path.map((i) => place(i, H(i) + 0.16)) : [place(W.cells.indexOf('start'), H(W.cells.indexOf('start')) + 0.16)]
    return W.cells.map((c, i): Item => { const h = H(i), v = Math.max(0, ...s.q[i]); return { p: place(i, h / 2), s: [0.45, h, 0.45], c: c === 'pit' ? '#D9541E' : c === 'goal' ? '#0E8A68' : v > 0.5 ? '#F6F3EA' : v > 0.15 ? '#FFF1CC' : '#FFE08A' } })
  }, [k, W, reduced])
  useFrame(({ clock }) => { const r = route.current, t = (clock.elapsedTime * 3.2) % (r.length + 1.5), i = Math.min(r.length - 1, Math.floor(t)), n = Math.min(r.length - 1, i + 1), f = Math.min(1, t - i), e = f * f * (3 - 2 * f), a = r[i], b = r[n], m = agent.current; if (m && a) m.position.set(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e + (i < n ? Math.sin(f * Math.PI) * 0.22 : 0), a[2] + (b[2] - a[2]) * e) })
  return <group position={[0, -0.55, 0]}><Many items={items} shape="box" gloss={0.35} /><mesh ref={agent}><sphereGeometry args={[0.15, 32, 24]} /><meshPhysicalMaterial color="#5B52DC" roughness={0.15} clearcoat={1} /></mesh></group>
}
/** A 3 by 3 filter sliding over a picture, with its real output building up behind it. */
function FilterModel() {
  const s = useMemo(sampleScene, []), out = useMemo(() => filter3(s.data, s.w, s.h, KERNELS[1].k), [s]), k = useRef<Group>(null)
  const [a, b] = useMemo(() => [mapTexture(s.w, s.h, (i) => { const v = s.data[i] * 255; return [v, v, v] }), mapTexture(s.w, s.h, (i) => signedRgb(out[i] * 1.1))], [s, out]), size: [number, number] = [2.9, (2.9 * s.h) / s.w]
  const K = KERNELS[1].k, tiles = useMemo(() => K.map((v, i): Item => ({ p: [((i % 3) - 1) * 0.25, (1 - Math.floor(i / 3)) * 0.25, 0], s: [0.23, 0.23, 0.12], c: v > 0 ? '#4FA3FF' : v < 0 ? '#FF8A4C' : WHITE })), [K])
  useFrame(({ clock }) => { const t = clock.elapsedTime * 0.45, row = Math.floor(t) % 4, f = t % 1, x = Math.floor(t) % 2 ? 1 - f : f; k.current?.position.set((x - 0.5) * (size[0] - 0.8), (0.5 - (row + 0.5) / 4) * (size[1] - 0.4), 0.95) })
  return <group rotation={[0, 0.35, 0]}><group position={[0.25, 0, 0.45]}><Sheet t={a} size={size} /></group><group position={[-0.15, 0, -0.9]}><group position={[0.9, 0.5, 0]}><Sheet t={b} size={size} /></group></group><group ref={k} position={[0, 0, 0.95]}><Many items={tiles} shape="box" /></group></group>
}

export const CAM: Record<string, V3> = { 'neural-network': [1.6, 1.7, 7.2], backpropagation: [1.6, 1.7, 7.2], 'gradient-descent': [3.2, 3.9, 6.2], surfaces: [3.2, 3.7, 6.2], cnn: [0.8, 1.5, 8], attention: [3.6, 4.3, 5.4], transformer: [3.2, 2.9, 6.8], 'reinforcement-learning': [2.6, 4.2, 5.6], filters: [1.4, 0.9, 7.4] }
/** Only the model on show keeps recalculating. */
export const Awake = createContext(true)
const KINDS: Record<string, () => ReactNode> = { 'neural-network': () => <NetworkModel />, backpropagation: () => <NetworkModel back />, 'gradient-descent': () => <DescentModel />, surfaces: () => <WaveModel />, cnn: () => <CnnModel />, attention: () => <AttentionModel />, transformer: () => <TransformerModel />, 'reinforcement-learning': () => <GridModel />, filters: () => <FilterModel /> }
export const Shape = ({ id }: { id: string }) => <>{KINDS[id]?.()}</>
/** The display model for a lab. Everything it shows is computed by the same code as the lab. */
export default function Model({ id, side }: { id: string; side?: boolean }) {
  return <Stage camera={CAM[id]} turn={0.3} side={side} fallback={<div className="thumb"><Preview id={id} /></div>}><Shape id={id} /></Stage>
}
