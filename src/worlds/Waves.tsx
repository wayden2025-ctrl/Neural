import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Group, Plane, Raycaster, Vector2, Vector3 } from 'three'
import { parseExpr } from '../engine/expr'
import { gradient } from '../engine/optim'
import { field, ground, shape, useFree } from './parts'
import { usePlay } from './stage'

/** The lab's own functions, one easing into the next. A tile rests on the surface under the pointer and takes its exact slope. */
const R = 3, SIZE = 5.3, TALL = 2.9, SHOW = ['sin(x) * cos(y)', 'exp(-(x^2 + y^2) / 2)', '(x^2 - y^2) / 4', '1 / (1 + exp(-(2x + y)))'].map((s) => { const f = parseExpr(s); let lo = Infinity, hi = -Infinity; for (let i = 0; i < 1600; i++) { const v = f(((i % 40) / 19.5 - 1) * R, (Math.floor(i / 40) / 19.5 - 1) * R); lo = Math.min(lo, v); hi = Math.max(hi, v) } return (x: number, y: number) => (f(x * R, y * R) - lo) / (hi - lo) })
export default function Waves() {
  const play = usePlay(), root = useRef<Group>(null), tile = useRef<Group>(null), arrow = useRef<Group>(null), el = useThree((s) => s.gl.domElement), cur = useRef({ x: 9, y: 9, on: false, at: [0, 0] as [number, number], k: 0, m: 0, hold: 0 })
  const [geo, mat, ray, plane, hit, n] = useMemo(() => { const g = field(150); shape(g, 'aA', SHOW[0]); shape(g, 'aB', SHOW[1]); return [g, ground(['#8CFFE9', '#35C3FF', '#2D62F0', '#7A3BE0'], SIZE, TALL, 10), new Raycaster(), new Plane(new Vector3(0, 1, 0), 0), new Vector3(), new Vector2()] as const }, [])
  useFree(geo, mat)
  useEffect(() => { const f = (e: PointerEvent) => { const r = el.getBoundingClientRect(), c = cur.current; c.x = ((e.clientX - r.left) / r.width) * 2 - 1; c.y = 1 - ((e.clientY - r.top) / r.height) * 2; c.on = e.pointerType === 'mouse' && Math.abs(c.y) < 1 }; addEventListener('pointermove', f, { passive: true }); return () => removeEventListener('pointermove', f) }, [el])
  useFrame(({ camera }) => {
    const { t, dt } = play.current, c = cur.current, u = mat.uniforms; if (!root.current || !tile.current || !arrow.current) return
    c.hold += dt; if (c.hold > 4.2) { c.m = Math.min(1, c.m + dt / 1.8); if (c.m >= 1) { c.k = (c.k + 1) % SHOW.length; shape(geo, 'aA', SHOW[c.k]); shape(geo, 'aB', SHOW[(c.k + 1) % SHOW.length]); c.m = 0; c.hold = 0 } } const m = c.m * c.m * (3 - 2 * c.m); u.uM.value = m; u.uT.value = t
    let to: [number, number] = [0.6 * Math.cos(t * 0.4), 0.6 * Math.sin(t * 0.52)]
    if (c.on) { n.set(c.x, c.y); ray.setFromCamera(n, camera); if (ray.ray.intersectPlane(plane, hit)) { root.current.worldToLocal(hit); const x = hit.x / SIZE, y = hit.z / SIZE; if (Math.abs(x) < 0.94 && Math.abs(y) < 0.94) to = [x, y] } }
    const k = 1 - Math.exp(-9 * dt); c.at = [c.at[0] + (to[0] - c.at[0]) * k, c.at[1] + (to[1] - c.at[1]) * k]
    const A = SHOW[c.k], B = SHOW[(c.k + 1) % SHOW.length], f = (x: number, y: number) => A(x, y) * (1 - m) + B(x, y) * m, g = gradient(f, c.at, 1e-3), s = TALL / SIZE
    u.uCur.value = [c.at[0] * SIZE, c.at[1] * SIZE]; u.uOn.value = 1; tile.current.position.set(c.at[0] * SIZE, f(...c.at) * TALL + 0.06, c.at[1] * SIZE); hit.set(-g[0] * s, 1, -g[1] * s).normalize(); tile.current.quaternion.setFromUnitVectors(plane.normal, hit)
    const L = Math.hypot(...g) * s; arrow.current.visible = L > 0.05; arrow.current.position.copy(tile.current.position); hit.set(g[0], L * Math.hypot(...g), g[1]).normalize(); arrow.current.quaternion.setFromUnitVectors(n3, hit); arrow.current.scale.set(1, 1, Math.min(2.2, 0.8 + L * 1.4))
  })
  return <group ref={root} position={[0, -1.3, 0]}><mesh geometry={geo} material={mat} frustumCulled={false} /><group ref={tile}><mesh><boxGeometry args={[2.1, 0.04, 2.1]} /><meshBasicMaterial color="#FFE07A" transparent opacity={0.42} depthWrite={false} /></mesh><mesh><sphereGeometry args={[0.15, 24, 18]} /><meshBasicMaterial color="#fff" /></mesh></group>
    <group ref={arrow}><mesh position={[0, 0, 0.5]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.05, 0.05, 1, 12]} /><meshBasicMaterial color="#FF9A4A" /></mesh><mesh position={[0, 0, 1.08]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.16, 0.26, 20]} /><meshBasicMaterial color="#FF9A4A" /></mesh></group></group>
}
const n3 = new Vector3(0, 0, 1)
