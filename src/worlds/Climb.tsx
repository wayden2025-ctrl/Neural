import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, DynamicDrawUsage, type BufferAttribute } from 'three'
import W from '../models/worlds.json'
import { ACTIONS, parseWorld } from '../engine/gridworld'
import { rng } from '../engine/rng'
import { copies, orbs, points, solid, useFree } from './parts'
import { ramp, usePlay, type V3 } from './stage'

const M = parseWorld(W.map), U = 0.72, WALK = 70, UPTO = W.values.length - 1, xy = (i: number) => [((i % M.w) - (M.w - 1) / 2) * U, (Math.floor(i / M.w) - (M.h - 1) / 2) * U]
const go = (i: number, a: number) => { const x = (i % M.w) + ACTIONS[a].dx, y = Math.floor(i / M.w) + ACTIONS[a].dy, n = y * M.w + x; return x < 0 || y < 0 || x >= M.w || y >= M.h || M.cells[n] === 'wall' ? i : n }
/** Column height is the best value the agent has learned for that square, at six moments of its training. */
const tall = (i: number, k: number) => { const c = M.cells[i]; if (c === 'wall') return 0.75; if (c === 'pit') return 0.05; if (c === 'goal') return 3.3; const a = Math.floor(k), f = k - a; return 0.12 + 2.9 * (W.values[a][i] * (1 - f) + W.values[Math.min(UPTO, a + 1)][i] * f) }
export default function Climb({ staged }: { staged?: boolean }) {
  const play = usePlay()
  const [geo, mat, dots, dm, agents] = useMemo(() => {
    const n = M.cells.length, P = new Float32Array(n * 3), A = new Float32Array(n * 3), B = new Float32Array(n * 3), r = rng(6), known = M.cells.map((_, i) => i).filter((i) => W.values[UPTO][i] > 0.05 && M.cells[i] !== 'goal' && M.cells[i] !== 'pit')
    M.cells.forEach((c, i) => { const [x, z] = xy(i), k = W.route.indexOf(i); P.set([x, z, c === 'wall' ? 1 : c === 'pit' ? 2 : c === 'goal' ? 3 : 0], i * 3); A.set([W.values[0][i], W.values[1][i], W.values[2][i]], i * 3); B.set([W.values[3][i], W.values[4][i], k < 0 ? W.values[5][i] : W.values[5][i] + 2 + k * 2], i * 3) })
    // Two sets of walks from the same squares: aimless ones for early training, learned ones for the end.
    const agents = Array.from({ length: WALK }, (_, q) => { const s = known[Math.floor(r() * known.length)], lost = [s], wise = [s]; for (let i = 0; i < 26; i++) { const o = [0, 1, 2, 3].map((a) => go(lost.at(-1)!, a)).filter((v) => M.cells[v] !== 'pit' && M.cells[v] !== 'goal'); lost.push(o[Math.floor(r() * o.length)] ?? s) } for (let i = 0; i < 40 && M.cells[wise.at(-1)!] !== 'goal'; i++) wise.push(go(wise.at(-1)!, W.best[wise.at(-1)!])); return { lost, wise, off: r() * 20, q } })
    const mat = solid('attribute vec3 aP,aA,aB; uniform float uK,uRoute; float val(float k){ float r=mod(aB.z,2.); return k<1.?mix(aA.x,aA.y,k):k<2.?mix(aA.y,aA.z,k-1.):k<3.?mix(aA.z,aB.x,k-2.):k<4.?mix(aB.x,aB.y,k-3.):mix(aB.y,r,k-4.); }', `float v=val(uK),kind=aP.z,h=.12+2.9*v; K=mix(vec3(.2,.2,.42),mix(vec3(.95,.45,.2),vec3(1.,.86,.36),smoothstep(.35,.95,v)),smoothstep(.0,.3,v)); E=.1+.3*v;
      if(kind>.5&&kind<1.5){ h=.75; K=vec3(.34,.38,.62); E=.02; } else if(kind>1.5&&kind<2.5){ h=.05; K=vec3(1.,.16,.24); E=.75+.2*sin(uT*2.); } else if(kind>2.5){ h=3.3; K=vec3(.2,.95,.6); E=.5; }
      float s=floor(aB.z*.5)-1.,on=step(0.,s)*uRoute*smoothstep(0.,1.,uRoute*24.-s); K=mix(K,vec3(.62,1.,.86),on*.75); E+=on*.12; float b=smoothstep(0.,1.,clamp(uT*1.6-length(aP.xy)*.12,0.,1.)); Z=vec3(${(U * 0.92).toFixed(3)},h*b+.001,${(U * 0.92).toFixed(3)}); C=vec3(aP.x,h*b*.5-(1.-b)*2.,aP.y);`, { uK: { value: 0 }, uRoute: { value: 0 } })
    const dots = points({ position: [3, new Float32Array(WALK * 6 * 3)], aK: [1, Float32Array.from({ length: WALK * 6 }, (_, i) => i % 6)] }); (dots.getAttribute('position') as BufferAttribute).setUsage(DynamicDrawUsage)
    return [copies('box', n, { aP: [3, P], aA: [3, A], aB: [3, B] }), mat, dots, orbs('attribute float aK; uniform float uWise;', 'float k=1.-aK/6.; if(aK>.5){ K=mix(vec3(.45,.75,1.),vec3(1.,.95,.6),uWise)*(.15+.55*k); R=.1*k; H=1.; } else { K=mix(vec3(.6,.86,1.),vec3(1.,1.,.94),uWise); R=.115; H=.5; }', { uWise: { value: 0 } }), agents]
  }, [])
  useFree(geo, mat, dots, dm)
  useFrame(() => {
    const { p, t, px } = play.current, loop = (t % 16) / 16; let k = ramp(loop, 0.06, 0.62) * UPTO * (1 - ramp(loop, 0.94, 1)), route = ramp(loop, 0.62, 0.8) * (1 - ramp(loop, 0.92, 0.97))
    if (staged && p > 0.06) { k = ramp(p, 0.36, 0.6) * UPTO; route = ramp(p, 0.68, 0.84) }
    const wise = ramp(k, UPTO - 1.6, UPTO - 0.4); mat.uniforms.uK.value = k; mat.uniforms.uRoute.value = route; mat.uniforms.uT.value = dm.uniforms.uT.value = t; dm.uniforms.uPx.value = px; dm.uniforms.uWise.value = wise
    const a = dots.getAttribute('position') as BufferAttribute, d = a.array as Float32Array
    for (const g of agents) for (let q = 0; q < 6; q++) {
      const path = wise > 0.5 ? g.wise : g.lost, s = Math.max(0, ((t * 2.6 + g.off) % (path.length + 1.5)) - q * 0.11), i = Math.min(path.length - 1, Math.floor(s)), j = Math.min(path.length - 1, i + 1), f = Math.min(1, s - i), e = f * f * (3 - 2 * f), A = xy(path[i]), B = xy(path[j]), n = (g.q * 6 + q) * 3
      d[n] = A[0] + (B[0] - A[0]) * e; d[n + 2] = A[1] + (B[1] - A[1]) * e; d[n + 1] = tall(path[i], k) * (1 - e) + tall(path[j], k) * e + 0.16 + (path[i] !== path[j] ? Math.sin(f * Math.PI) * 0.3 : 0)
    }
    a.needsUpdate = true
  })
  const goal = xy(M.cells.indexOf('goal')) as [number, number], beam: V3 = [goal[0], 6.8, goal[1]]
  return <group position={[0, -1.1, 0]}><mesh geometry={geo} material={mat} frustumCulled={false} /><points geometry={dots} material={dm} frustumCulled={false} /><mesh position={beam}><cylinderGeometry args={[0.55, 0.3, 7, 28, 1, true]} /><shaderMaterial transparent depthWrite={false} side={2} blending={AdditiveBlending} vertexShader="varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }" fragmentShader="varying vec2 vU; void main(){ float a=pow(1.-vU.y,2.)*.55; gl_FragColor=vec4(vec3(.35,1.,.7)*a,a); }" /></mesh></group>
}
