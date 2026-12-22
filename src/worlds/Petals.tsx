import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { OneMinusSrcAlphaFactor, type Group } from 'three'
import { lm, PROMPTS } from '../engine/lm'
import type { TfTrace } from '../engine/transformer'
import { tubeGeometry, tubes, useFree, Word } from './parts'
import { ramp, usePlay, type V3 } from './stage'

export const LINE = lm.run(lm.split(PROMPTS[0].text))
export const HEADS = ['#FF3D86', '#FF8A2B', '#FFC52E', '#86DB3C', '#1FD8A8', '#2FA4FF', '#7A66FF', '#E25CFF']
/** The sentence is the axis. Each of the eight heads is one ring of petals, and each petal is a real attention weight. */
export default function Petals({ staged, tr = LINE, head = -1, row = -1 }: { staged?: boolean; tr?: TfTrace; /** Shows one head, or all with -1. */ head?: number; /** Shows what one word looks at. */ row?: number }) {
  const play = usePlay(), ring = useRef<Group>(null), T = tr.tokens.length, gap = Math.min(0.92, 12.4 / T), X = (i: number) => (i - (T - 1) / 2) * gap
  const geo = useMemo(() => tubeGeometry(tr.layers.flatMap((l, a) => l.heads.flatMap((h, b) => { const H = a * 4 + b, phi = (H / 8) * Math.PI * 2 + 0.2; return h.weights.flatMap((r, i) => r.flatMap((w, j) => { if (j >= i || w < 0.04) return []; const R = ((i - j) * gap) / 2, c = (X(i) + X(j)) / 2, y = 0.42 + R * 0.62; return [{ at: (t: number): V3 => { const th = Math.PI * t, s = Math.sin(th) * y; return [c - Math.cos(th) * R, s * Math.cos(phi), s * Math.sin(phi)] }, v: [w, i, j] as V3, id: H, layer: a }] })) })), 36, 5), [tr]) // eslint-disable-line
  const mat = useMemo(() => tubes(`uniform float uHead,uRow,uAll,uRest; float show(float id,vec3 v){ return mix((uHead<-.5?1.:1.-smoothstep(.0,.9,abs(id-uHead)))*(uRow<-.5?1.:max(uRest,exp(-pow(v.y-uRow,2.)*3.))),1.,uAll); }`, 'float k=show(id,v); R=(.004+.062*pow(v.x,.8))*(.35+.65*k);',
    `vec3 PAL[8]=vec3[8](${HEADS.map((h) => `vec3(${[1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(3)).join(',')})`).join(',')}); float k=show(id,v); K=PAL[int(id+.5)]; float d=fract(t*1.2-uT*(.22+.2*v.x)+v.y*.31+id*.17),g=smoothstep(.72,.98,d)*(1.-smoothstep(.98,1.,d)); K=mix(K,vec3(1.),g*.55); A=(.14+.78*v.x+g*(.2+.35*v.x))*(.05+.95*k);`, { uHead: { value: -1 }, uRow: { value: -1 }, uAll: { value: 1 }, uRest: { value: staged ? 0 : 0.34 } }), []); mat.blendDst = OneMinusSrcAlphaFactor
  useFree(geo); useFree(mat)
  const words = useMemo(() => tr.tokens.map((t) => (t === '<start>' ? 'start' : t)), [tr])
  useFrame(() => {
    const { p, t, dt } = play.current, u = mat.uniforms, k = 1 - Math.exp(-7 * dt); u.uT.value = t
    if (!staged) { // the ring turns until the chosen head stands upright
      if (ring.current && head >= 0) { const r = ring.current.rotation, to = -((head / 8) * Math.PI * 2 + 0.2), d = Math.atan2(Math.sin(to - r.x), Math.cos(to - r.x)); r.x += d * k }
      const all = head < 0 && row < 0 ? 1 : 0; u.uAll.value += (all - u.uAll.value) * k; if (head >= 0) u.uHead.value += (head - u.uHead.value) * (Math.abs(head - u.uHead.value) > 1 ? 1 : k); else u.uHead.value = -1; u.uRow.value = row < 0 ? -1 : u.uRow.value < 0 ? row : u.uRow.value + (row - u.uRow.value) * k; return }
    const sweep = ramp(p, 0.12, 0.2) * (1 - ramp(p, 0.36, 0.44)), last = ramp(p, 0.68, 0.76); u.uAll.value = 1 - Math.max(sweep, last); u.uHead.value = last > 0 ? 4 : -1; u.uRow.value = last > 0 ? T - 1 : 1 + ((p - 0.12) / 0.3) * (T - 2)
  })
  return <><group ref={ring}><mesh geometry={geo} material={mat} frustumCulled={false} /></group>{words.map((w, i) => <Word key={i + w} text={w} at={[X(i), 0, 0]} size={Math.min(0.46, gap * 0.5)} />)}</>
}
