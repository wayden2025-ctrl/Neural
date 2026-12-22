import { useMemo } from 'react'
import { DoubleSide, BufferAttribute, BufferGeometry } from 'three'
import { Line } from '@react-three/drei'
import type { Vec2 } from '../engine/optim'
import { Scene } from './Scene'
import { Label } from './Label'
import { frame, SurfaceMesh } from './SurfaceMesh'
import { Refresh } from './Network3D'

export default function Surface3D({ f, range, p, g, plane, onPick }: { f: (x: number, y: number) => number; range: number; p: Vec2; g: Vec2; plane: boolean; onPick: (x: number, y: number) => void }) {
  const fr = useMemo(() => frame(f, range), [f, range]), z = f(...p), ok = Number.isFinite(z) && g.every(Number.isFinite) && z >= fr.lo && z <= fr.hi, k = 2.4 / (fr.hi - fr.lo)
  const up = (dx: number, dy: number): [number, number, number] => [(p[0] + dx) * fr.s, (z + g[0] * dx + g[1] * dy - fr.lo) * k + 0.02, (p[1] + dy) * fr.s]
  const geo = useMemo(() => { const d = range * 0.3, b = new BufferGeometry(); b.setAttribute('position', new BufferAttribute(new Float32Array([up(-d, -d), up(d, -d), up(d, d), up(-d, d)].flat()), 3)); b.setIndex([0, 1, 2, 0, 2, 3]); return b }, [p[0], p[1], g[0], g[1], z, fr]) // eslint-disable-line
  const n = Math.hypot(...g), L = range * 0.32
  return (
    <Scene label="Surface plot" camera={[6.1, 5.4, 7.9]} target={[0, -0.3, 0]} height={600} alive>
      <Refresh on={[p, g, plane]} /><SurfaceMesh f={f} fr={fr} onPick={onPick} cursor={[p[0] * fr.s, p[1] * fr.s]} />
      <Label at={[3.3, -0.9, 0]}>x</Label><Label at={[0, -0.9, 3.3]}>y</Label>
      {ok && <>
        <mesh position={up(0, 0)}><sphereGeometry args={[0.11, 24, 24]} /><meshBasicMaterial color="#fff" /></mesh>
        {plane && <mesh geometry={geo}><meshBasicMaterial color="#FFE07A" transparent opacity={0.42} side={DoubleSide} depthWrite={false} /></mesh>}
        {n > 1e-3 && <Line points={[up(0, 0), up((g[0] / n) * L, (g[1] / n) * L)]} color="#FF9A4A" lineWidth={5} />}
      </>}
    </Scene>
  )
}
