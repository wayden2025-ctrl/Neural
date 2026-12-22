import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Vector3, type InstancedBufferAttribute, type Intersection, type Raycaster } from 'three'
import { fmt } from '../ui/controls'
import { copies, solid, tubeGeometry, tubes, useFree } from '../worlds/parts'
import { Label } from './Label'
import { Refresh } from './Network3D'
import { Scene } from './Scene'

type V3 = [number, number, number]
const AT: V3[] = [[-4.5, 1.6, 0.8], [-4.5, -1.6, -0.8], [-0.7, 1.6, -0.8], [-0.7, -1.6, 0.8], [2.6, 0, 0], [4.7, 0, 0]]
const EDGE = [[0, 2], [1, 2], [0, 3], [1, 3], [2, 4], [3, 4], [4, 5]], TAG = [0.5, 0.31, 0.31, 0.5, 0.45, 0.45]
const along = (k: number, t: number): V3 => { const a = AT[EDGE[k][0]], b = AT[EDGE[k][1]], s = t * t * (3 - 2 * t); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s] }
export interface Pass { w: number[]; grads: (number | null)[]; values: (number | null)[]; deltas: (number | null)[]; names: string[]; edges: number[]; nodes: number[]; back: boolean; sel: number; onSel: (k: number) => void }

/** The worked example as an object. Blue light carries values forward, orange light carries blame back, and thickness is the weight. */
export default function Backprop3D(p: Pass) {
  return <Scene label="The network, step by step" height={440} camera={[1.7, 1.8, 10.8]} aspect={1.9} alive fallback="3D is unavailable here. Switch to the 2D view for the same steps."><Refresh on={p} /><Net {...p} /></Scene>
}
function Net({ w, grads, values, deltas, names, edges, nodes, back, sel, onSel }: Pass) {
  const now = useRef({ w, edges, nodes, back, sel, values, grads }); now.current = { w, edges, nodes, back, sel, values, grads }
  const [wires, wm, balls, bm] = useMemo(() => [
    tubeGeometry(EDGE.map((_, k) => ({ at: (t: number): V3 => along(k, t), v: [0, 0, 0] as V3, id: k, layer: 0 })), 40, 8),
    // uW weight, uOn how lit this wire is, uHeat its share of the blame once that is known, uDir which way the light runs
    tubes('uniform float uW[7],uOn[7],uHeat[7],uPick[7],uDir;', 'int e_=int(id+.5); R=.016+.034*min(abs(uW[e_]),3.)+.014*uOn[e_];',
      `int e_=int(id+.5); float on=uOn[e_],h=uHeat[e_]; vec3 fw=vec3(.24,.62,1.),bk=vec3(1.,.5,.18),go=mix(bk,fw,uDir*.5+.5); vec3 q=mix(vec3(.42,.4,.72),bk,h); float d=fract(t*2.-uDir*uT*.75),g=smoothstep(.55,.96,d)*(1.-smoothstep(.96,1.,d)); if(uDir<0.){ d=fract(-t*2.-uT*.75); g=smoothstep(.55,.96,d)*(1.-smoothstep(.96,1.,d)); } K=mix(mix(q,go,on),vec3(1.),g*on*.85); K=mix(K,vec3(1.,.88,.4),uPick[e_]*(1.-on)*.8); A=.34+.3*h+.25*uPick[e_]+on*(.3+.9*g);`,
      { uW: { value: new Array(7).fill(0) }, uOn: { value: new Array(7).fill(0) }, uHeat: { value: new Array(7).fill(0) }, uPick: { value: new Array(7).fill(0) }, uDir: { value: 1 } }),
    copies('ball', 6, { aP: [3, new Float32Array(AT.flat())], aV: [3, new Float32Array(18)] }, 40),
    solid('attribute vec3 aP; attribute vec3 aV;', 'C=aP; Z=vec3(.72+.12*abs(aV.y)); vec3 rest=mix(vec3(.34,.32,.6),vec3(.3,.66,1.),aV.x); K=mix(rest,aV.y<0.?vec3(1.,.5,.2):vec3(.36,.76,1.),abs(aV.y)); E=.12+.2*aV.x+.5*abs(aV.y);', {}, false),
  ] as const, [])
  useFree(wires, wm, balls, bm)
  useFrame((_, dt) => {
    const s = now.current, u = wm.uniforms, k = 1 - Math.exp(-8 * Math.min(dt, 0.05)), to = (a: number[], i: number, v: number) => { a[i] += (v - a[i]) * k }
    u.uT.value += Math.min(dt, 0.05); u.uDir.value = s.back ? -1 : 1
    const most = Math.max(...s.grads.map((g) => Math.abs(g ?? 0))) || 1
    for (let i = 0; i < 7; i++) { to(u.uW.value, i, i < 6 ? s.w[i] : 1); to(u.uOn.value, i, +s.edges.includes(i)); to(u.uHeat.value, i, i < 6 ? Math.abs(s.grads[i] ?? 0) / most : 0); to(u.uPick.value, i, +(i === s.sel)) }
    const B = balls.getAttribute('aV') as InstancedBufferAttribute, e = B.array as Float32Array
    for (let i = 0; i < 6; i++) { const on = s.nodes.includes(i) ? (s.back ? -1 : 1) : 0; e[i * 3] += ((s.values[i] === null ? 0 : 0.35 + 0.65 * Math.min(1, Math.abs(s.values[i]!))) - e[i * 3]) * k; e[i * 3 + 1] += (on - e[i * 3 + 1]) * k } B.needsUpdate = true
  })
  useEffect(() => { now.current.w.forEach((v, i) => { wm.uniforms.uW.value[i] = v }) }, [wm])
  const ray = useMemo(() => { const A = new Vector3(), B = new Vector3(), H = new Vector3(); return function (this: object, r: Raycaster, hits: Intersection[]) { let near = 0.22, id = -1; for (let k = 0; k < 6; k++) for (let s = 0; s < 10; s++) { const d = Math.sqrt(r.ray.distanceSqToSegment(A.set(...along(k, s / 10)), B.set(...along(k, (s + 1) / 10)), H)); if (d < near) { near = d; id = k } } if (id >= 0) hits.push({ distance: A.set(...along(id, 0.5)).distanceTo(r.ray.origin), point: A.clone(), object: this as never, index: id }) } }, [])
  return <>
    <mesh geometry={wires} material={wm} frustumCulled={false} raycast={ray as never} onClick={(e) => { e.stopPropagation(); if (e.delta <= 4) onSel(e.index!) }} />
    <mesh geometry={balls} material={bm} frustumCulled={false} raycast={() => null} />
    {TAG.map((t, k) => <Label key={k} at={along(k, t)} minor={sel !== k} on={sel === k} onClick={() => onSel(k)} sub={grads[k] === null ? undefined : `slope ${fmt(grads[k]!, 4)}`}>{`w${k + 1} = ${fmt(w[k])}`}</Label>)}
    {AT.map((at, i) => <group key={i} position={at}><Label side={i === 1 || i === 3 ? 'center' : 'above'} at={[0, i === 1 || i === 3 ? -0.78 : 0.42, 0]} sub={deltas[i] === null ? undefined : `\u03b4 ${fmt(deltas[i]!, 4)}`}>{`${names[i]}${values[i] === null ? '' : ` = ${fmt(values[i]!, 3)}`}`}</Label></group>)}
  </>
}
