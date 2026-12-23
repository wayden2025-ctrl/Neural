import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, Color, DoubleSide, NormalBlending, ShaderMaterial } from 'three'

const UV = 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }'
function useMat(color: string, frag: string, add: boolean, speed: number) {
  const m = useMemo(() => new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, blending: add ? AdditiveBlending : NormalBlending, uniforms: { uT: { value: 0 }, uC: { value: new Color().setStyle(color, '') } }, vertexShader: UV, fragmentShader: `uniform float uT; uniform vec3 uC; varying vec2 vU; void main(){ ${frag} }` }), [color, frag, add])
  useEffect(() => () => m.dispose(), [m]); useFrame(({ clock }) => { m.uniforms.uT.value = clock.elapsedTime * speed })
  return m
}
/** A thin ring marked like a dial, with two lights running round it and their tails. */
const RING = 'float a=fract(vU.x-uT), b=fract(vU.x-uT+.5); float tail=exp(-(1.-a)*16.)+.7*exp(-(1.-b)*22.); float tick=step(.82,fract(vU.x*96.)); gl_FragColor=vec4(mix(uC,vec3(1.),min(1.,tail)),.13+.16*tick+.85*tail);'
function Ring({ r, tilt, color, speed, add }: { r: number; tilt: [number, number, number]; color: string; speed: number; add: boolean }) {
  const m = useMat(color, RING, add, speed)
  return <mesh rotation={tilt} material={m}><torusGeometry args={[r, r * 0.0032, 6, 260]} /></mesh>
}
export function Orbits({ r, color = '#FFFFFF', add = true }: { r: number; color?: string; add?: boolean }) {
  return <><Ring r={r} tilt={[Math.PI / 2 + 0.22, 0.12, 0]} color={color} speed={0.07} add={add} /><Ring r={r * 1.16} tilt={[Math.PI / 2 - 0.34, -0.2, 0]} color={color} speed={-0.045} add={add} /><Ring r={r * 1.34} tilt={[Math.PI / 2 + 0.08, 0.3, 0]} color={color} speed={0.03} add={add} /></>
}
/** Rings and spokes under a model, with a pulse moving outward, so it stands on something. */
const FLOOR = 'vec2 p=vU*2.-1.; float d=length(p); if(d>1.) discard; float f=d*9., w=max(fwidth(f),1e-4), ring=1.-smoothstep(.6,1.8,abs(fract(f-.5)-.5)/w); float g=atan(p.y,p.x)*5.7296, v=max(fwidth(g),1e-4), spoke=(1.-smoothstep(.6,1.8,abs(fract(g-.5)-.5)/v))*step(.2,d)*step(v,.5); float pulse=exp(-pow((d-fract(uT))*11.,2.)); float fade=pow(1.-d,1.3); gl_FragColor=vec4(uC,fade*(.55*ring+.25*spoke+.5*pulse+.05));'
export function Floor({ y, r, color = '#FFFFFF' }: { y: number; r: number; color?: string }) {
  const m = useMat(color, FLOOR, false, 0.22)
  return <mesh position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]} material={m} renderOrder={-1}><planeGeometry args={[r * 2, r * 2]} /></mesh>
}
