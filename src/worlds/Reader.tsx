import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group, InstancedBufferAttribute } from 'three'
import { digitCnn, SAMPLES } from '../engine/models'
import { copies, orbs, points, solid, useFree, Word } from './parts'
import { ramp, usePlay, type V3 } from './stage'
import { rng } from '../engine/rng'

/** Each block is one number inside the trained digit reader. Depth is the order in which they are computed. */
const DIGITS = [7, 3, 5, 8, 2], run = (d: number) => digitCnn.run(SAMPLES[d][0])
export const FIRST = run(DIGITS[0])
const PLAN = [{ s: 0, cols: 1, cell: 0.235, z: 0 }, { s: 1, cols: 4, cell: 0.108, z: -7 }, { s: 3, cols: 8, cell: 0.155, z: -14 }], END = -20
interface Cell { p: V3; s: number; m: number; i: number; l: number }
const CELLS: Cell[] = PLAN.flatMap(({ s, cols, cell, z }, l) => { const { size, maps } = FIRST.stages[s], w = size * cell + 0.32, rows = maps.length / cols; return maps.flatMap((_, m) => Array.from({ length: size * size }, (_, i): Cell => ({ l, m, i, s: cell, p: [((m % cols) - (cols - 1) / 2) * w + ((i % size) - (size - 1) / 2) * cell, ((rows - 1) / 2 - Math.floor(m / cols)) * w + ((size - 1) / 2 - Math.floor(i / size)) * cell, z] }))) })
const read = (t: typeof FIRST) => { const M = PLAN.map(({ s }) => Math.max(...t.stages[s].maps.map((m) => m.reduce((a, b) => Math.max(a, b), 0))) || 1); return [...CELLS.map((c) => Math.max(0, t.stages[PLAN[c.l].s].maps[c.m][c.i]) / M[c.l]), ...t.probs] }
const index = PLAN.map((_, l) => CELLS.findIndex((c) => c.l === l)), SPARKS = 2600
export default function Reader({ staged }: { staged?: boolean }) {
  const play = usePlay(), names = useRef<Group>(null), next = useRef({ k: 0, at: 0, ready: null as number[] | null })
  const [geo, mat, dust, spark] = useMemo(() => {
    const n = CELLS.length + 10, P = new Float32Array(n * 4), V = new Float32Array(n * 3), a = read(FIRST), r = rng(2)
    CELLS.forEach((c, i) => { P.set([...c.p, c.s], i * 4); V[i * 3 + 2] = c.l }); for (let i = 0; i < 10; i++) { P.set([(i - 4.5) * 0.95, -1.9, END, 0.7], (CELLS.length + i) * 4); V[(CELLS.length + i) * 3 + 2] = 3 } a.forEach((v, i) => { V[i * 3] = V[i * 3 + 1] = v })
    const mat = solid('attribute vec4 aP; attribute vec3 aV; uniform float uM,uBorn; uniform vec3 uGone; varying float vL;', `float v=mix(aV.x,aV.y,smoothstep(0.,1.,clamp(uM*1.6-aV.z*.2,0.,1.))),l=aV.z,b=smoothstep(0.,1.,clamp(uBorn*2.2-l*.3-fract(aP.x*3.7+aP.y*5.1)*.4,0.,1.)); float g=1.-(l<.5?uGone.x:l<1.5?uGone.y:l<2.5?uGone.z:0.); b*=g; float w=exp(-pow((l-mod(uT*.7,5.)+.6)*2.6,2.));
      vec3 lo=l<.5?vec3(.05,.3,.3):l<1.5?vec3(.05,.33,.24):vec3(.08,.36,.2),hi=l<.5?vec3(.42,.95,.85):l<1.5?vec3(.25,.95,.62):vec3(.85,1.,.35);
      if(l>2.5){ float h=.06+3.6*v; Z=vec3(aP.w,h,aP.w)*b; C=aP.xyz+vec3(0.,h*.5*b,0.); K=mix(vec3(.16,.5,.4),vec3(1.,.82,.24),smoothstep(.2,.6,v)); E=.2+.35*v; }
      else { float d=l<.5?1.5:l<1.5?.9:1.1; Z=vec3(vec2(aP.w*(.34+.58*smoothstep(.02,.3,v))),.05+d*v)*b; C=aP.xyz+vec3(0.,0.,(.025+d*v*.5)*b+(1.-b)*3.*step(.999,g)); K=mix(lo,hi,sqrt(v)); E=.1+v*((l<.5?.12:.35)+.6*w); }`, { uGone: { value: [0, 0, 0] }, uM: { value: 0 }, uBorn: { value: 0 } })
    // Sparks join a block to one it really feeds: the 5 by 5 patch under each filter position.
    const A = new Float32Array(SPARKS * 3), B = new Float32Array(SPARKS * 3), S = new Float32Array(SPARKS * 2), hot = [1, 2].map((l) => CELLS.map((c, i) => [c, i] as const).filter(([c, i]) => c.l === l && a[i] > 0.25))
    for (let i = 0; i < SPARKS; i++) {
      const l = i % 2, [to] = hot[l][Math.floor(r() * hot[l].length)], n1 = l ? 8 : 24, y = Math.floor(to.i / n1), x = to.i % n1, dy = Math.floor(r() * 5), dx = Math.floor(r() * 5)
      const from = l ? CELLS[index[1] + Math.floor(r() * 8) * 576 + Math.min(23, (y + dy) * 2) * 24 + Math.min(23, (x + dx) * 2)] : CELLS[(y + dy) * 28 + x + dx]
      A.set(from.p, i * 3); B.set(to.p, i * 3); S.set([r(), l], i * 2)
    }
    const spark = orbs('attribute vec3 aB; attribute vec2 aS; uniform float uBorn;', 'float t=fract(uT*.22+aS.x),e=t*t*(3.-2.*t); P=mix(position,aB,e); P.xy+=vec2(sin(aS.x*70.),cos(aS.x*51.))*sin(t*3.14159)*.55; K=mix(vec3(.6,1.,.95),vec3(.9,1.,.45),aS.y); R=.02*sin(t*3.14159)*uBorn; H=.5;', { uBorn: { value: 0 } })
    return [copies('box', n, { aP: [4, P], aV: [3, V] }), mat, points({ position: [3, A], aB: [3, B], aS: [2, S] }), spark]
  }, [])
  useFree(geo, mat, dust, spark)
  useEffect(() => { const s = next.current, id = setInterval(() => { if (!document.hidden && !s.ready && play.current.t > s.at + 5 && play.current.p < 0.1) { s.k = (s.k + 1) % DIGITS.length; s.ready = read(run(DIGITS[s.k])) } }, 400); return () => clearInterval(id) }, [play])
  useFrame(() => {
    const { p, t, px, dt } = play.current, u = mat.uniforms, s = next.current, V = geo.getAttribute('aV') as InstancedBufferAttribute, d = V.array as Float32Array
    if (staged && p > 0.1 && s.k !== 0 && !s.ready) { s.k = 0; s.ready = read(FIRST) } // the captions talk about the first digit
    if (s.ready && u.uM.value >= 1) { s.ready.forEach((v, i) => { d[i * 3] = d[i * 3 + 1]; d[i * 3 + 1] = v }); V.needsUpdate = true; u.uM.value = 0; s.at = t; s.ready = null }
    u.uM.value = Math.min(1, u.uM.value + dt * 0.8); u.uBorn.value = ramp(t, 0.1, 1.8); const q = staged ? p : 0; u.uGone.value = [ramp(q, 0.33, 0.44), ramp(q, 0.6, 0.7), ramp(q, 0.78, 0.88) * 0.8]; spark.uniforms.uBorn.value = u.uBorn.value * (1 - ramp(q, 0.62, 0.74)); if (names.current) names.current.visible = q < 0.1 || q > 0.66; u.uT.value = spark.uniforms.uT.value = t; spark.uniforms.uPx.value = px
  })
  return <><mesh geometry={geo} material={mat} frustumCulled={false} /><points geometry={dust} material={spark} frustumCulled={false} /><group ref={names}>{Array.from({ length: 10 }, (_, i) => <Word key={i} text={String(i)} at={[(i - 4.5) * 0.95, -2.35, END + 0.5]} size={0.6} />)}</group></>
}
