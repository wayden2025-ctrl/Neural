import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { ACESFilmicToneMapping, BufferAttribute, BufferGeometry, Color, CylinderGeometry, InstancedMesh, LatheGeometry, LineSegments, MeshPhysicalMaterial, NoToneMapping, SphereGeometry, TorusGeometry, Vector2 } from 'three'
import { predict, type Net, type Sample } from '../engine/mlp'
import { Stage } from '../show/kit'
import { dark, enamel, steel, wood } from '../craft/materials'
import { damp, Lamps, pose, Studio, Table, tick, tint } from '../craft/stage'

const NX = 32, NZ = 24, C = NX * NZ, W = 6.2, D = 4.5, LOW = 0.35, HIGH = 1.75, ROOF = 5.6, BLUE = new Color('#2F8CFF'), ORANGE = new Color('#FF6A2A'), GOLD = new Color('#FFD76A')
const lift = (p: number) => LOW + p * (HIGH - LOW)
/** Hundreds of drops on fine wires. Each hangs at the height of the network's real answer for that spot. */
function Drops({ net, data }: { net: Net; data: Sample[] }) {
  const drops = useRef<InstancedMesh>(null), balls = useRef<InstancedMesh>(null), rings = useRef<InstancedMesh>(null), stems = useRef<InstancedMesh>(null), wires = useRef<LineSegments>(null), gl = useThree((s) => s.gl)
  useLayoutEffect(() => { gl.toneMapping = ACESFilmicToneMapping; return () => { gl.toneMapping = NoToneMapping } }, [gl])
  const G = useMemo(() => { const o = new BufferGeometry(); o.setAttribute('position', new BufferAttribute(new Float32Array(C * 6), 3)); o.setAttribute('color', new BufferAttribute(Float32Array.from({ length: C * 8 }, (_, i) => (i % 8 < 4 ? [0.78, 0.86, 1, 0.26] : [0.78, 0.86, 1, 0])[i % 4]), 4)); return { drop: new LatheGeometry([[0, -0.085], [0.032, -0.078], [0.06, -0.05], [0.068, -0.018], [0.058, 0.018], [0.034, 0.055], [0.014, 0.095], [0.007, 0.125], [0, 0.127]].map(([x, y]) => new Vector2(x, y)), 20), ball: new SphereGeometry(0.095, 22, 16), ring: new TorusGeometry(0.155, 0.02, 10, 32).rotateX(Math.PI / 2), stem: new CylinderGeometry(0.007, 0.009, 1, 6).translate(0, 0.5, 0), wire: o } }, [])
  const M = useMemo(() => ({ drop: new MeshPhysicalMaterial({ color: '#ffffff', metalness: 0.62, roughness: 0.16, envMapIntensity: 1.35 }), dark: dark('brushed'), wood: wood('walnut'), stem: steel('plain', 0.2), ball: enamel('#ffffff', 0.1) }), [])
  useEffect(() => () => { Object.values(G).forEach((g) => g.dispose()); Object.values(M).forEach((m) => m.dispose()) }, [G, M])
  const X = (i: number) => (((i % NX) + 0.5) / NX - 0.5) * W, Z = (i: number) => ((Math.floor(i / NX) + 0.5) / NZ - 0.5) * D, s = useRef({ y: new Float32Array(C).fill(lift(0.5)), v: new Float32Array(C), goal: new Float32Array(C), c: new Float32Array(C * 3).fill(0.4), hue: new Float32Array(C * 3), px: 99, pz: 99, by: new Float32Array(data.length).fill(1), bg: new Float32Array(data.length), bad: new Uint8Array(data.length) })
  // The scene is seen from behind the data, so the high blue side stands at the back and hides nothing.
  const spot = (d: Sample) => [-d.x[0] * (W / 2.7), d.x[1] * (D / 2.35)] as const
  useLayoutEffect(() => { const q = s.current; for (let i = 0; i < C; i++) { const p = predict(net, [-X(i) / (W / 2.7), Z(i) / (D / 2.35)]), v = p * 2 - 1; q.goal[i] = lift(p); tint.copy(v > 0 ? BLUE : ORANGE).multiplyScalar(0.55 + Math.abs(v) * 0.6); if (Math.abs(v) < 0.3) tint.lerp(GOLD, 1 - Math.abs(v) / 0.3); tint.toArray(q.hue, i * 3) } data.forEach((d, i) => { const p = predict(net, d.x); q.bg[i] = lift(p) + 0.27; q.bad[i] = p > 0.5 !== d.y > 0.5 ? 1 : 0 }) }, [net, data]) // eslint-disable-line react-hooks/exhaustive-deps
  useFrame(({ clock }, raw) => {
    const q = s.current, d = tick(raw), t = clock.elapsedTime, w = G.wire.getAttribute('position') as BufferAttribute, a = w.array as Float32Array, A = drops.current!, f = 1 - Math.exp(-7 * d)
    for (let i = 0; i < C; i++) { const x = X(i), z = Z(i), r = Math.hypot(x - q.px, z - q.pz), push = Math.exp(-r * r * 2.2), goal = q.goal[i] + Math.sin(t * 1.4 + x * 1.5 + z * 1.1) * 0.022 + push * 0.75; q.v[i] += (goal - q.y[i]) * 60 * d; q.v[i] *= Math.exp(-8.5 * d); q.y[i] += q.v[i] * d
      const sx = Math.sin(t * 1.1 + z * 2 + x) * 0.012 + (x - q.px) * push * 0.16, sz = Math.cos(t * 0.9 + x * 2) * 0.012 + (z - q.pz) * push * 0.16; pose.position.set(x + sx, q.y[i], z + sz); pose.rotation.set(-sz * 0.5, 0, sx * 0.5); pose.scale.setScalar(1); pose.updateMatrix(); A.setMatrixAt(i, pose.matrix); for (let k = 0; k < 3; k++) q.c[i * 3 + k] += (q.hue[i * 3 + k] - q.c[i * 3 + k]) * f; A.setColorAt(i, tint.setRGB(q.c[i * 3], q.c[i * 3 + 1], q.c[i * 3 + 2]))
      a[i * 6] = x + sx; a[i * 6 + 1] = q.y[i] + 0.12; a[i * 6 + 2] = z + sz; a[i * 6 + 3] = x; a[i * 6 + 4] = ROOF - 0.12; a[i * 6 + 5] = z }
    let bad = 0; data.forEach((p, i) => { const [x, z] = spot(p); q.by[i] = damp(q.by[i], q.bg[i], 7, d); pose.rotation.set(0, 0, 0); pose.scale.setScalar(1); pose.position.set(x, q.by[i], z); pose.updateMatrix(); balls.current!.setMatrixAt(i, pose.matrix); balls.current!.setColorAt(i, tint.copy(p.y ? BLUE : ORANGE).multiplyScalar(0.8)); if (q.bad[i]) { pose.scale.setScalar(1 + Math.sin(t * 4 + i) * 0.07); pose.updateMatrix(); rings.current!.setMatrixAt(bad++, pose.matrix) } pose.position.y = 0.02; pose.scale.set(1, q.by[i] - 0.1, 1); pose.updateMatrix(); stems.current!.setMatrixAt(i, pose.matrix) }); rings.current!.count = bad
    w.needsUpdate = A.instanceMatrix.needsUpdate = balls.current!.instanceMatrix.needsUpdate = rings.current!.instanceMatrix.needsUpdate = stems.current!.instanceMatrix.needsUpdate = true; if (A.instanceColor) A.instanceColor.needsUpdate = true; if (balls.current!.instanceColor) balls.current!.instanceColor.needsUpdate = true
  })
  return <group scale={0.78} position={[0, -0.95, 0]}><Table color="#0C1430" r={9} y={-0.12} />
    <mesh position={[0, -0.05, 0]} material={M.wood} castShadow receiveShadow><boxGeometry args={[W + 0.9, 0.12, D + 0.9]} /></mesh><mesh position={[0, 0.012, 0]} material={M.dark} receiveShadow><boxGeometry args={[W + 0.3, 0.02, D + 0.3]} /></mesh>
    <lineSegments ref={wires} geometry={G.wire} frustumCulled={false}><lineBasicMaterial vertexColors transparent depthWrite={false} /></lineSegments>
    <instancedMesh ref={drops} args={[G.drop, M.drop, C]} castShadow frustumCulled={false} /><instancedMesh ref={stems} args={[G.stem, M.stem, data.length]} frustumCulled={false} /><instancedMesh ref={balls} args={[G.ball, M.ball, data.length]} castShadow frustumCulled={false} /><instancedMesh ref={rings} args={[G.ring, undefined, data.length]} frustumCulled={false}><meshBasicMaterial color="#ffffff" toneMapped={false} /></instancedMesh>
    <mesh position={[0, 1.1, 0]} rotation={[-Math.PI / 2, 0, 0]} onPointerMove={(e) => { const p = e.object.worldToLocal(e.point.clone()); s.current.px = p.x; s.current.pz = -p.y }} onPointerOut={() => { s.current.px = s.current.pz = 99 }}><planeGeometry args={[W, D]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
  </group>
}
export default function TrainScene({ net, data }: { net: Net; data: Sample[] }) {
  return <Stage camera={[-2.3, 4.2, 7.4]} aspect={1.35} turn={0.12} bare lit><Studio glow="#5B7CFF" warm="#FFB47E" /><Lamps at={[-4, 7, 5]} reach={4.2} rim="#8FB0FF" power={2.3} /><Drops net={net} data={data} /></Stage>
}
