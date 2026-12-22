import { useMemo } from 'react'
import { Line } from '@react-three/drei'
import type { Surface, Vec2 } from '../engine/optim'
import { Scene } from './Scene'
import { frame, SurfaceMesh } from './SurfaceMesh'
import { Refresh } from './Network3D'

type V3 = [number, number, number]
/** The lab's line colors, brightened for the dark stage. */
const LIGHT: Record<string, string> = { '#635BDB': '#FFE07A', '#3986E8': '#FFFFFF' }
export default function Landscape3D({ surface, paths, grad, onPick }: { surface: Surface; paths: { pts: Vec2[]; color: string }[]; grad: Vec2; onPick: (x: number, y: number) => void }) {
  const fr = useMemo(() => frame(surface.f, surface.range), [surface])
  const to = ([x, y]: Vec2): V3 => { const k = (v: number) => Math.max(-surface.range, Math.min(surface.range, v)); return [k(x) * fr.s, fr.toY(surface.f(k(x), k(y))) + 0.05, k(y) * fr.s] }
  const head = to(paths[0].pts.at(-1)!), n = Math.hypot(...grad)
  const tip: V3 | null = n > 1e-3 ? to([paths[0].pts.at(-1)![0] - (grad[0] / n) * surface.range * 0.22, paths[0].pts.at(-1)![1] - (grad[1] / n) * surface.range * 0.22]) : null
  return (
    <Scene label={`Loss landscape: ${surface.name}`} camera={[5.9, 5.9, 7.7]} target={[0, -0.2, 0]} height={500} alive>
      <Refresh on={[paths, grad]} />
      <SurfaceMesh f={surface.f} fr={fr} onPick={onPick} cursor={[head[0], head[2]]} />
      {paths.map(({ pts, color }) => ({ pts, color: LIGHT[color] ?? color })).map((p, i) => <group key={i}>
        {p.pts.length > 1 && <Line points={p.pts.map(to)} color={p.color} lineWidth={4.5} />}
        <mesh position={to(p.pts.at(-1)!)}><sphereGeometry args={[0.13, 32, 24]} /><meshStandardMaterial color={p.color} emissive={p.color} emissiveIntensity={0.35} roughness={0.3} /></mesh>
      </group>)}
      {tip && <Line points={[head, tip]} color="#FF9A4A" lineWidth={4} />}
    </Scene>
  )
}
