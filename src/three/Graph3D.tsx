import { useMemo } from 'react'
import { Line } from '@react-three/drei'
import { CONCEPTS, concept } from '../content/concepts'
import { LAYOUT } from '../content/layout'
import { Scene } from './Scene'
import { Label } from './Label'
import { Refresh } from './Network3D'

export default function Graph3D({ id, onPick }: { id: string; onPick: (id: string) => void }) {
  const sel = concept(id), out = useMemo(() => new Set(CONCEPTS.filter((c) => c.needs.includes(id)).map((c) => c.id)), [id])
  return <Scene label="Concept map" height={600} camera={[-0.6, 0.5, 18]} maxDistance={30} alive fallback="The 3D map is unavailable here. The panel and the list below cover every concept and its connections.">
    <Refresh on={id} />
    {CONCEPTS.flatMap((c) => c.needs.map((n) => { const into = c.id === id, from = n === id; return <Line key={n + c.id} points={[LAYOUT.get(n)!, LAYOUT.get(c.id)!]} color={into ? '#5CB8FF' : from ? '#FF9A4A' : '#A9A3E8'} lineWidth={into || from ? 3.2 : 1.1} transparent opacity={into || from ? 1 : 0.42} /> }))}
    {CONCEPTS.map((c) => { const on = c.id === id, pre = sel.needs.includes(c.id), post = out.has(c.id), p = LAYOUT.get(c.id)!; return <group key={c.id} position={p}>
      <mesh onClick={(e) => { e.stopPropagation(); onPick(c.id) }}><sphereGeometry args={[on ? 0.28 : pre || post ? 0.2 : 0.14, 28, 22]} /><meshStandardMaterial color={on ? '#FFE07A' : pre ? '#5CB8FF' : post ? '#FF9A4A' : '#A79FF2'} emissive={on ? '#FFC93F' : pre ? '#2F8BFF' : post ? '#FF7A2A' : '#5A4FD0'} emissiveIntensity={0.35} roughness={0.35} /></mesh>
      <Label minor={!on} at={[0, 0, 0]} side="above" on={on} onClick={() => onPick(c.id)}>{c.name}</Label></group> })}
  </Scene>
}
