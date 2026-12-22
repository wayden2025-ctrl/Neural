import { useMemo, useRef } from 'react'
import { Line } from '@react-three/drei'
import type { CnnTrace } from '../engine/digits'
import type { MapSel } from '../labs/CnnLab'
import { Blocks } from './Blocks'
import { Scene } from './Scene'
import { Label } from './Label'
import { Refresh } from './Network3D'

type V3 = [number, number, number]
const X = [-7, -4, -1, 2.3, 5.2], S = [2.6, 1.3, 1.05, 0.82, 0.6], K = [0, 5, 2, 5, 2], COLS = [1, 2, 2, 4, 4]
/** Maps are planes facing back down the x axis; data flows along x, and lines mark the patch a unit reads. */
export default function Cnn3D({ tr, sel, onSel }: { tr: CnnTrace; sel: MapSel; onSel: (s: MapSel) => void }) {
  const at = (st: number, m: number): V3 => { const c = COLS[st], r = tr.stages[st].maps.length / c, g = S[st] + 0.14; return [X[st], ((r - 1) / 2 - Math.floor(m / c)) * g, ((m % c) - (c - 1) / 2) * g] }
  const [spots, v] = useMemo(() => {
    const P: number[] = [], V: number[] = []; tr.stages.forEach((s, st) => { const top = Math.max(1e-6, ...s.maps.map((a) => a.reduce((p, c) => Math.max(p, c), 0))), c = S[st] / s.size; s.maps.forEach((a, m) => { const [x, y, z] = at(st, m); a.forEach((q, i) => { P.push(x, y + S[st] / 2 - (Math.floor(i / s.size) + 0.5) * c, z - S[st] / 2 + ((i % s.size) + 0.5) * c, c, c); V.push(Math.max(0, q / top)) }) }) })
    return [new Float32Array(P), new Float32Array(V)]
  }, [tr]) // eslint-disable-line react-hooks/exhaustive-deps
  const still = useRef(spots), field = useMemo(() => {
    if (!sel.stage) return null
    const a = tr.stages[sel.stage], prev = tr.stages[sel.stage - 1], map = a.maps[sel.map], hot = map.indexOf(Math.max(...map)), r = Math.floor(hot / a.size), c = hot % a.size, k = K[sel.stage], str = k === 2 ? 2 : 1
    const pt = (st: number, m: number, row: number, col: number): V3 => { const p = at(st, m), n = tr.stages[st].size; return [p[0], p[1] + S[st] * (0.5 - row / n), p[2] + S[st] * (col / n - 0.5)] }
    const srcs = sel.stage === 3 ? prev.maps.map((_, i) => i) : [sel.stage === 1 ? 0 : sel.map], tip = pt(sel.stage, sel.map, r + 0.5, c + 0.5)
    return { tip, boxes: srcs.map((m) => [[0, 0], [0, k], [k, k], [k, 0]].map(([i, j]) => pt(sel.stage - 1, m, r * str + i, c * str + j))) }
  }, [tr, sel]) // eslint-disable-line react-hooks/exhaustive-deps
  const max = Math.max(...tr.probs)
  return (
    <Scene label="Convolutional network" camera={[-22, 10, 34]} target={[0.4, -0.35, 0]} fov={14} aspect={1.65} minDistance={12} maxDistance={64} height={500}>
      <Refresh on={[tr, sel]} /><Blocks at={still.current} v={v} tall={0.5} face="front" colors={['#0B4A40', '#2FD39A', '#F4FFB0']} />
      {tr.stages.map((s, st) => <group key={s.id}>
        {s.maps.map((_, m) => { const on = sel.stage === st && sel.map === m, h = S[st] / 2; return <group key={m} position={at(st, m)}>
          <mesh rotation={[0, -Math.PI / 2, 0]} scale={[1, 1, 1]} onClick={(e) => { e.stopPropagation(); if (e.delta <= 4) onSel({ stage: st, map: m }) }}><planeGeometry args={[S[st], S[st]]} /><meshBasicMaterial color="#021C1A" transparent opacity={0.55} side={2} depthWrite={false} /></mesh>
          <Line points={[[0, -h, -h], [0, h, -h], [0, h, h], [0, -h, h], [0, -h, -h]]} color={on ? '#FFE07A' : '#7FE8C4'} transparent opacity={on ? 1 : 0.4} lineWidth={on ? 3.5 : 1} />
        </group> })}
        <Label minor={sel.stage !== st} at={[X[st], -3.05, 0]} on={sel.stage === st} sub={`${s.maps.length} \u00d7 ${s.size} \u00d7 ${s.size}`} onClick={() => onSel({ stage: st, map: 0 })}>{s.name}</Label>
      </group>)}
      {field?.boxes.map((b, i) => <group key={i}><Line points={[...b, b[0]]} color={'#FF9A4A'} lineWidth={2} />{b.map((c, j) => <Line key={j} points={[c, field.tip]} color={'#FF9A4A'} lineWidth={1} transparent opacity={field.boxes.length > 1 ? 0.3 : 0.8} />)}</group>)}
      {tr.probs.map((p, i) => <group key={i} position={[7.4, 2.25 - i * 0.5, 0]}><mesh scale={[0.05 + p * 1.1, 1, 1]} position={[(0.05 + p * 1.1) / 2, 0, 0]}><boxGeometry args={[1, 0.26, 0.26]} /><meshStandardMaterial color={p === max ? '#FFD23F' : '#4FA08C'} /></mesh><Label minor={p !== max} at={[-0.25, 0, 0]} on={p === max}>{i}</Label></group>)}
    </Scene>
  )
}
