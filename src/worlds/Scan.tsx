import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group, InstancedBufferAttribute } from 'three'
import { filter3, KERNELS } from '../engine/digits'
import { sampleScene } from '../labs/FilterLab'
import { copies, solid, useFree } from './parts'
import { usePlay } from './stage'

/** Every block is one pixel of the lab's picture. Behind the moving filter, blocks take the height and color of the filter's real output. */
const SHOW = ['vertical', 'horizontal', 'outline', 'blur'].map((id) => KERNELS.find((k) => k.id === id)!), WIDE = 11.4
export default function Scan() {
  const play = usePlay(), tool = useRef<Group>(null), s = useRef({ k: 0, x: 0 })
  const [geo, mat, outs, kgeo, kmat, H] = useMemo(() => {
    const img = sampleScene(), w = 150, h = Math.round((w * img.h) / img.w), g = new Float32Array(w * h), c = WIDE / w
    for (let i = 0; i < w * h; i++) { const x = Math.min(img.w - 1, Math.floor((((i % w) + 0.5) / w) * img.w)), y = Math.min(img.h - 1, Math.floor(((Math.floor(i / w) + 0.5) / h) * img.h)); g[i] = img.data[y * img.w + x] }
    const outs = SHOW.map((k) => filter3(g, w, h, k.k)), P = new Float32Array(w * h * 3), V = new Float32Array(w * h * 2); for (let i = 0; i < w * h; i++) { P.set([((i % w) - (w - 1) / 2) * c, (Math.floor(i / w) - (h - 1) / 2) * c, g[i]], i * 3); V.set([g[i], outs[0][i]], i * 2) }
    const mat = solid('attribute vec3 aP; attribute vec2 aV; uniform float uX,uSign;', `float d=uX-aP.x,m=smoothstep(-.05,.5,d),e=exp(-d*d*9.),r=aV.y,a=min(1.,abs(r)),b=smoothstep(0.,1.,clamp(uT*1.4-(aP.x+5.7)*.06-fract(aP.y*3.1)*.3,0.,1.));
      vec3 pic=mix(vec3(.05,.2,.24),vec3(.86,1.,.93),aP.z),res=uSign>.5?mix(vec3(.05,.15,.2),r>0.?vec3(.3,.78,1.):vec3(1.,.55,.25),sqrt(a)):mix(vec3(.05,.2,.24),vec3(.86,1.,.93),clamp(r,0.,1.)); float h=mix(.08+aP.z*1.1,.08+(uSign>.5?a:clamp(r,0.,1.))*1.35,m)+e*.3; K=mix(pic,res,m); E=.12+mix(.12,a*.5,m)+e*.6; Z=vec3(${(c * 0.93).toFixed(4)},h*b+.001,${(c * 0.93).toFixed(4)}); C=vec3(aP.x,h*b*.5,aP.y);`, { uX: { value: -9 }, uSign: { value: 1 } })
    const kP = new Float32Array(27), kV = new Float32Array(9); for (let i = 0; i < 9; i++) kP.set([((i % 3) - 1) * 0.5, 0, (Math.floor(i / 3) - 1) * 0.5], i * 3); kV.set(SHOW[0].k)
    return [copies('box', w * h, { aP: [3, P], aV: [2, V] }), mat, outs, copies('box', 9, { aP: [3, kP], aV: [1, kV] }), solid('attribute vec3 aP; attribute float aV;', 'C=aP; Z=vec3(.45,.16+.05*abs(aV),.45); K=aV>.01?vec3(.3,.74,1.):aV<-.01?vec3(1.,.55,.25):vec3(.92); E=.4;'), h * c] as const
  }, [])
  useFree(geo, mat, kgeo, kmat)
  useFrame(() => {
    const { t } = play.current, u = mat.uniforms, q = (t % 7) / 7, k = Math.floor(t / 7) % SHOW.length, x = -WIDE / 2 - 1.6 + Math.min(1, q / 0.62) * (WIDE + 3.2) - (q > 0.86 ? ((q - 0.86) / 0.14) ** 2 * (WIDE + 3.6) : 0)
    if (k !== s.current.k) { s.current.k = k; const a = geo.getAttribute('aV') as InstancedBufferAttribute, d = a.array as Float32Array, o = outs[k]; for (let i = 0; i < o.length; i++) d[i * 2 + 1] = o[i]; a.needsUpdate = true; const b = kgeo.getAttribute('aV') as InstancedBufferAttribute; (b.array as Float32Array).set(SHOW[k].k.map((v) => (SHOW[k].id === 'blur' ? v * 8 : v))); b.needsUpdate = true; u.uSign.value = SHOW[k].id === 'blur' ? 0 : 1 }
    u.uX.value = x; u.uT.value = t; if (tool.current) { tool.current.position.set(x, 1.9 + Math.sin(t * 2) * 0.05, Math.sin(t * 1.9) * (H / 2 - 0.8)); tool.current.visible = Math.abs(x) < WIDE / 2 + 1 && q < 0.86 }
  })
  return <group rotation={[0.1, 0, 0]} position={[0, -0.4, 0]}><mesh geometry={geo} material={mat} frustumCulled={false} /><group ref={tool}><mesh geometry={kgeo} material={kmat} frustumCulled={false} /></group></group>
}
