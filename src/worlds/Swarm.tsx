import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { DataTexture, FloatType, NearestFilter, RGBAFormat } from 'three'
import { SURFACES } from '../engine/optim'
import { rng } from '../engine/rng'
import { field, ground, orbs, points, shape, useFree } from './parts'
import { ramp, usePlay } from './stage'

const { f, range } = SURFACES[4], TOP = f(range, range), SIZE = 5.2, TALL = 3.6, STEPS = 64
export const WALKERS = 1500, LR = 0.05
/** Every walker's whole path, worked out once: plain descent and momentum from the same random starts, with the same step size. */
export function walk(kind: 'sgd' | 'momentum', out?: Float32Array, row = 0) {
  const r = rng(3), heap = new Map<string, number>(); let best = 0
  for (let i = 0; i < WALKERS; i++) {
    let x = (r() * 2 - 1) * 1.95, y = (r() * 2 - 1) * 1.95, a = 0, b = 0
    for (let s = 0; s < STEPS; s++) {
      if (out) { const k = ((row + s) * WALKERS + i) * 4; out[k] = x / range; out[k + 1] = f(x, y) / TOP; out[k + 2] = y / range }
      const g = 0.4 * x + Math.sin(5 * x), h = 0.4 * y + Math.sin(5 * y); if (kind === 'sgd') { a = g; b = h } else { a = 0.9 * a + g; b = 0.9 * b + h } x -= LR * a; y -= LR * b
    }
    const end = Math.hypot(x, y) < 0.25; if (end) best++; const key = `${Math.round(x / 1.2)},${Math.round(y / 1.2)}`, rank = (heap.get(key) ?? 0) + 1; heap.set(key, rank); if (out) for (let s = 0; s < STEPS; s++) out[((row + s) * WALKERS + i) * 4 + 3] = end ? rank : -rank
  }
  return best
}
const TAIL = 7
export default function Swarm({ staged }: { staged?: boolean }) {
  const play = usePlay()
  const [land, skin, geo, mat, tex] = useMemo(() => {
    const land = field(170), d = new Float32Array(WALKERS * STEPS * 2 * 4); shape(land, 'aA', (x, y) => f(x * range, y * range) / TOP); walk('sgd', d); walk('momentum', d, STEPS)
    const tex = new DataTexture(d, WALKERS, STEPS * 2, RGBAFormat, FloatType); tex.magFilter = tex.minFilter = NearestFilter; tex.needsUpdate = true
    const n = WALKERS * TAIL, I = new Float32Array(n * 2); for (let i = 0; i < n; i++) { I[i * 2] = i % WALKERS; I[i * 2 + 1] = Math.floor(i / WALKERS) }
    const mat = orbs('attribute vec2 aI; uniform sampler2D uD; uniform float uS,uRow,uLift;', `float s=clamp(uS-aI.y*.55,0.,${STEPS - 1}.),i=floor(s); vec4 a=texelFetch(uD,ivec2(int(aI.x),int(uRow+i)),0),b=texelFetch(uD,ivec2(int(aI.x),int(uRow+min(${STEPS - 1}.,i+1.))),0),q=mix(a,b,s-i); float e=fract(aI.x*.61803);
      P=vec3(q.x*${SIZE.toFixed(1)},q.y*${TALL.toFixed(1)}+.05+uLift*(.7+1.6*e+.18*sin(uT*1.4+e*40.)),q.z*${SIZE.toFixed(1)}); float done=smoothstep(28.,48.,uS); K=mix(vec3(1.,.93,.7),a.w>0.?vec3(1.,.8,.22):vec3(1.,.42,.6),done); float k=1.-aI.y/${TAIL}.; R=.062*k; H=.4*k; float z=e*2.-1.,th=e*911.; P+=vec3(sqrt(1.-z*z)*cos(th),abs(z)*.8,sqrt(1.-z*z)*sin(th))*.078*pow(abs(a.w),.3333)*done; if(aI.y>.5){ R=.05*k*(1.-done); H=1.; K=mix(vec3(.3,.8,1.),vec3(1.,.95,.7),k)*(.08+.5*k*k); } else { R=.05; } if(aI.y>.5&&uS-aI.y*.55<=0.) R=0.;`, { uD: { value: tex }, uS: { value: 0 }, uRow: { value: 0 }, uLift: { value: 0 } })
    return [land, ground(['#7FF3FF', '#2C9BFF', '#2A4FE0', '#3A1FA0'], SIZE, TALL, 11), points({ position: [3, new Float32Array(n * 3)], aI: [2, I] }), mat, tex]
  }, [])
  useFree(land, skin, geo, mat, tex)
  useFrame(() => {
    const { p, t, px } = play.current, u = mat.uniforms, loop = (t % 9) / 9, free = Math.min(STEPS - 1, Math.max(0, loop - 0.16) * 1.6 * STEPS)
    let s = free, row = Math.floor(t / 9) % 2, lift = 1 - ramp(loop, 0.06, 0.16)
    if (staged && p > 0.06) { row = p > 0.62 ? 1 : 0; const q = row ? ramp(p, 0.7, 0.92) : ramp(p, 0.32, 0.56); s = q * q * (STEPS - 1); lift = row ? 1 - ramp(p, 0.66, 0.71) : 1 - ramp(p, 0.27, 0.33) }
    u.uS.value = s; u.uRow.value = row * STEPS; u.uLift.value = lift; u.uT.value = t; u.uPx.value = px; skin.uniforms.uT.value = t
  })
  return <group position={[0, -1.5, 0]}><mesh geometry={land} material={skin} frustumCulled={false} /><points geometry={geo} material={mat} frustumCulled={false} /></group>
}
