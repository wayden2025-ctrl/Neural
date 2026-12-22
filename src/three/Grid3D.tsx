import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, Vector3, type Group, type InstancedBufferAttribute, type Intersection, type Raycaster } from 'three'
import type { Q, World } from '../engine/gridworld'
import { copies, solid, useFree } from '../worlds/parts'
import { Label } from './Label'
import { Scene } from './Scene'

const U = 1
/** The grid as a landscape. Each column is as tall as the best value the agent has learned for that square. */
export default function Grid3D(p: { world: World; q: Q; ver: number; pos: number; path: number[]; onPick: (cell: number) => void }) {
  return <Scene label="Grid world in 3D" height={520} camera={[3.4, 8.4, 8.8]} target={[0, 0.4, 0]} alive fallback="3D is unavailable here. Switch to the 2D view for the same live world."><Land key={p.world.w + 'x' + p.world.h} {...p} /></Scene>
}
function Land({ world: M, q, ver, pos, path, onPick }: Parameters<typeof Grid3D>[0]) {
  const n = M.cells.length, xz = (i: number) => [((i % M.w) - (M.w - 1) / 2) * U, (Math.floor(i / M.w) - (M.h - 1) / 2) * U] as const
  const now = useRef(new Float32Array(n).fill(0.01)), goal = useRef(new Float32Array(n)), ball = useRef<Group>(null), hop = useRef({ from: pos, to: pos, f: 1 }), clock = useRef(0)
  const [geo, mat] = useMemo(() => {
    const P = new Float32Array(n * 2); for (let i = 0; i < n; i++) P.set(xz(i), i * 2)
    return [copies('box', n, { aP: [2, P], aH: [4, new Float32Array(n * 4)] }), solid('attribute vec2 aP; attribute vec4 aH;', `float h=aH.x,v=aH.y,kind=aH.z,s=aH.w; C=vec3(aP.x,h*.5,aP.y); Z=vec3(.93,h,.93); K=v<0.?mix(vec3(.24,.25,.5),vec3(.85,.22,.3),min(1.,-v)):mix(vec3(.24,.25,.5),mix(vec3(.95,.45,.2),vec3(1.,.86,.36),smoothstep(.35,.95,v)),smoothstep(0.,.3,v)); E=.05+.1*abs(v);
      if(kind>.5&&kind<1.5){ K=vec3(.42,.47,.74); E=.02; } else if(kind>1.5&&kind<2.5){ K=vec3(1.,.16,.24); E=.7+.18*sin(uT*2.); } else if(kind>2.5){ K=vec3(.2,.95,.6); E=.45; } if(s>0.){ float g=fract(uT*.4-s*.06); K=mix(K,vec3(.2,.9,.68),.82); E+=.05+.45*smoothstep(.72,1.,g); }`)]
  }, []) // eslint-disable-line -- remounted when the size changes
  useFree(geo, mat)
  useEffect(() => {
    const H = geo.getAttribute('aH') as InstancedBufferAttribute, d = H.array as Float32Array, on = new Map(path.map((c, i) => [c, i + 1]))
    M.cells.forEach((c, i) => { const v = Math.max(...q[i]), k = c === 'wall' ? 1 : c === 'pit' ? 2 : c === 'goal' ? 3 : 0; goal.current[i] = k === 1 ? 0.85 : k === 2 ? 0.06 : k === 3 ? 2.6 : 0.14 + 2.3 * Math.max(0, v); d[i * 4 + 1] = k ? 0 : v; d[i * 4 + 2] = k; d[i * 4 + 3] = k ? 0 : (on.get(i) ?? 0) }); H.needsUpdate = true
  }, [M, q, ver, path, geo])
  useEffect(() => { const h = hop.current; h.from = h.to; h.to = pos; h.f = Math.abs((h.from % M.w) - (pos % M.w)) + Math.abs(Math.floor(h.from / M.w) - Math.floor(pos / M.w)) > 1 ? 1 : 0 }, [pos, ver, M.w])
  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05), k = 1 - Math.exp(-9 * dt), H = geo.getAttribute('aH') as InstancedBufferAttribute, d = H.array as Float32Array, a = now.current, h = hop.current; clock.current += dt
    for (let i = 0; i < n; i++) { const late = Math.min(1, Math.max(0, clock.current * 2.4 - (i % M.w) * 0.09)); a[i] += (goal.current[i] * late - a[i]) * k; d[i * 4] = Math.max(0.01, a[i]) } H.needsUpdate = true; mat.uniforms.uT.value += dt
    h.f = Math.min(1, h.f + dt * 9); const e = h.f * h.f * (3 - 2 * h.f), A = xz(h.from), B = xz(h.to); ball.current?.position.set(A[0] + (B[0] - A[0]) * e, a[h.from] * (1 - e) + a[h.to] * e + 0.27 + Math.sin(h.f * Math.PI) * 0.35, A[1] + (B[1] - A[1]) * e)
  })
  const ray = useMemo(() => { const lo = new Vector3(), hi = new Vector3(), at = new Vector3(), box = { min: lo, max: hi }; return function (this: object, r: Raycaster, hits: Intersection[]) { for (let i = 0; i < n; i++) { const [x, z] = xz(i); lo.set(x - 0.47, 0, z - 0.47); hi.set(x + 0.47, now.current[i], z + 0.47); if (r.ray.intersectBox(box as never, at)) hits.push({ distance: at.distanceTo(r.ray.origin), point: at.clone(), object: this as never, index: i }) } } }, []) // eslint-disable-line
  const g = xz(M.cells.indexOf('goal')), s = xz(M.cells.indexOf('start'))
  return <>
    <mesh geometry={geo} material={mat} frustumCulled={false} raycast={ray as never} onClick={(e) => { e.stopPropagation(); if (e.delta <= 4) onPick(e.index!) }} />
    <group ref={ball}><mesh><sphereGeometry args={[0.25, 32, 24]} /><meshStandardMaterial color="#E9F6FF" emissive="#7FD0FF" emissiveIntensity={0.55} roughness={0.25} /></mesh></group>
    <mesh position={[g[0], 5, g[1]]}><cylinderGeometry args={[0.6, 0.36, 5, 28, 1, true]} /><shaderMaterial transparent depthWrite={false} side={2} blending={AdditiveBlending} vertexShader="varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }" fragmentShader="varying vec2 vU; void main(){ float a=pow(1.-vU.y,2.)*.5; gl_FragColor=vec4(vec3(.35,1.,.7)*a,a); }" /></mesh>
    <Label at={[g[0], 2.75, g[1]]} side="above">Goal</Label><Label at={[s[0], 0.3, s[1] + 0.62]}>Start</Label>
  </>
}
