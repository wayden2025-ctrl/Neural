import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import W from '../models/worlds.json'
import { backward, bce, forward, type Net } from '../engine/mlp'
import { copies, solid, tubeGeometry, tubes, useFree, Word } from './parts'
import { ramp, usePlay, type V3 } from './stage'

const NET = W.deep as unknown as Net, X = W.point, L = NET.sizes.length - 1
/** One forward pass, one backward pass, and one update for a point the network gets wrong. */
export const PASS = (() => {
  const t = forward(NET, X.x), g = backward(NET, t, X.y), lr = 0.5
  const next: Net = { ...NET, weights: NET.weights.map((m, l) => m.map((r, j) => r.map((w, i) => w - lr * g.weights[l][j][i]))), biases: NET.biases.map((b, l) => b.map((v, j) => v - lr * g.biases[l][j])) }
  const before = t.a[L][0], after = forward(next, X.x).a[L][0]
  return { t, g, before, after, loss: bce(before, X.y), loss2: bce(after, X.y), count: NET.weights.flat(2).length + NET.biases.flat().length }
})()
const place = (l: number, i: number): V3 => { const n = NET.sizes[l], x = (l - L / 2) * 2.9; if (n === 1) return [x, 0, 0]; if (n === 2) return [x, i ? -1 : 1, 0]; const a = (i / n) * Math.PI * 2 + l * 0.35; return [x, Math.cos(a) * 2.5, Math.sin(a) * 2.5] }
const FRONT = 'uniform float uF,uB,uU; float on(float x){return 1.-smoothstep(uF-.22,uF+.02,x);} float back(float x){return smoothstep(uB-.02,uB+.22,x);}'
export default function Blame({ staged }: { staged?: boolean }) {
  const play = usePlay()
  const [wires, wm, balls, bm] = useMemo(() => {
    const max = (m: number[][]) => Math.max(...m.flat().map(Math.abs)) || 1, ts = NET.weights.flatMap((m, l) => { const c = m.map((r) => r.map((w, i) => w * PASS.t.a[l][i])), A = max(c), G = max(PASS.g.weights[l]); return m.flatMap((r, j) => r.map((_, i) => { const a = place(l, i), b = place(l + 1, j); return { at: (t: number): V3 => { const s = t * t * (3 - 2 * t); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s] }, v: [Math.abs(c[j][i]) / A, Math.abs(PASS.g.weights[l][j][i]) / G, 0] as V3, id: (l * 211 + j * 17 + i) % 97, layer: l } })) })
    const u = { uF: { value: 0 }, uB: { value: 9 }, uU: { value: 0 } }
    const wm = tubes(FRONT, 'float x=layer+t,o=on(x),k=back(x); R=.006+mix(.004+.03*v.x*o,.004+.055*v.y,k);', `float x=layer+t,o=on(x),k=back(x); vec3 c=mix(vec3(.45,.4,.75)*.2,mix(vec3(.2,.55,1.),vec3(.7,.97,1.),v.x)*(.12+1.1*v.x),o); c=mix(c,mix(vec3(1.,.36,.2),vec3(1.,.82,.4),v.y)*(.1+1.35*v.y),k);
      float f=exp(-pow((x-uF)*7.,2.)),q=exp(-pow((x-uB)*7.,2.)); c+=vec3(.75,.95,1.)*f*(.35+1.4*v.x)+vec3(1.,.66,.35)*q*(.35+1.6*v.y); float d=fract(t*1.5+(k>.5?1.:-1.)*uT*.5+id*.137); c+=c*1.6*smoothstep(.9,1.,d)*(1.-smoothstep(.985,1.,d))*max(o,k); c+=vec3(1.)*uU*(.12+.5*v.y); K=c; A=1.;`, u)
    const P: number[] = [], V: number[] = []; NET.sizes.forEach((n, l) => { const dl = l ? PASS.g.delta[l - 1] : [0, 0], M = Math.max(...dl.map(Math.abs)) || 1; for (let i = 0; i < n; i++) { P.push(...place(l, i)); V.push(l, Math.abs(l === L ? 1 : PASS.t.a[l][i]), Math.abs(dl[i]) / M) } })
    return [tubeGeometry(ts, 24, 5), wm, copies('ball', P.length / 3, { aP: [3, new Float32Array(P)], aV: [3, new Float32Array(V)] }, 28), solid(`attribute vec3 aP,aV; ${FRONT}`, `float o=on(aV.x),k=back(aV.x),f=exp(-pow((aV.x-uF)*3.,2.))+exp(-pow((aV.x-uB)*3.,2.)); C=aP; Z=vec3(aV.x>${L - 0.5}?.95:aV.x<.5?.62:.34+.3*mix(aV.y*o,aV.z,k))*(1.+.3*f); K=mix(mix(vec3(.34,.3,.6),mix(vec3(.25,.5,.95),vec3(.75,.97,1.),aV.y),o),mix(vec3(.6,.25,.3),vec3(1.,.62,.22),aV.z),k); E=.15+.5*max(o*aV.y,k*aV.z)+.5*f+uU*.4;`, u, false)]
  }, [])
  useFree(wires, wm, balls, bm)
  useFrame(() => {
    const { p, t } = play.current, u = wm.uniforms, loop = t % 8; let F = loop * 1.9 - 0.4, B = L + 0.4 - Math.max(0, loop - 3.2) * 1.7, U = 0
    if (loop > 7.2) { F *= 1 - ramp(loop, 7.2, 8); B += ramp(loop, 7.2, 8) * 9 }
    if (staged && p > 0.06) { F = ramp(p, 0.13, 0.34) * (L + 0.6) - 0.2; B = L + 0.5 - ramp(p, 0.42, 0.62) * (L + 1); U = Math.exp(-(((p - 0.76) / 0.035) ** 2)) }
    u.uF.value = F; u.uB.value = B; u.uU.value = U; u.uT.value = bm.uniforms.uT.value = t
  })
  return <><mesh geometry={wires} material={wm} frustumCulled={false} renderOrder={1} /><mesh geometry={balls} material={bm} frustumCulled={false} /><Word text="Input" at={[-L / 2 * 2.9, 1.85, 0]} /><Word text="Guess" at={[L / 2 * 2.9, 0.95, 0]} /></>
}
