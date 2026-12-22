import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { DoubleSide, Matrix3, Matrix4, Quaternion, ShaderMaterial, Vector3 } from 'three'
import W from '../models/worlds.json'
import { dataset, type Net } from '../engine/mlp'
import { copies, field, LIT, solid, useFree } from './parts'
import { ramp, usePlay } from './stage'

/** The sheet is every possible input. Its bent shape is what the three hidden neurons of a trained network output for it. */
export const RINGS = dataset('circles', 0.1, 220)
const N = W.fold as unknown as Net, [w, v] = N.weights, b = N.biases, S = 3.5, len = Math.hypot(...v[0])
const turn = new Quaternion().setFromUnitVectors(new Vector3(...v[0]).normalize(), new Vector3(0, 1, 0)), bent = ([x, y]: number[]) => new Vector3(...w.map((r, i) => Math.tanh(r[0] * x + r[1] * y + b[0][i])) as [number, number, number]).applyQuaternion(turn)
const mid = RINGS.reduce((s, q) => s.add(bent(q.x)), new Vector3()).divideScalar(RINGS.length)
const uniforms = () => ({ uF: { value: 0 }, uCut: { value: 0 }, uW: { value: new Matrix3().set(w[0][0], w[0][1], b[0][0], w[1][0], w[1][1], b[0][1], w[2][0], w[2][1], b[0][2]) }, uR: { value: new Matrix3().setFromMatrix4(new Matrix4().makeRotationFromQuaternion(turn)) }, uO: { value: new Vector3(-mid.x, b[1][0] / len, -mid.z) } })
const FOLD = `uniform float uF,uCut; uniform mat3 uW,uR; uniform vec3 uO;
  vec3 at(vec2 q){ float m=clamp(uF*1.4-.4*min(1.,length(q)*.7),0.,1.); m=m*m*(3.-2.*m); vec3 h=(uR*tanh(uW*vec3(q,1.))+uO)*${S.toFixed(1)}; return mix(vec3(q.x*4.1,0.,q.y*4.1),h,m)+vec3(0.,sin(m*3.14159)*.35*cos(q.x*3.+uT*.6)*cos(q.y*3.),0.); }`
export default function Fold({ staged }: { staged?: boolean }) {
  const play = usePlay()
  const [sheet, skin, balls, dots, glass] = useMemo(() => {
    const u = uniforms(), A = new Float32Array(RINGS.length * 3); RINGS.forEach((s, i) => A.set([s.x[0], s.x[1], s.y], i * 3))
    const skin = new ShaderMaterial({ side: DoubleSide, uniforms: { uT: { value: 0 }, ...u },
      vertexShader: `uniform float uT; ${FOLD} varying vec3 vN,vV,vP; varying vec2 vQ; void main(){ vec2 q=position.xz*1.28; vec3 P=at(q),a=at(q+vec2(.012,0.)),b=at(q+vec2(0.,.012)); vN=normalize(normalMatrix*cross(b-P,a-P)); vP=P; vQ=q; vec4 mv=modelViewMatrix*vec4(P,1.); vV=-mv.xyz; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform float uT,uCut,uF; varying vec3 vN,vV,vP; varying vec2 vQ; ${LIT}
        void main(){ float side=smoothstep(-.12,.12,vP.y)*uF, k=min(1.,uF*1.2); vec3 flatc=mix(vec3(.36,.24,.86),vec3(.62,.3,.92),smoothstep(-1.2,1.2,vQ.x+vQ.y));
          vec3 c=mix(flatc,mix(vec3(.98,.5,.24),vec3(.16,.6,.98),smoothstep(-1.5,1.5,vP.y)),k*.86); c=lit(c,normalize(vN),normalize(vV));
          vec2 g=vQ*7.,w=max(fwidth(g),vec2(1e-4)),l=1.-smoothstep(vec2(.4),vec2(1.4),abs(fract(g-.5)-.5)/w); c+=vec3(.75,.75,1.)*max(l.x,l.y)*.3*(1.-smoothstep(.3,.8,max(w.x,w.y)));
          float r=length(vQ); c+=vec3(.7,.8,1.)*.22*exp(-pow((fract(r*.7-uT*.12)-.5)*9.,2.)); float y=abs(vP.y)/max(fwidth(vP.y),1e-4); c=mix(c,vec3(1.),uCut*(1.-smoothstep(1.6,3.2,y))*step(.5,uF)); gl_FragColor=vec4(c,1.); }` })
    const dots = solid(`attribute vec3 aP; ${FOLD}`, `C=at(aP.xy); C.y+=.03; Z=vec3(.2+.05*sin(uT*2.+aP.x*9.)); K=aP.z>.5?vec3(.35,.88,1.):vec3(1.,.8,.28); E=.45;`, u, false)
    const glass = new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, uniforms: { uCut: u.uCut, uT: { value: 0 } }, vertexShader: 'varying vec2 vQ; uniform float uCut; void main(){ vQ=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position*max(.001,uCut),1.); }', fragmentShader: 'varying vec2 vQ; uniform float uCut,uT; void main(){ vec2 a=abs(vQ)/5.2; float e=max(a.x,a.y); if(e>1.) discard; vec2 g=vQ*1.4,w=fwidth(g),l=1.-smoothstep(vec2(.3),vec2(1.3),abs(fract(g-.5)-.5)/w); gl_FragColor=vec4(vec3(.86,.93,1.),uCut*(.13+.14*max(l.x,l.y)+.6*smoothstep(.985,.995,e))); }' })
    return [field(150), skin, copies('ball', RINGS.length, { aP: [3, A] }), dots, glass]
  }, [])
  useFree(sheet, skin, balls, dots, glass)
  useFrame(() => {
    const { p, t } = play.current, wave = ramp(Math.sin(t * 0.55 - 0.9), -0.55, 0.55), told = ramp(p, 0.36, 0.56) + (1 - ramp(p, 0.08, 0.2)) * wave, u = skin.uniforms
    u.uF.value = staged ? told : wave; u.uCut.value = staged ? ramp(p, 0.64, 0.76) : ramp(wave, 0.9, 1); u.uT.value = dots.uniforms.uT.value = t
  })
  return <><mesh geometry={sheet} material={skin} frustumCulled={false} /><mesh geometry={balls} material={dots} frustumCulled={false} /><mesh rotation={[-Math.PI / 2, 0, 0]} material={glass} renderOrder={3}><planeGeometry args={[10.4, 10.4]} /></mesh></>
}
