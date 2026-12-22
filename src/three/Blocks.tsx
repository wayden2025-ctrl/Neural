import { useEffect, useLayoutEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import type { InstancedBufferAttribute } from 'three'
import { copies, glsl, solid, useFree } from '../worlds/parts'

/** Thousands of small blocks in one draw. A block's length is its number, and new numbers ease in instead of jumping. */
export function Blocks({ at, v, tall, face = 'up', colors, signed = false }: { /** x, y, z, width and depth of each block. */ at: Float32Array; v: Float32Array; tall: number; /** Which way blocks grow: up, or toward the front of a map. */ face?: 'up' | 'front'; colors: [low: string, mid: string, high: string]; /** Positive numbers take the high color and negative ones the low color. */ signed?: boolean }) {
  const n = at.length / 5, invalidate = useThree((s) => s.invalidate)
  const geo = useMemo(() => { const P = new Float32Array(n * 3), S = new Float32Array(n * 2); for (let i = 0; i < n; i++) { P.set([at[i * 5], at[i * 5 + 1], at[i * 5 + 2]], i * 3); S.set([at[i * 5 + 3], at[i * 5 + 4]], i * 2) } return copies('box', n, { aP: [3, P], aS: [2, S], aV: [2, new Float32Array(n * 2)] }) }, [at, n])
  const mat = useMemo(() => solid('attribute vec3 aP; attribute vec2 aS,aV; uniform float uM,uTall;', `float m=smoothstep(0.,1.,uM),v=mix(aV.x,aV.y,m),a=min(1.,abs(v)),h=.02+uTall*a; ${face === 'up' ? 'Z=vec3(aS.x*.88,h,aS.y*.9); C=aP+vec3(0.,h*.5,0.);' : 'float q=.36+.56*smoothstep(.02,.3,a); Z=vec3(h,aS.x*q,aS.y*q); C=aP-vec3(h*.5,0.,0.);'}
    ${signed ? `K=mix(${glsl(colors[1])},v>0.?${glsl(colors[2])}:${glsl(colors[0])},sqrt(a));` : `K=a<.5?mix(${glsl(colors[0])},${glsl(colors[1])},a*2.):mix(${glsl(colors[1])},${glsl(colors[2])},a*2.-1.);`} E=.14+.3*a;`, { uM: { value: 0 }, uTall: { value: tall } }), []) // eslint-disable-line
  useFree(geo); useFree(mat)
  useLayoutEffect(() => {
    const A = geo.getAttribute('aV') as InstancedBufferAttribute, d = A.array as Float32Array, m = mat.uniforms.uM.value, e = m * m * (3 - 2 * m)
    for (let i = 0; i < n; i++) { d[i * 2] += (d[i * 2 + 1] - d[i * 2]) * e; d[i * 2 + 1] = v[i] } A.needsUpdate = true; mat.uniforms.uM.value = 0; invalidate()
  }, [geo, v, n, mat, invalidate])
  useEffect(() => { mat.uniforms.uTall.value = tall; invalidate() }, [tall, mat, invalidate])
  useFrame((_, dt) => { const u = mat.uniforms.uM; if (u.value < 1) { u.value = Math.min(1, u.value + Math.min(dt, 0.05) * 1.9); invalidate() } })
  return <mesh geometry={geo} material={mat} frustumCulled={false} />
}
