import { useEffect, useMemo, useRef } from 'react'
import { BufferAttribute, BufferGeometry, Vector3 } from 'three'
import { Line } from '@react-three/drei'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { contours } from '../ui/draw'
import { field, ground, useFree } from '../worlds/parts'

type F = (x: number, y: number) => number
export interface Frame { lo: number; hi: number; range: number; toY: (v: number) => number; s: number }
/** Data (x, y, f) maps to world (x, height, y) inside a 6 x 2.4 x 6 box. */
export function frame(f: F, range: number, n = 60): Frame {
  let lo = Infinity, hi = -Infinity
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const v = f(-range + (2 * range * i) / n, -range + (2 * range * j) / n); if (Number.isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v) } }
  if (!Number.isFinite(lo)) { lo = 0; hi = 1 }
  // A pole such as 1/x would flatten everything else, so extreme heights are clipped.
  if (hi - lo > 60) { lo = Math.max(lo, -30); hi = Math.min(hi, 30) }
  if (hi - lo < 1e-9) hi = lo + 1
  return { lo, hi, range, s: 3 / range, toY: (v) => ((Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo)) * 2.4 }
}
const N = 130, M = N + 1
export const RAMP: [string, string, string, string] = ['#8CFFE9', '#35C3FF', '#2D62F0', '#7A3BE0']
/** The surface keeps one mesh. When the function changes, the old shape flows into the new one. */
export function SurfaceMesh({ f, fr, onPick, floor = true, cursor }: { f: F; fr: Frame; onPick?: (x: number, y: number) => void; floor?: boolean; /** World x and z of a point to light up. */ cursor?: [number, number] }) {
  const invalidate = useThree((s) => s.invalidate), { range: r, s } = fr, first = useRef(true)
  const [geo, mat] = useMemo(() => { const g: BufferGeometry = field(N), P = g.getAttribute('position') as BufferAttribute; for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) * 3, 0, P.getZ(i) * 3); return [g, ground(RAMP, 1, 2.4, 11)] as const }, [])
  useFree(geo, mat)
  useEffect(() => {
    const A = geo.getAttribute('aA') as BufferAttribute, B = geo.getAttribute('aB') as BufferAttribute, P = geo.getAttribute('position') as BufferAttribute, a = A.array as Float32Array, b = B.array as Float32Array, h = new Float32Array(M * M), ok = new Uint8Array(M * M), idx: number[] = [], m = mat.uniforms.uM.value
    for (let i = 0; i < a.length; i++) a[i] += (b[i] - a[i]) * m
    for (let i = 0; i < M * M; i++) { const v = f(-r + (2 * r * (i % M)) / N, -r + (2 * r * Math.floor(i / M)) / N); ok[i] = +Number.isFinite(v); h[i] = ok[i] ? fr.toY(v) / 2.4 : 0; P.setY(i, h[i] * 2.4) }
    const q = N / 6 // steps per world unit
    for (let i = 0; i < M * M; i++) { const x = i % M, y = Math.floor(i / M), l = x ? i - 1 : i, R = x < N ? i + 1 : i, u = y ? i - M : i, d = y < N ? i + M : i; b[i * 3] = h[i]; b[i * 3 + 1] = ((h[R] - h[l]) * q) / (R - l); b[i * 3 + 2] = ((h[d] - h[u]) * q * M) / (d - u) }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * M + i; if (ok[k] && ok[k + 1] && ok[k + M] && ok[k + M + 1]) idx.push(k, k + M, k + 1, k + 1, k + M, k + M + 1) }
    geo.setIndex(idx); A.needsUpdate = B.needsUpdate = P.needsUpdate = true; geo.computeBoundingSphere(); mat.uniforms.uM.value = 0; if (first.current) { first.current = false; a.fill(0) } invalidate()
  }, [f, fr, r, geo, mat, invalidate])
  useEffect(() => { mat.uniforms.uOn.value = cursor ? 1 : 0; if (cursor) mat.uniforms.uCur.value = cursor; invalidate() }, [cursor?.[0], cursor?.[1], mat, invalidate]) // eslint-disable-line
  useFrame((_, dt) => { const u = mat.uniforms; u.uT.value += Math.min(dt, 0.05); if (u.uM.value < 1) { u.uM.value = 1 - (1 - u.uM.value) * Math.exp(-5.5 * Math.min(dt, 0.05)); if (u.uM.value > 0.999) u.uM.value = 1; invalidate() } })
  const down = useMemo(() => {
    const L = Array.from({ length: 11 }, (_, i) => fr.lo + ((fr.hi - fr.lo) * (i + 0.6)) / 11), out: Vector3[] = []
    if (floor) contours(f, r, L).forEach((c) => c.forEach(([a, b, d, e]) => { if ([a, b, d, e].every(Number.isFinite)) out.push(new Vector3(a * s, -0.9, b * s), new Vector3(d * s, -0.9, e * s)) }))
    return out
  }, [f, fr, r, s, floor])
  return (
    <group>
      <mesh geometry={geo} material={mat} onDoubleClick={onPick && ((e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); onPick(e.point.x / s, e.point.z / s) })} />
      {down.length > 0 && <Line points={down} segments color="#8FB4FF" lineWidth={1} transparent opacity={0.5} />}
      {floor && <Line points={[[-3, -0.9, -3], [3, -0.9, -3], [3, -0.9, 3], [-3, -0.9, 3], [-3, -0.9, -3]]} color="#8FB4FF" lineWidth={1} transparent opacity={0.55} />}
    </group>
  )
}
