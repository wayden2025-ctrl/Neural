import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { AmbientLight, BackSide, BoxGeometry, CanvasTexture, Color, DirectionalLight, DoubleSide, Group, InstancedMesh, LinearFilter, MathUtils, Mesh, MeshBasicMaterial, Object3D, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, Vector3, type BufferGeometry, type Material } from 'three'

export type V3 = [number, number, number]
export const { damp, clamp, lerp } = MathUtils
export const tick = (raw: number) => Math.min(raw, 0.05)
export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** A dark photo studio with soft boxes, so metal and glass have something to reflect. Drawn once. */
export function Studio({ glow = '#5B6CFF', warm = '#FFB98A', power = 1 }: { glow?: string; warm?: string; power?: number }) {
  const gl = useThree((s) => s.gl), scene = useThree((s) => s.scene)
  useLayoutEffect(() => {
    const room = new Scene(), flat = new PlaneGeometry(1, 1), box = new BoxGeometry(40, 40, 40), wall = new Mesh(box, new MeshBasicMaterial({ color: '#191B26', side: BackSide })); room.add(wall)
    const add = (c: string, k: number, p: V3, w: number, h: number) => { const m = new Mesh(flat, new MeshBasicMaterial({ color: new Color(c).multiplyScalar(k), side: DoubleSide, toneMapped: false })); m.position.set(...p); m.lookAt(0, 0, 0); m.scale.set(w, h, 1); room.add(m) }
    add('#FFF6EA', 9, [-3, 11, 5], 11, 6); add('#FFFFFF', 7, [-12, 3, 6], 1.6, 10); add('#FFFFFF', 5, [12, 4, 5], 1.2, 10); add(warm, 3.4, [10, -1, -9], 6, 9); add(glow, 4.5, [-9, 2, -11], 9, 8); add('#FFFFFF', 1.1, [0, 1, 16], 16, 5); add(warm, 0.8, [0, -9, 4], 16, 8)
    const make = new PMREMGenerator(gl), map = make.fromScene(room, 0.012); scene.environment = map.texture; scene.environmentIntensity = power
    room.children.forEach((m) => ((m as Mesh).material as MeshBasicMaterial).dispose()); flat.dispose(); box.dispose(); make.dispose()
    return () => { scene.environment = null; map.dispose() }
  }, [gl, scene, glow, warm, power])
  return null
}
/** Main light with shadows and a colored edge light from behind. */
export function Lamps({ at = [-4.5, 9, 6], power = 2.6, reach = 5, rim = '#7FA8FF', fill = 0.12, keyRef, fillRef }: { at?: V3; power?: number; /** Half the width of the lit area that casts shadows. */ reach?: number; rim?: string; fill?: number; keyRef?: React.RefObject<DirectionalLight | null>; fillRef?: React.RefObject<AmbientLight | null> }) {
  return <><ambientLight ref={fillRef} intensity={fill} /><directionalLight ref={keyRef} castShadow position={at} intensity={power} color="#FFEFD9" shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.02} shadow-radius={5}><orthographicCamera attach="shadow-camera" args={[-reach, reach, reach, -reach, 1, 30]} /></directionalLight><directionalLight position={[6, 4, -8]} intensity={1.1} color={rim} /></>
}
/** The table everything stands on. It takes shadows and fades into the sky. */
export function Table({ color = '#10111C', r = 11, y = 0 }: { color?: string; r?: number; y?: number }) {
  const map = useMemo(() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!, f = g.createRadialGradient(128, 128, 30, 128, 128, 128); f.addColorStop(0, '#fff'); f.addColorStop(0.4, '#9a9a9a'); f.addColorStop(1, '#000'); g.fillStyle = f; g.fillRect(0, 0, 256, 256); return new CanvasTexture(c) }, []); useEffect(() => () => map.dispose(), [map])
  return <mesh position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow renderOrder={-1}><circleGeometry args={[r, 72]} /><meshStandardMaterial color={color} alphaMap={map} transparent roughness={0.32} metalness={0.25} depthWrite={false} /></mesh>
}
/** Set while the pointer is being used on the machine itself, so the view does not turn. */
export const grip = { on: false }
const look = new Vector3(), eye = new Vector3(), off = new Vector3(), UP = new Vector3(0, 1, 0), side = new Vector3()
/** Glides to the view of each slide. Drag turns the scene, and it drifts back on its own. */
export function Rig({ views, step }: { views: [V3, V3][]; step: number }) {
  const el = useThree((s) => s.gl.domElement), s = useRef({ e: new Vector3(...views[step][0]), l: new Vector3(...views[step][1]), a: 0, b: 0, va: 0, vb: 0, mx: 0, my: 0, x: 0, y: 0, down: false, px: 0, py: 0, calm: still() })
  useEffect(() => {
    const q = s.current, down = (e: PointerEvent) => { q.down = true; q.px = e.clientX; q.py = e.clientY }, up = () => { q.down = false; grip.on = false }
    const move = (e: PointerEvent) => { q.mx = e.clientX / innerWidth - 0.5; q.my = e.clientY / innerHeight - 0.5; if (!q.down || grip.on) return; q.va = (e.clientX - q.px) * -0.0052; q.vb = (e.clientY - q.py) * 0.0034; q.px = e.clientX; q.py = e.clientY; q.a += q.va; q.b = clamp(q.b + q.vb, -0.35, 0.6) }
    el.addEventListener('pointerdown', down); addEventListener('pointermove', move, { passive: true }); addEventListener('pointerup', up); addEventListener('pointercancel', up); el.style.cursor = 'grab'
    return () => { el.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); grip.on = false }
  }, [el])
  useFrame(({ camera, size, clock }, raw) => {
    const c = camera as PerspectiveCamera, q = s.current, d = tick(raw), [e, l] = views[step], wide = size.width / size.height, land = wide > 1.15, k = land ? Math.max(1, 1.7 / wide) : Math.max(1, 1.3 / wide), v = q.calm ? 60 : 2.1
    for (const [m, t] of [[q.e, e], [q.l, l]] as const) m.set(damp(m.x, t[0], v, d), damp(m.y, t[1], v, d), damp(m.z, t[2], v, d))
    if (!q.down) { q.a += q.va; q.va *= Math.exp(-4 * d); q.a = damp(q.a, 0, 0.35, d); q.b = damp(q.b, 0, 0.8, d) }
    q.x = damp(q.x, q.calm ? 0 : q.mx * 0.16 + Math.sin(clock.elapsedTime * 0.22) * 0.05, 3, d); q.y = damp(q.y, q.calm ? 0 : q.my * 0.07, 3, d)
    look.copy(q.l); off.copy(q.e).sub(look).multiplyScalar(k).applyAxisAngle(UP, q.a + q.x); side.crossVectors(UP, off).normalize(); off.applyAxisAngle(side, -(q.b + q.y)); eye.copy(look).add(off); c.position.set(eye.x, Math.max(0.3, eye.y), eye.z); c.lookAt(look)
    c.setViewOffset(size.width, size.height, land ? -size.width * 0.21 : 0, 0, size.width, size.height) // words sit on the left of wide screens
  })
  return null
}
const fonts = '"Onest Variable", sans-serif'
/** Plain lettering beside a part, with a soft shadow and no box around it. */
export function Note({ text, at, h = 0.2, ink = '#FFFFFF', weight = 640 }: { text: string; at: V3; h?: number; ink?: string; weight?: number }) {
  const [t, a] = useMemo(() => { const c = document.createElement('canvas'), g = c.getContext('2d')!, font = `${weight} 64px ${fonts}`; g.font = font; c.width = Math.ceil(g.measureText(text).width) + 48; c.height = 112; g.font = font; g.textBaseline = 'middle'; g.textAlign = 'center'; g.shadowColor = 'rgba(4,4,16,.95)'; g.shadowBlur = 18; g.fillStyle = ink; for (let i = 0; i < 3; i++) g.fillText(text, c.width / 2, 59); const x = new CanvasTexture(c); x.colorSpace = 'srgb'; x.minFilter = LinearFilter; x.generateMipmaps = false; return [x, c.width / 112] as const }, [text, ink, weight])
  useEffect(() => () => t.dispose(), [t])
  return <sprite position={at} scale={[h * 1.7 * a, h * 1.7, 1]} renderOrder={8}><spriteMaterial map={t} transparent depthTest={false} depthWrite={false} toneMapped={false} fog={false} /></sprite>
}
/** Lettering cut into a surface. */
export function Etch({ text, at, h = 0.12, ink = '#1A120A', turn }: { text: string; at: V3; h?: number; ink?: string; turn?: V3 }) {
  const [t, a] = useMemo(() => { const c = document.createElement('canvas'), g = c.getContext('2d')!, font = `700 60px ${fonts}`; g.font = font; c.width = Math.ceil(g.measureText(text).width) + 12; c.height = 80; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,255,255,.35)'; g.fillText(text, c.width / 2, 45); g.fillStyle = ink; g.fillText(text, c.width / 2, 43); const x = new CanvasTexture(c); x.colorSpace = 'srgb'; x.anisotropy = 8; return [x, c.width / 80] as const }, [text, ink])
  useEffect(() => () => t.dispose(), [t])
  return <mesh position={at} rotation={turn}><planeGeometry args={[h * a, h]} /><meshBasicMaterial map={t} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-3} /></mesh>
}
/** Many copies of one part. `move` places each copy every frame, or once when `once` is set. */
export const pose = new Object3D(), tint = new Color()
export function Copies({ n, geo, mat, move, once, shadow = true, catches = true, deps = [], ...rest }: { n: number; geo: BufferGeometry; mat: Material; move: (m: InstancedMesh, t: number, d: number) => void; once?: boolean; shadow?: boolean; catches?: boolean; deps?: unknown[] } & Record<string, unknown>) {
  const ref = useRef<InstancedMesh>(null), run = (t: number, d: number) => { const m = ref.current; if (!m) return; move(m, t, d); m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true }
  useLayoutEffect(() => { run(0, 0) }, deps) // eslint-disable-line react-hooks/exhaustive-deps
  useFrame(({ clock }, raw) => { if (!once) run(clock.elapsedTime, tick(raw)) })
  return <instancedMesh ref={ref} args={[geo, mat, n]} castShadow={shadow} receiveShadow={catches} frustumCulled={false} {...rest} />
}
export const put = (m: InstancedMesh, i: number, x: number, y: number, z: number, s = 1) => { pose.position.set(x, y, z); pose.rotation.set(0, 0, 0); pose.scale.setScalar(s); pose.updateMatrix(); m.setMatrixAt(i, pose.matrix) }
/** Fades a group's size in and out. Hidden parts cost nothing. */
export function Part({ on, children, at = [0, 0, 0], from = 0.9, speed = 4 }: { on: boolean; children: ReactNode; at?: V3; from?: number; speed?: number }) {
  const g = useRef<Group>(null), k = useRef(on ? 1 : 0); useFrame((_, raw) => { const o = g.current; if (!o) return; k.current = damp(k.current, on ? 1 : 0, speed, tick(raw)); o.visible = k.current > 0.02; o.scale.setScalar(from + (1 - from) * k.current) })
  return <group position={at}><group ref={g} visible={on}>{children}</group></group>
}
