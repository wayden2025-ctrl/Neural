import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, Group, InstancedMesh, MathUtils, Object3D, PerspectiveCamera, ShaderMaterial, Vector2 } from 'three'
import type { MotionValue } from 'motion/react'
import { descend, height, LAND, lay, slope, type End } from '../engine/landscape'
import type { Vec2 } from '../engine/optim'
import { Pace, useSharp } from '../worlds/stage'
import { Warm } from './studio'
import type { V3 } from './kit'

const S = 3.5, UP = 2.5, LO = -1.12, MAX = 60, MARKS = 6000, FLOOR = -1.1
const Y = (x: number, y: number) => (height(x, y) - LO) * UP
export const END_COLOR: Record<End, string> = { best: '#FFD24A', stuck: '#FF8FB8', short: '#CFC8F5', lost: '#7FE0FF' }
export interface LandApi { drop: (at: Vec2) => void; clear: () => void }
interface Ball { path: Vec2[]; end: End; i: number; f: number; done: boolean; fall: number; pace: number }

/** Walls under the four edges, so the land reads as a solid block cut from the ground. */
function walls(n = 200) {
  const g = new BufferGeometry(), P: number[] = [], N: number[] = [], I: number[] = [], X = LAND.rx, Z = LAND.ry
  for (const [a, b, m] of [[[-X, Z], [X, Z], [0, 0, 1]], [[X, Z], [X, -Z], [1, 0, 0]], [[X, -Z], [-X, -Z], [0, 0, -1]], [[-X, -Z], [-X, Z], [-1, 0, 0]]] as [Vec2, Vec2, V3][]) {
    const o = P.length / 3; for (let i = 0; i <= n; i++) { const x = a[0] + ((b[0] - a[0]) * i) / n, y = a[1] + ((b[1] - a[1]) * i) / n; P.push(x * S, Y(x, y), y * S, x * S, FLOOR, y * S); N.push(...m, ...m); if (i < n) { const q = o + i * 2; I.push(q, q + 1, q + 2, q + 2, q + 1, q + 3) } }
  }
  g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(N), 3)); g.setIndex(I); return g
}
/** The surface as a grid of triangles, with its height baked in so the pointer can hit it. */
function grid(nx: number, ny: number) {
  const g = new BufferGeometry(), P = new Float32Array((nx + 1) * (ny + 1) * 3), o: [number, number, number] = [0, 0, 0], N = new Float32Array(P.length), I: number[] = []
  for (let j = 0, k = 0; j <= ny; j++) for (let i = 0; i <= nx; i++, k += 3) {
    const x = -LAND.rx + (2 * LAND.rx * i) / nx, y = -LAND.ry + (2 * LAND.ry * j) / ny; lay(x, y, o); const a = (-o[1] * UP) / S, b = (-o[2] * UP) / S, l = 1 / Math.sqrt(a * a + b * b + 1)
    P[k] = x * S; P[k + 1] = (o[0] - LO) * UP; P[k + 2] = y * S; N[k] = a * l; N[k + 1] = l; N[k + 2] = b * l
    if (i < nx && j < ny) { const q = j * (nx + 1) + i; I.push(q, q + nx + 1, q + 1, q + 1, q + nx + 1, q + nx + 2) }
  }
  g.setAttribute('position', new BufferAttribute(P, 3)); g.setAttribute('normal', new BufferAttribute(N, 3)); g.setIndex(I); return g
}
const landMaterial = () => new ShaderMaterial({
  transparent: true, uniforms: { uRise: { value: 0 }, uT: { value: 0 }, uCur: { value: new Vector2(99, 99) }, uOn: { value: 0 } },
  vertexShader: `uniform float uRise; varying float vH; varying vec3 vN; varying vec3 vP;
    void main(){ vH=position.y; vP=position; vN=normalize(vec3(normal.x*mix(uRise,1.,step(normal.y,.001)),normal.y,normal.z*mix(uRise,1.,step(normal.y,.001)))); gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x,max(position.y,0.)*uRise+min(position.y,0.),position.z,1.); }`,
  fragmentShader: `uniform float uT,uOn,uRise; uniform vec2 uCur; varying float vH; varying vec3 vN; varying vec3 vP;
    void main(){
      float h=clamp(vH/${(1.9 * UP).toFixed(2)},0.,1.);
      vec3 c=h<.3?mix(vec3(1.,.8,.3),vec3(1.,.42,.36),h/.3):h<.62?mix(vec3(1.,.42,.36),vec3(.74,.24,.66),(h-.3)/.32):mix(vec3(.74,.24,.66),vec3(.3,.26,.78),min(1.,(h-.62)/.3));
      float l=max(0.,dot(normalize(vN),normalize(vec3(-.55,.7,.4)))), k=max(0.,dot(normalize(vN),normalize(vec3(.8,.35,-.3))));
      c*=.26+.86*l; c+=vec3(.25,.45,.9)*k*.22;
      float f=vH*3.2, w=max(fwidth(f),1e-4), line=1.-smoothstep(.5,1.5,abs(fract(f-.5)-.5)/w); c=mix(c,vec3(1.,.93,.86),line*.42*(1.-smoothstep(.25,.7,w)));
      float band=fract(vH*.34+uT*.09); c+=vec3(1.,.8,.6)*.16*smoothstep(.82,.98,band)*(1.-smoothstep(.98,1.,band)); // light that runs downhill
      float d=length(vP.xz-uCur); c+=vec3(1.)*uOn*(.5*(1.-smoothstep(.03,.08,abs(d-.62)))+.22*exp(-d*d*2.));
      if(vN.y<.01) c=mix(c*.62,vec3(.16,.08,.3),smoothstep(1.2,${FLOOR.toFixed(1)},vH)*.8);
      gl_FragColor=vec4(c,smoothstep(0.,.3,uRise+.1)); }`,
})
const markMaterial = () => new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uRise: { value: 1 }, uPx: { value: 1 } }, vertexShader: 'attribute vec3 color; uniform float uRise,uPx; varying vec3 vC; void main(){ vC=color; vec4 m=modelViewMatrix*vec4(position.x,position.y*uRise+.05,position.z,1.); m.z+=.06; gl_Position=projectionMatrix*m; gl_PointSize=clamp(uPx*.085/-m.z,2.,18.); }', fragmentShader: 'varying vec3 vC; void main(){ vec2 q=gl_PointCoord-.5; float d=length(q); if(d>.5) discard; gl_FragColor=vec4(vC,1.-smoothstep(.38,.5,d)); }' })

function World({ p, lr, api, onEnd, still }: { p: MotionValue<number>; lr: number; api: RefObject<LandApi | null>; onEnd: (e: End | null) => void; still: boolean }) {
  const fine = useMemo(() => grid(210, 140), []), coarse = useMemo(() => grid(84, 56), []), side = useMemo(walls, []), mat = useMemo(landMaterial, []), dots = useMemo(markMaterial, []), root = useRef<Group>(null), mesh = useRef<InstancedMesh>(null), arrow = useRef<Group>(null)
  const balls = useRef<Ball[]>([]), rate = useRef(lr), rise = useRef(still ? 1 : 0), spin = useRef({ a: 0, v: 0, held: false, moved: 0, x: 0 }), cur = useRef<Vec2 | null>(null), o = useMemo(() => new Object3D(), []), col = useMemo(() => new Color(), []), el = useThree((s) => s.gl.domElement), size = useThree((s) => s.size), dpr = useThree((s) => s.viewport.dpr), n = useRef(0), warm = useRef(0)
  const marks = useMemo(() => { const g = new BufferGeometry(), a = new BufferAttribute(new Float32Array(MARKS * 3).fill(999), 3), c = new BufferAttribute(new Float32Array(MARKS * 3), 3); a.setUsage(DynamicDrawUsage); c.setUsage(DynamicDrawUsage); g.setAttribute('position', a); g.setAttribute('color', c); return g }, [])
  const lines = useMemo(() => { const g = new BufferGeometry(), a = new BufferAttribute(new Float32Array(MARKS * 6), 3); a.setUsage(DynamicDrawUsage); g.setAttribute('position', a); return g }, [])
  useEffect(() => () => { [fine, coarse, side, marks, lines].forEach((g) => g.dispose()); mat.dispose(); dots.dispose() }, [fine, coarse, side, marks, lines, mat, dots])
  useEffect(() => { rate.current = lr }, [lr])
  const mark = (b: Ball, i: number) => {
    const k = n.current++ % MARKS, a = marks.getAttribute('position') as BufferAttribute, c = marks.getAttribute('color') as BufferAttribute, l = lines.getAttribute('position') as BufferAttribute, q = b.path[i], r = b.path[Math.max(0, i - 1)]
    a.setXYZ(k, q[0] * S, Y(...q), q[1] * S); col.set(i === b.path.length - 1 ? END_COLOR[b.end] : '#FFFFFF'); c.setXYZ(k, col.r, col.g, col.b); l.setXYZ(k * 2, r[0] * S, Y(...r) + 0.05, r[1] * S); l.setXYZ(k * 2 + 1, q[0] * S, Y(...q) + 0.05, q[1] * S); a.needsUpdate = c.needsUpdate = l.needsUpdate = true
  }
  useEffect(() => {
    api.current = {
      drop: (at) => { const r = descend(at, rate.current), b: Ball = { ...r, i: 0, f: 0, done: false, fall: 0, pace: rate.current < 0.02 ? 22 : rate.current > 0.3 ? 12 : 8 }; if (balls.current.length >= MAX) balls.current.shift(); balls.current.push(b); mark(b, 0); if (still) { for (let i = 1; i < b.path.length; i++) mark(b, i); b.i = b.path.length - 1; b.done = true; onEnd(b.end) } },
      clear: () => { balls.current = []; (marks.getAttribute('position').array as Float32Array).fill(999); (lines.getAttribute('position').array as Float32Array).fill(0); marks.getAttribute('position').needsUpdate = lines.getAttribute('position').needsUpdate = true; onEnd(null) },
    }
  })
  useEffect(() => {
    const s = spin.current, down = (e: PointerEvent) => { s.held = true; s.x = e.clientX; s.moved = 0 }, move = (e: PointerEvent) => { if (!s.held) return; const d = e.clientX - s.x; s.x = e.clientX; s.moved += Math.abs(d); s.v = d * 0.004; s.a = MathUtils.clamp(s.a + d * 0.004, -1.1, 1.1) }, up = () => { s.held = false }
    el.style.cursor = 'crosshair'; el.addEventListener('pointerdown', down); addEventListener('pointermove', move, { passive: true }); addEventListener('pointerup', up); addEventListener('pointercancel', up)
    return () => { el.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up) }
  }, [el])
  const SHOTS = useMemo<[number, V3, V3][]>(() => [[0, [0, 20, 9], [0, 0, 0]], [0.45, [-9, 11.5, 15], [0, 0, 0]], [1, [4.5, 13.5, 14], [0.2, 0, 0]]], [])
  useFrame(({ clock, camera }, raw) => {
    const dt = Math.min(raw, 0.05), v = still ? 0.8 : MathUtils.clamp(p.get(), 0, 1), s = spin.current, tall = size.width / size.height < 0.9
    rise.current = still ? 1 : MathUtils.damp(rise.current, MathUtils.smoothstep(v, 0.02, 0.4), 6, dt); mat.uniforms.uRise.value = dots.uniforms.uRise.value = rise.current; mat.uniforms.uT.value = still ? 0 : clock.elapsedTime
    dots.uniforms.uPx.value = (size.height * dpr) / Math.tan(((camera as PerspectiveCamera).fov * Math.PI) / 360)
    const i = v < SHOTS[1][0] ? 0 : 1, f = (v - SHOTS[i][0]) / (SHOTS[i + 1][0] - SHOTS[i][0]), e = f * f * (3 - 2 * f), k = tall ? 1.6 : Math.max(1, 1.5 / (size.width / size.height)), at = (q: 1 | 2, j: number) => MathUtils.lerp(SHOTS[i][q][j], SHOTS[i + 1][q][j], e)
    camera.position.set(at(1, 0) * k, at(1, 1) * k, at(1, 2) * k); camera.lookAt(at(2, 0), at(2, 1) + (tall ? 1.4 : 1.1), at(2, 2))
    if (!s.held) { s.a = MathUtils.clamp(s.a + s.v, -1.1, 1.1); s.v *= Math.exp(-3 * dt) } if (root.current) root.current.rotation.y = s.a
    const c = cur.current; mat.uniforms.uOn.value = MathUtils.damp(mat.uniforms.uOn.value, c && rise.current > 0.9 ? 1 : 0, 8, dt)
    if (arrow.current) { arrow.current.visible = !!c && rise.current > 0.9; if (c) { const g = slope(c), m = Math.hypot(...g); mat.uniforms.uCur.value.set(c[0] * S, c[1] * S); arrow.current.position.set(c[0] * S, Y(...c) + 0.16, c[1] * S); const L = Math.min(2.6, 0.9 + m * 1.2); o.position.set(0, 0, 0); o.up.set(0, 1, 0); o.lookAt(-g[0], (-m * m * UP) / S, -g[1]); arrow.current.quaternion.copy(o.quaternion); arrow.current.scale.set(1, 1, L); o.rotation.set(0, 0, 0) } }
    const M = mesh.current; if (!M) return; let q = 0
    for (const b of balls.current) {
      if (!b.done) { b.f += dt * b.pace; while (b.f >= 1 && !b.done) { b.f -= 1; b.i++; if (b.i >= b.path.length - 1) { b.i = b.path.length - 1; b.done = true; b.f = 0; onEnd(b.end) } mark(b, b.i) } }
      const A = b.path[b.i], B = b.path[Math.min(b.path.length - 1, b.i + 1)], t = b.done ? 0 : b.f, x = A[0] + (B[0] - A[0]) * t, y = A[1] + (B[1] - A[1]) * t, hop = Math.min(0.7, Math.hypot(B[0] - A[0], B[1] - A[1]) * S * 0.3) * Math.sin(Math.PI * t); let h = Y(x, y) * rise.current + 0.17 + hop
      if (b.done && b.end === 'lost') { b.fall += dt; h -= 9 * b.fall * b.fall } if (b.fall > 1.6) continue
      o.position.set(x * S, h, y * S); o.scale.setScalar(1); o.updateMatrix(); M.setMatrixAt(q, o.matrix); M.setColorAt(q++, col.set(b.done ? END_COLOR[b.end] : '#FFFFFF'))
    }
    if (warm.current++ < 4 && !q) { o.scale.setScalar(0); o.updateMatrix(); M.setMatrixAt(0, o.matrix); M.setColorAt(0, col); q = 1 } // one empty ball first, so the real ones start without a pause
    M.count = q; M.instanceMatrix.needsUpdate = true; if (M.instanceColor) M.instanceColor.needsUpdate = true
  })
  const hit = (e: ThreeEvent<PointerEvent | MouseEvent>): Vec2 => { const q = root.current!.worldToLocal(e.point.clone()); return [q.x / S, q.z / S] }
  const inside = (q: Vec2) => Math.abs(q[0]) < LAND.rx - 0.2 && Math.abs(q[1]) < LAND.ry - 0.2
  return <group ref={root}>
    <mesh geometry={fine} material={mat} raycast={() => null} />
    <mesh geometry={side} material={mat} raycast={() => null} />
    <mesh geometry={coarse} onPointerMove={(e) => { const q = hit(e); cur.current = e.pointerType === 'mouse' && inside(q) ? q : null }} onPointerOut={() => { cur.current = null }} onClick={(e) => { const q = hit(e); if (spin.current.moved < 6 && inside(q) && rise.current > 0.6) api.current?.drop(q) }}><meshBasicMaterial colorWrite={false} depthWrite={false} /></mesh>
    <points geometry={marks} material={dots} frustumCulled={false} raycast={() => null} /><lineSegments geometry={lines} frustumCulled={false} raycast={() => null}><lineBasicMaterial color="#FFE9D2" transparent opacity={0.55} blending={AdditiveBlending} depthWrite={false} /></lineSegments>
    <instancedMesh ref={mesh} args={[undefined, undefined, MAX]} frustumCulled={false} raycast={() => null}><sphereGeometry args={[0.17, 24, 16]} /><meshPhongMaterial shininess={90} specular="#ffffff" /></instancedMesh>
    <group ref={arrow} visible={false}><mesh position={[0, 0, 0.5]} rotation={[Math.PI / 2, 0, 0]} raycast={() => null}><cylinderGeometry args={[0.06, 0.06, 1, 12]} /><meshBasicMaterial color="#fff" /></mesh><mesh position={[0, 0, 1.12]} rotation={[Math.PI / 2, 0, 0]} raycast={() => null}><coneGeometry args={[0.2, 0.3, 20]} /><meshBasicMaterial color="#fff" /></mesh></group>
  </group>
}
export default function Land3D({ seen, ...rest }: { p: MotionValue<number>; seen: boolean; lr: number; api: RefObject<LandApi | null>; onEnd: (e: End | null) => void; still: boolean }) {
  const [ready, setReady] = useState(false), [sharp, setSharp] = useSharp(1.75)
  return <div className={'land-3d' + (ready ? ' ready' : '')} role="img" aria-label="A hilly surface with one deep valley and three shallower ones. Balls dropped on it step downhill."><Canvas flat frameloop={!ready ? 'never' : seen ? 'always' : 'demand'} dpr={sharp} camera={{ position: [0, 17, 10], fov: 36, near: 0.5, far: 90 }} gl={{ antialias: true, alpha: true }}><Warm done={() => setReady(true)} /><Pace set={setSharp} /><hemisphereLight args={["#ffffff", "#8A5FC4", 2.2]} /><directionalLight position={[-6, 9, 5]} intensity={1.6} /><World {...rest} /></Canvas></div>
}
