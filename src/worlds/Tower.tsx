import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { copies, solid, tubeGeometry, tubes, useFree, Word } from './parts'
import { usePlay, type V3 } from './stage'
import { LINE } from './Petals'

/** Five floors of real numbers: one row per word, 64 per row. The threads between floors are attention, carrying facts between words. */
const FLOORS = [LINE.layers[0].input, LINE.layers[0].afterAttn, LINE.layers[0].output, LINE.layers[1].afterAttn, LINE.layers[1].output], T = LINE.tokens.length, CX = 0.105, CZ = 0.3, GAP = 1.75
const at = (f: number, i: number, k: number): V3 => [(k - 31.5) * CX, (f - 2) * GAP, (i - (T - 1) / 2) * CZ]
export default function Tower() {
  const play = usePlay()
  const [geo, mat, wires, wm] = useMemo(() => {
    const n = FLOORS.length * T * 64, P = new Float32Array(n * 3), V = new Float32Array(n * 3); let q = 0
    FLOORS.forEach((m, f) => { const M = [...m.flatMap((r) => [...r].map(Math.abs))].sort((a, b) => a - b)[Math.floor(T * 64 * 0.97)] || 1; m.forEach((r, i) => r.forEach((v, k) => { P.set(at(f, i, k), q * 3); V.set([Math.max(-1, Math.min(1, v / M)), f, i], q * 3); q++ })) })
    const mat = solid('attribute vec3 aP,aV;', `float v=abs(aV.x),w=exp(-pow((aV.y-mod(uT*.55,6.5)+.8+aP.x*.05)*2.4,2.)),b=smoothstep(0.,1.,clamp(uT*1.3-aV.y*.35-fract(aP.x*2.3+aV.z*.37)*.6,0.,1.)); Z=vec3(.085,.04+.85*v*(1.+.25*w),.23)*vec3(1.,b,1.); C=aP+vec3(0.,Z.y*.5+(1.-b)*2.,0.); K=mix(vec3(.3,.14,.42),aV.x>0.?vec3(.36,.72,1.):vec3(1.,.52,.26),sqrt(v)); E=.12+v*(.2+.75*w);`)
    const ts = [0, 1].flatMap((l) => { const f = l ? 2 : 0, H = LINE.layers[l].heads; return Array.from({ length: T }, (_, i) => Array.from({ length: i }, (_, j) => ({ i, j, w: Math.max(...H.map((h) => h.weights[i][j])) }))).flat().filter((e) => e.w > 0.25).flatMap(({ i, j, w }) => [-1, 1].map((s) => { const a = at(f, j, s < 0 ? -3 : 66), b = at(f + 1, i, s < 0 ? -3 : 66); return { at: (t: number): V3 => { const e = t * t * (3 - 2 * t); return [a[0] + s * Math.sin(t * Math.PI) * 1.1, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * e] }, v: [w, i, j] as V3, id: (i * 13 + j * 7) % 31, layer: l } })) })
    const wm = tubes('', 'R=.008+.035*v.x;', 'float d=fract(t-uT*.35+id*.13),g=smoothstep(.7,.97,d)*(1.-smoothstep(.97,1.,d)); K=mix(vec3(1.,.72,.35),vec3(1.),g); A=(.12+.45*v.x)*(1.+3.*g)*smoothstep(1.5,3.,uT);')
    return [copies('box', n, { aP: [3, P], aV: [3, V] }), mat, tubeGeometry(ts, 24, 5), wm]
  }, [])
  useFree(geo, mat, wires, wm)
  useFrame(() => { mat.uniforms.uT.value = wm.uniforms.uT.value = play.current.t })
  return <><mesh geometry={geo} material={mat} frustumCulled={false} /><mesh geometry={wires} material={wm} frustumCulled={false} />{LINE.tokens.map((w, i) => <Word key={i} text={w === '<start>' ? 'start' : w} at={[-4.1, -2 * GAP + 0.1, at(0, i, 0)[2]]} size={0.3} />)}</>
}
