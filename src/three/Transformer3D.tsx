import { useMemo, useRef } from 'react'
import type { Group } from 'three'
import { useFrame } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import type { TfTrace } from '../engine/transformer'
import { PARTS } from '../labs/TransformerLab'
import { useReduced } from '../ui/hooks'
import { Blocks } from './Blocks'
import { Scene } from './Scene'
import { Label } from './Label'
import { Refresh } from './Network3D'

const W = 9.5, D = 2.2, SQ = 2.2
/** Blocks for one table of numbers: rows are words, columns are the numbers kept for each word. */
const table = (m: ArrayLike<number>[], width: number, x0: number, s: number) => { const T = m.length, K = m[0].length, at = new Float32Array(T * K * 5), v = new Float32Array(T * K); for (let i = 0; i < T; i++) for (let k = 0; k < K; k++) { const q = i * K + k; at.set([x0 + ((k + 0.5) / K - 0.5) * width, 0, ((i + 0.5) / T - 0.5) * D, width / K, D / T], q * 5); v[q] = Math.max(-1, Math.min(1, m[i][k] / s)) } return { at, v } }
const join = (ts: ReturnType<typeof table>[]) => { const n = ts.reduce((a, t) => a + t.v.length, 0), at = new Float32Array(n * 5), v = new Float32Array(n); let o = 0; for (const t of ts) { at.set(t.at, o * 5); v.set(t.v, o); o += t.v.length } return { at, v } }
export default function Transformer3D({ tr, ex, sel, onSel }: { tr: TfTrace; ex: number; sel: string; onSel: (id: string) => void }) {
  const data = useMemo(() => {
    const heads = (l: number) => join(tr.layers[l].heads.map((h, k) => table(h.weights, SQ, (k - 1.5) * (SQ + 0.16), 1))), row = (m: ArrayLike<number>[], s: number) => table(m, W, 0, s)
    return { emb: row(tr.layers[0].input, 0.7), a0: heads(0), r0: row(tr.layers[0].afterAttn, 1.5), m0: row(tr.layers[0].mlpHidden, 2), o0: row(tr.layers[0].output, 2), a1: heads(1), m1: row(tr.layers[1].mlpHidden, 2), o1: row(tr.layers[1].output, 4), out: row(tr.logits, 12) } as Record<string, ReturnType<typeof table>>
  }, [tr])
  return (
    <Scene label="Exploded transformer" height={640} camera={[-6.4, 8, 15]} target={[1.2, 0, 0]} maxDistance={26}>
      <Refresh on={[tr, ex, sel]} />
      <Stack ex={ex}>{PARTS.map((p) => {
        const on = p.id === sel, heads = p.id === 'a0' || p.id === 'a1'
        return <group key={p.id}>
          <Blocks at={data[p.id].at} v={data[p.id].v} tall={0.1 + 0.42 * ex} signed={!heads} colors={heads ? ['#3B1A52', '#C2559B', '#FFE1A8'] : ['#FF8A40', '#3A2560', '#5CB8FF']} />
          {(heads ? [-1.5, -0.5, 0.5, 1.5].map((k) => [k * (SQ + 0.16), SQ]) : [[0, W]]).map(([x, w], k) => <group key={k} position={[x, 0, 0]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} onClick={(e) => { e.stopPropagation(); if (e.delta <= 4) onSel(p.id) }}><planeGeometry args={[w, D]} /><meshBasicMaterial color={on ? '#7A5BD8' : '#1A0B2C'} transparent opacity={on ? 0.75 : 0.5} side={2} depthWrite={false} /></mesh>
            <Line points={[[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([a, b]) => [(a * w) / 2, 0.005, (b * D) / 2] as [number, number, number])} color={on ? '#FFE07A' : '#C9B8FF'} lineWidth={on ? 3.5 : 1} transparent opacity={on ? 1 : 0.45} />
          </group>)}
          <Label minor={!on} at={[5.05, 0, 0.6]} side="right" on={on} onClick={() => onSel(p.id)}>{p.name}</Label>
        </group>
      })}</Stack>
    </Scene>
  )
}
/** Eases sheet spacing toward the slider value. */
function Stack({ ex, children }: { ex: number; children: React.ReactNode[] }) {
  const ref = useRef<Group>(null), cur = useRef(ex), reduced = useReduced(), n = children.length
  const place = () => ref.current?.children.forEach((c, i) => { c.position.y = (i - (n - 1) / 2) * (0.14 + 0.78 * cur.current) })
  useFrame(({ invalidate }, dt) => {
    const d = ex - cur.current
    cur.current = reduced || Math.abs(d) < 0.002 ? ex : cur.current + d * Math.min(1, dt * 9)
    place(); if (cur.current !== ex) invalidate()
  })
  return <group ref={ref}>{children}</group>
}
