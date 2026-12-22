import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Vector3, type BufferAttribute, type InstancedBufferAttribute, type Intersection, type Raycaster } from 'three'
import type { Net } from '../engine/mlp'
import { fmt } from '../ui/controls'
import { copies, solid, tubeGeometry, tubes, useFree } from '../worlds/parts'
import { Scene } from './Scene'
import { Label } from './Label'

type Sel = { kind: 'w'; l: number; j: number; i: number } | { kind: 'b'; l: number; j: number }
type V3 = [number, number, number]
export function Refresh({ on }: { on: unknown }) { const inv = useThree((s) => s.invalidate); useEffect(() => inv(), [on, inv]); return null }
const SEG = 18, SIDE = 5, clamp = (v: number) => Math.max(-1, Math.min(1, v))

/** The same live network as the 2D diagram. Thickness is the weight, and moving light is how much passes through right now. */
export default function Network3D(p: { net: Net; a: number[][]; sel: Sel; onSel: (s: Sel) => void; nm: (l: number, i: number) => string }) {
  return <Scene label="3D neural network" height={440} camera={[4.4, 2.7, 9]} alive fallback="3D is unavailable here. Switch to the 2D view for the same live network."><Refresh on={[p.net, p.a, p.sel]} /><Web key={p.net.sizes.join()} {...p} /></Scene>
}
function Web({ net, a, sel, onSel, nm }: Parameters<typeof Network3D>[0]) {
  const pos = useMemo(() => net.sizes.map((n, l): V3[] => {
    const x = (l - (net.sizes.length - 1) / 2) * 2.4
    if (n <= 2) return Array.from({ length: n }, (_, i): V3 => [x, 0, (i - (n - 1) / 2) * 1.8])
    const r = 0.7 + n * 0.17
    return Array.from({ length: n }, (_, i): V3 => [x, r * Math.cos((i / n) * 2 * Math.PI), r * Math.sin((i / n) * 2 * Math.PI)])
  }), []) // eslint-disable-line -- the parent remounts this when the layers change
  const keys = useMemo(() => net.weights.flatMap((m, l) => m.flatMap((r, j) => r.map((_, i) => ({ l, j, i })))), []) // eslint-disable-line
  const flat = useMemo(() => pos.flatMap((ps, l) => ps.map((p, i) => ({ p, l, i }))), [pos])
  const [wires, wm, balls, bm] = useMemo(() => [
    tubeGeometry(keys.map(({ l, j, i }, k) => { const a = pos[l][i], b = pos[l + 1][j]; return { at: (t: number): V3 => { const s = t * t * (3 - 2 * t); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s] }, v: [0, 0, 0] as V3, id: k % 97, layer: l } }), SEG, SIDE),
    tubes('', 'R=(.005+.021*min(abs(v.x),3.))*(1.+.7*v.z);', 'vec3 c=v.x>=0.?vec3(.2,.56,1.):vec3(1.,.46,.16); float w=min(1.,abs(v.x)/2.),d=fract(t*1.1-uT*.5+id*.137),g=smoothstep(.7,.97,d)*(1.-smoothstep(.97,1.,d))*v.y; K=mix(mix(c,vec3(1.),g*.8),vec3(1.,.88,.4),v.z); A=mix(.16+.6*w+g*1.1,1.05,v.z);'),
    copies('ball', flat.length, { aP: [3, new Float32Array(flat.flatMap((q) => q.p))], aV: [2, new Float32Array(flat.length * 2)] }, 30),
    solid('attribute vec3 aP; attribute vec2 aV;', 'float v=aV.x; C=aP; Z=vec3(.4+.26*abs(v)); K=mix(mix(vec3(.5,.48,.8),v>0.?vec3(.3,.68,1.):vec3(1.,.52,.22),sqrt(abs(v))),vec3(1.,.86,.36),aV.y); E=.14+.35*abs(v)+.4*aV.y;', {}, false),
  ] as const, []) // eslint-disable-line
  useFree(wires, wm, balls, bm)
  useEffect(() => {
    const A = wires.getAttribute('aV') as BufferAttribute, d = A.array as Float32Array, per = (SEG + 1) * SIDE, c = keys.map(({ l, j, i }) => Math.abs(net.weights[l][j][i] * a[l][i])), most = Math.max(...c) || 1
    keys.forEach(({ l, j, i }, k) => { const w = net.weights[l][j][i], on = +(sel.kind === 'w' && sel.l === l && sel.j === j && sel.i === i); for (let q = k * per; q < (k + 1) * per; q++) { d[q * 3] = w; d[q * 3 + 1] = c[k] / most; d[q * 3 + 2] = on } }); A.needsUpdate = true
    const B = balls.getAttribute('aV') as InstancedBufferAttribute, e = B.array as Float32Array; flat.forEach(({ l, i }, k) => { e[k * 2] = clamp(l === pos.length - 1 ? a[l][i] * 2 - 1 : a[l][i]); e[k * 2 + 1] = +(sel.kind === 'b' && sel.l === l - 1 && sel.j === i) }); B.needsUpdate = true
  }, [net, a, sel, keys, flat, pos, wires, balls])
  useFrame((_, dt) => { wm.uniforms.uT.value += Math.min(dt, 0.05) })
  // One picking pass for everything: the nearest neuron under the pointer, or else the nearest connection.
  const ray = useMemo(() => {
    const A = new Vector3(), B = new Vector3(), H = new Vector3(), at = (g: typeof keys[number], t: number, o: Vector3) => { const a = pos[g.l][g.i], b = pos[g.l + 1][g.j], s = t * t * (3 - 2 * t); return o.set(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s) }
    return function (this: object, r: Raycaster, hits: Intersection[]) {
      let best = Infinity, id = -1; const add = (distance: number, index: number) => hits.push({ distance, point: H.clone(), object: this as never, index })
      flat.forEach((q, k) => { const d = r.ray.distanceToPoint(A.set(...q.p)); if (d < 0.32 && A.distanceTo(r.ray.origin) < best) { best = A.distanceTo(r.ray.origin); id = k } }); if (id >= 0) return void add(best, -1 - id)
      let near = 0.13; keys.forEach((g, k) => { for (let s = 0; s < 8; s++) { const d = Math.sqrt(r.ray.distanceSqToSegment(at(g, s / 8, A), at(g, (s + 1) / 8, B), H)); if (d < near) { near = d; id = k } } }); if (id >= 0) add(at(keys[id], 0.5, H).distanceTo(r.ray.origin), id)
    }
  }, [flat, keys, pos])
  return <>
    <mesh geometry={wires} material={wm} frustumCulled={false} raycast={ray as never} onClick={(e) => { e.stopPropagation(); if (e.delta > 4) return; const k = e.index!; if (k >= 0) onSel({ kind: 'w', ...keys[k] }); else { const q = flat[-1 - k]; if (q.l) onSel({ kind: 'b', l: q.l - 1, j: q.i }) } }} />
    <mesh geometry={balls} material={bm} frustumCulled={false} raycast={() => null} />
    {flat.map(({ p, l, i }) => { const on = sel.kind === 'b' && sel.l === l - 1 && sel.j === i; return (l === 0 || l === pos.length - 1 || on) && <group key={`${l}.${i}`} position={p}><Label side="above" at={[0, 0.16, 0]} on={on} sub={fmt(a[l][i])}>{nm(l, i)}</Label></group> })}
  </>
}
