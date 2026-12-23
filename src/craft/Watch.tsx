import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, Group, InstancedMesh, LatheGeometry, Mesh, MeshBasicMaterial, Path, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3 } from 'three'
import { AIM, share, TEETH } from '../guide/logic'
import { rng } from '../engine/rng'
import { blued, brass, copper, dark, metal, ruby, steel, wood } from './materials'
import { Copies, damp, grip, Lamps, Note, Part, pose, Studio, Table, tick, tint, type V3 } from './stage'

/** Four fine teeth for every one in the sum, so the ratios are exactly the ones in the lesson. */
const N = TEETH.map((t) => t * 4), MOD = 0.043, RAD = N.map((n) => (n * MOD) / 2), AT: [number, number][] = [[-1.95, -0.1], [-0.6, -1.65], [1.05, 0.2]], TAU = Math.PI * 2
const angle = (a: [number, number], b: [number, number]) => Math.atan2(b[1] - a[1], b[0] - a[0])
/** The turn that makes gear b's gaps meet gear a's teeth on the line between them. */
const mesh = (turn: number, na: number, nb: number, th: number) => th + Math.PI - (0.5 - ((th - turn) * na) / TAU) * (TAU / nb)
const BEVEL = { bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 2 }
export function wheel(r: number, n: number, spokes = 5, depth = 0.07, m = MOD) {
  const s = new Shape(), out = r + m * 0.85, root = r - m * 1.15, p = TAU / n
  for (let i = 0; i < n; i++) for (const [k, q] of [[-0.3, root], [-0.23, r], [-0.1, out], [0.1, out], [0.23, r], [0.3, root]]) { const a = (i + k) * p; if (!i && k === -0.3) s.moveTo(Math.cos(a) * q, Math.sin(a) * q); else s.lineTo(Math.cos(a) * q, Math.sin(a) * q) }
  s.closePath(); const inn = r * 0.2 + 0.03, rim = root - 0.09 - r * 0.05
  if (spokes && rim > inn + 0.05) for (let i = 0; i < spokes; i++) { const a = (i / spokes) * TAU, b = ((i + 1) / spokes) * TAU, w = 0.045 + r * 0.012, h = new Path(), A = Math.asin(w / inn), B = Math.asin(w / rim); h.absarc(0, 0, rim, a + B, b - B, false); h.absarc(0, 0, inn, b - A, a + A, true); h.closePath(); s.holes.push(h) }
  return new ExtrudeGeometry(s, { depth, curveSegments: 20, ...BEVEL }).translate(0, 0, -depth / 2)
}
/** A bridge arm, wide where it is screwed down and narrow where it holds a pivot. */
export function finger([ax, ay]: [number, number], [bx, by]: [number, number], wa = 0.36, wb = 0.2) {
  const s = new Shape(), a = Math.atan2(by - ay, bx - ax), h = new Path(); s.absarc(ax, ay, wa, a + Math.PI / 2, a - Math.PI / 2, false); const c = Math.cos(a), k = Math.sin(a), l = Math.hypot(bx - ax, by - ay), at = (u: number, v: number): [number, number] => [ax + c * u - k * v, ay + k * u + c * v]
  s.bezierCurveTo(...at(l * 0.35, -wa), ...at(l * 0.4, -wb * 0.62), ...at(l * 0.7, -wb * 0.62)); s.lineTo(...at(l - wb * 0.6, -wb * 0.8)); s.absarc(bx, by, wb, a - Math.PI * 0.6, a + Math.PI * 0.6, false); s.lineTo(...at(l * 0.7, wb * 0.62)); s.bezierCurveTo(...at(l * 0.4, wb * 0.62), ...at(l * 0.35, wa), ...at(0, wa)); h.absarc(bx, by, 0.075, 0, TAU, true); s.holes.push(h)
  return new ExtrudeGeometry(s, { depth: 0.12, curveSegments: 28, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3 })
}
const lathe = (p: [number, number][], n = 64) => new LatheGeometry(p.map(([x, y]) => new Vector2(x, y)), n).rotateX(Math.PI / 2)
const BAL: [number, number] = [-0.9, 2.15], ESC: [number, number] = [0.78, 2.56], WIND: [number, number] = [1.92, -2.02]
/** Wheels grown outward from the movement, each one meshing with an earlier one, like the weights of a big network. */
const CROWD = (() => {
  const r = rng(12), kinds = [22, 32, 44, 60], m = 0.052, all: { k: number; n: number; r: number; x: number; y: number; from: number; th: number }[] = []
  const free = (x: number, y: number, q: number) => Math.hypot(x, y) > 4.25 + q && Math.abs(x) < 10.5 && y > -3.4 + q && y < 7.5 && all.every((o) => Math.hypot(o.x - x, o.y - y) > o.r + q + 0.12)
  for (const a of [0.5, 2.4, 3.3, -0.4]) { const n = kinds[2], q = (n * m) / 2; all.push({ k: 2, n, r: q, x: Math.cos(a) * (4.4 + q), y: Math.sin(a) * (4.4 + q), from: -1, th: 0 }) }
  for (let t = 0; t < 5000 && all.length < 62; t++) { const f = Math.floor(r() * all.length), o = all[f], k = Math.floor(r() * 4), n = kinds[k], q = (n * m) / 2, th = r() * TAU, x = o.x + Math.cos(th) * (o.r + q), y = o.y + Math.sin(th) * (o.r + q), keep = all.splice(f, 1)[0], ok = free(x, y, q); all.splice(f, 0, keep); if (ok) all.push({ k, n, r: q, x, y, from: f, th }) }
  return { all, kinds, m }
})()

export default function Watch({ step, turn, wind }: { step: number; turn: number; /** Turns the first gear by hand. */ wind: (by: number) => void }) {
  const end = turn * share(0), gap = AIM - end, close = Math.abs(gap) < 0.06, back = step === 3 || step === 4, crowd = step === 5
  const G = useMemo(() => {
    const disc = new Shape(), hole = (x: number, y: number, r: number) => { const h = new Path(); h.absarc(x, y, r, 0, TAU, true); disc.holes.push(h) }; disc.absarc(0, 0, 3.52, 0, TAU, false); AT.forEach(([x, y]) => hole(x, y, 0.13)); hole(...BAL, 0.62); hole(-2.75, 1.5, 0.1); hole(2.95, 1.35, 0.1); hole(2.6, -0.95, 0.07); hole(-2.4, -2.05, 0.1)
    const esc = new Shape(); for (let i = 0; i < 15; i++) { const a = (i / 15) * TAU; for (const [k, q] of [[0, 0.36], [0.16, 0.5], [0.27, 0.52], [0.3, 0.47], [0.2, 0.36]]) { const b = a + k * 0.62; if (!i && !k) esc.moveTo(Math.cos(b) * q, Math.sin(b) * q); else esc.lineTo(Math.cos(b) * q, Math.sin(b) * q) } } esc.closePath(); for (let i = 0; i < 4; i++) { const h = new Path(), a = (i / 4) * TAU; h.absarc(0, 0, 0.29, a + 0.16, a + TAU / 4 - 0.16, false); h.absarc(0, 0, 0.12, a + TAU / 4 - 0.36, a + 0.36, true); h.closePath(); esc.holes.push(h) }
    const fork = new Shape([[-0.05, 0], [-0.34, 0.1], [-0.36, 0.22], [-0.27, 0.2], [0, 0.1], [0.27, 0.2], [0.36, 0.22], [0.34, 0.1], [0.05, 0], [0.035, -0.62], [0.09, -0.72], [0.05, -0.76], [0, -0.68], [-0.05, -0.76], [-0.09, -0.72], [-0.035, -0.62]].map(([x, y]) => new Vector2(x, y)))
    const hand = new Shape(); hand.moveTo(-0.085, -0.5); hand.quadraticCurveTo(0, -0.62, 0.085, -0.5); hand.lineTo(0.045, 0.1); hand.lineTo(0.055, 1.2); hand.lineTo(0, 1.86); hand.lineTo(-0.055, 1.2); hand.lineTo(-0.045, 0.1); hand.closePath()
    const mark = new Shape(); mark.moveTo(0, 0); mark.lineTo(0.13, 0.27); mark.quadraticCurveTo(0, 0.36, -0.13, 0.27); mark.closePath()
    return { plate: new ExtrudeGeometry(disc, { depth: 0.16, curveSegments: 90, ...BEVEL }), wheels: RAD.map((r, i) => wheel(r, N[i], [5, 4, 6][i])), pinion: wheel(0.24, 12, 0, 0.26, 0.04), small: wheel(0.66, 44, 5, 0.06, 0.03), ratchet: wheel(0.4, 26, 0, 0.05, 0.03), esc: new ExtrudeGeometry(esc, { depth: 0.045, ...BEVEL }), fork: new ExtrudeGeometry(fork, { depth: 0.05, ...BEVEL }), hand: new ExtrudeGeometry(hand, { depth: 0.03, ...BEVEL }), mark: new ExtrudeGeometry(mark, { depth: 0.06, ...BEVEL }),
      arms: [finger([-3.05, -0.75], AT[0]), finger([-1.35, -2.98], AT[1]), finger([3.05, -0.1], AT[2], 0.36, 0.24), finger([-2.42, 2.25], BAL, 0.42, 0.24), finger([1.5, 2.9], ESC, 0.26, 0.15), finger([2.75, -1.62], WIND, 0.3, 0.17)],
      jewel: lathe([[0, 0.05], [0.03, 0.05], [0.036, 0.03], [0.05, 0.045], [0.1, 0.035], [0.115, 0], [0, 0]], 40), chaton: lathe([[0.108, 0], [0.108, 0.04], [0.12, 0.055], [0.16, 0.055], [0.172, 0.04], [0.172, 0]], 48), pin: lathe([[0, 0], [0.045, 0], [0.045, 0.72], [0.02, 0.76], [0, 0.77]], 24), screw: new ExtrudeGeometry((() => { const s = new Shape(); s.absarc(0, 0, 0.13, 0, TAU, false); return s })(), { depth: 0.05, curveSegments: 30, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 3 }), slot: new CylinderGeometry(0.018, 0.018, 0.23, 4).rotateZ(Math.PI / 2),
      ring: lathe([[3.55, -0.34], [3.95, -0.34], [4.04, -0.2], [4.04, 0.32], [3.96, 0.46], [3.72, 0.52], [3.6, 0.44], [3.55, 0.3]], 160), balance: new TorusGeometry(0.86, 0.045, 14, 110), arm: new CylinderGeometry(0.03, 0.042, 1.72, 12), nut: new CylinderGeometry(0.042, 0.042, 0.1, 16).rotateZ(Math.PI / 2), spring: new TubeGeometry(new CatmullRomCurve3(Array.from({ length: 260 }, (_, i) => { const t = i / 259, a = t * TAU * 8.5, r = 0.1 + t * 0.48; return new Vector3(Math.cos(a) * r, Math.sin(a) * r, 0) })), 900, 0.0085, 5),
      arc: new TorusGeometry(1.98, 0.02, 10, 140, 4.5), tickS: new CylinderGeometry(0.009, 0.009, 0.1, 6), tickL: new CylinderGeometry(0.015, 0.015, 0.19, 8), crown: new LatheGeometry([[0, 0], [0.3, 0], [0.36, 0.05], [0.36, 0.4], [0.3, 0.46], [0, 0.47]].map(([x, y]) => new Vector2(x, y)), 48), rib: new CylinderGeometry(0.024, 0.024, 0.36, 8), bead: new SphereGeometry(0.05, 16, 12), many: CROWD.kinds.map((n, i) => wheel((n * CROWD.m) / 2, n, [4, 5, 5, 6][i], 0.07, CROWD.m)) }
  }, [])
  const M = useMemo(() => ({ plate: metal('#6F7690', 'sunray', 0.34), gold: brass('sunray', 0.24), rose: metal('#E58E6C', 'sunray', 0.24), deep: metal('#C98A2E', 'sunray', 0.26), bridge: metal('#D9DBE4', 'striped', 0.24), steel: steel('plain', 0.16), blue: blued(), ruby: ruby(), chaton: brass('plain', 0.16), case: dark('turned', 0.22), pin: steel('plain', 0.12), wood: wood('walnut'), cop: copper('sunray'), spring: metal('#5B78E8', 'plain', 0.25), spark: new MeshBasicMaterial({ toneMapped: false }) }), [])
  useEffect(() => () => { Object.values(G).flat().forEach((g) => g.dispose()) }, [G])
  const s = useRef({ r: -turn, free: 0, tick: 0 }), wheels = useRef<(Group | null)[]>([]), hand = useRef<Group>(null), bal = useRef<Group>(null), hair = useRef<Mesh>(null), esc = useRef<Group>(null), fork = useRef<Group>(null), side = useRef<Group>(null), crown = useRef<Group>(null)
  const T01 = angle(AT[0], AT[1]), T12 = angle(AT[1], AT[2])
  useFrame(({ clock }, raw) => {
    const d = tick(raw), q = s.current, t = clock.elapsedTime; q.r = damp(q.r, -turn, 7, d); q.free += d * (crowd ? 0.35 : 0.02)
    const a = q.r, b = mesh(a, N[0], N[1], T01), c = mesh(b, N[1], N[2], T12), rest = mesh(mesh(0, N[0], N[1], T01), N[1], N[2], T12); [a, b, c].forEach((v, i) => { const o = wheels.current[i]; if (o) o.rotation.z = v })
    if (hand.current) hand.current.rotation.z = c - rest; if (crown.current) crown.current.rotation.x = a * 2.4
    // The beating heart of a watch: the wheel swings, the fork flicks, and the escape wheel moves one tooth at a time.
    const beat = t * 2.4, swing = Math.sin(beat * Math.PI) * 2.1; if (bal.current) bal.current.rotation.z = swing; if (hair.current) { hair.current.rotation.z = swing * 0.42; hair.current.scale.setScalar(1 + swing * 0.055) }
    const n = Math.floor(beat), u = Math.min(1, (beat - n) * 6), e = 1 - (1 - u) ** 3; if (esc.current) esc.current.rotation.z = -(n + e) * (TAU / 30); if (fork.current) fork.current.rotation.z = 0.98 + ((n % 2 ? -1 : 1) * (e * 2 - 1)) * 0.11; if (side.current) side.current.rotation.z = -(n + e) * (TAU / 88)
  })
  const path = useMemo(() => new CatmullRomCurve3([[-2.9, 0.75, 0.62], [-1.95, 1.0, 0.72], [-0.95, 0.35, 0.78], [-1.15, -0.85, 0.78], [-0.35, -0.85, 0.8], [0.15, -1.2, 0.8], [0.55, -1.2, 0.82], [2.1, -0.95, 0.9], [2.45, 0.5, 1], [1.95, 1.55, 1.08], [1.05, 2.0, 1.12]].map((p) => new Vector3(...p))).getSpacedPoints(300), [])
  const drag = useRef(0), down = (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); grip.on = true; drag.current = NaN }
  useEffect(() => { let last = NaN; const f = (e: PointerEvent) => { if (!grip.on) { last = NaN; return } if (Number.isNaN(drag.current)) { last = e.clientY; drag.current = 0 } if (!Number.isNaN(last)) wind((last - e.clientY) * 0.011); last = e.clientY }; addEventListener('pointermove', f, { passive: true }); return () => removeEventListener('pointermove', f) })
  const jewel = (x: number, y: number, z: number, k = 1) => <group key={`${x}${y}`} position={[x, y, z]} scale={k}><mesh geometry={G.chaton} material={M.chaton} castShadow /><mesh geometry={G.jewel} material={M.ruby} /><mesh geometry={G.pin} material={M.pin} position={[0, 0, -0.67]} /></group>
  const screw = (x: number, y: number, z: number, a = 0.6) => <group key={`${x}${y}`} position={[x, y, z]} rotation={[0, 0, a]}><mesh geometry={G.screw} material={M.blue} castShadow /><mesh geometry={G.slot} position={[0, 0, 0.066]}><meshBasicMaterial color="#060A1C" /></mesh></group>
  const Zb = 0.5, arc = Math.abs(gap), C = AT[2]
  return <><Studio glow="#FF6F91" warm="#FFC48F" /><Lamps at={[-5, 9, 8]} reach={6} rim="#FF9DB5" power={2.4} /><Table color="#250D1E" r={13} />
    <mesh position={[0, 0.16, 0.1]} material={M.wood} castShadow receiveShadow><boxGeometry args={[4.6, 0.32, 1.9]} /></mesh>{[-1.5, 1.5].map((x) => <mesh key={x} position={[x, 0.62, -0.35]} rotation={[-0.3, 0, x * 0.13]} material={M.chaton} castShadow><cylinderGeometry args={[0.07, 0.11, 0.95, 24]} /></mesh>)}
    <group position={[0, 4.28, 0]} rotation={[-0.2, 0, 0]}>
      <mesh geometry={G.ring} material={M.case} castShadow receiveShadow /><mesh geometry={G.plate} material={M.plate} position={[0, 0, -0.2]} receiveShadow /><mesh position={[0, 0, -0.32]}><circleGeometry args={[3.6, 80]} /><meshStandardMaterial color="#16121C" roughness={0.8} /></mesh>
      <group ref={crown} position={[-4.03, -0.1, 0.05]}><mesh geometry={G.crown} material={M.chaton} rotation={[0, 0, Math.PI / 2]} castShadow />{Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * TAU; return <mesh key={i} geometry={G.rib} material={M.chaton} position={[-0.23, Math.cos(a) * 0.36, Math.sin(a) * 0.36]} rotation={[0, 0, Math.PI / 2]} /> })}</group>
      {AT.map(([x, y], i) => <group key={i} position={[x, y, 0.2]} ref={(o) => { wheels.current[i] = o }}><mesh geometry={G.wheels[i]} material={[M.gold, M.rose, M.deep][i]} castShadow receiveShadow onPointerDown={i ? undefined : down} /><mesh geometry={G.pinion} material={M.steel} position={[0, 0, 0.1]} castShadow />{!i && <mesh position={[0, RAD[0] * 0.86, 0.05]}><sphereGeometry args={[0.05, 20, 14]} /><primitive object={M.ruby} attach="material" /></mesh>}</group>)}
      <group position={[...WIND, 0.24]} ref={side}><mesh geometry={G.small} material={M.cop} castShadow receiveShadow /><mesh geometry={G.ratchet} material={M.steel} position={[0, 0, 0.09]} castShadow /></group>
      <group position={[...ESC, 0.22]} ref={esc}><mesh geometry={G.esc} material={M.steel} castShadow /></group><group position={[ESC[0] - 0.72, ESC[1] - 0.03, 0.3]} ref={fork}><mesh geometry={G.fork} material={M.steel} rotation={[0, 0, 0.55]} scale={0.8} castShadow /></group>
      <group position={[...BAL, 0.36]}><group ref={bal}><mesh geometry={G.balance} material={M.chaton} castShadow />{[0, 1].map((k) => <mesh key={k} geometry={G.arm} material={M.chaton} rotation={[0, 0, (k * Math.PI) / 2]} castShadow />)}{Array.from({ length: 16 }, (_, i) => { const a = ((i + 0.5) / 16) * TAU; return <mesh key={i} geometry={G.nut} material={i % 4 ? M.chaton : M.blue} position={[Math.cos(a) * 0.93, Math.sin(a) * 0.93, 0]} rotation={[0, 0, a]} /> })}</group><mesh ref={hair} geometry={G.spring} material={M.spring} position={[0, 0, 0.08]} /></group>
      {G.arms.map((g, i) => <mesh key={i} geometry={g} material={M.bridge} position={[0, 0, i === 3 ? Zb + 0.06 : Zb]} castShadow receiveShadow />)}
      {[AT[0], AT[1], AT[2]].map(([x, y]) => jewel(x, y, Zb + 0.14))}{jewel(...BAL, Zb + 0.2, 1.1)}{jewel(...ESC, Zb + 0.14, 0.72)}{jewel(...WIND, Zb + 0.14, 0.8)}
      {([[-3.05, -0.75], [-1.35, -2.98], [3.05, -0.1], [-2.42, 2.25], [1.5, 2.9], [2.75, -1.62]] as [number, number][]).map(([x, y], i) => screw(x, y, Zb + (i === 3 ? 0.19 : 0.13), i * 1.3))}{([[-2.75, 1.5], [2.95, 1.35], [-2.4, -2.05]] as [number, number][]).map(([x, y], i) => screw(x, y, -0.02, i))}
      <group position={[C[0], C[1], 0.86]}><mesh geometry={G.arc} material={M.steel} rotation={[0, 0, Math.PI / 2 - 2.25]} castShadow />
        <Copies n={37} geo={G.tickS} mat={M.steel} once move={(m) => dial(m, 37)} /><Copies n={7} geo={G.tickL} mat={M.chaton} once move={(m) => dial(m, 7)} />{[-2.25, 2.25].map((a) => <mesh key={a} position={[-Math.sin(a) * 1.98, Math.cos(a) * 1.98, -0.2]} rotation={[Math.PI / 2, 0, 0]} material={M.steel}><cylinderGeometry args={[0.035, 0.035, 0.45, 14]} /></mesh>)}
        <group ref={hand} position={[0, 0, 0.12]}><mesh geometry={G.hand} material={M.blue} castShadow /><mesh geometry={G.chaton} material={M.chaton} position={[0, 0, 0.03]} /><mesh geometry={G.jewel} material={M.ruby} position={[0, 0, 0.03]} /></group>
        <Part on={step >= 2}><group rotation={[0, 0, -AIM]}><mesh geometry={G.mark} material={M.chaton} position={[0, 2.04, 0]} castShadow /></group>{arc > 0.03 && <mesh rotation={[0, 0, Math.PI / 2 - Math.max(end, AIM)]} position={[0, 0, 0.06]}><ringGeometry args={[1.8, 1.9, 90, 1, 0, arc]} /><meshBasicMaterial color={close ? '#5CF0A8' : '#FF3D57'} toneMapped={false} /></mesh>}</Part></group>
      <Part on={step >= 2 && step < 5}><Note text={close ? 'No mistake!' : `Mistake ${arc.toFixed(2)}`} at={[1.05, 2.72, 1.3]} h={0.34} ink={close ? '#8CF7C0' : '#FFB4BE'} /></Part>
      <Part on={step < 2}>{(['First gear', 'Middle', 'Answer'] as const).map((n, i) => <Note key={n} text={n} at={[AT[i][0] + [0, 0.1, 0.4][i], AT[i][1] - RAD[i] * [0.58, 0.55, 0.52][i], 1]} h={0.22} />)}</Part>
      <Part on={step === 3}>{[0, 1].map((i) => <Note key={i} text={`moves it × ${share(i).toFixed(2)}`} at={[AT[i][0], AT[i][1] + (i ? -0.55 : -0.62), 1.05]} h={0.25} ink="#FFD98A" />)}</Part>
      <Copies n={34} geo={G.bead} mat={M.spark} shadow={false} catches={false} move={(m, t, d) => { const on = step === 1 || back; for (let i = 0; i < 34; i++) { const g = Math.floor(i / 11), k = (t * 0.3 + g / 3.1 - (i % 11) * 0.011 + 5) % 1, u = back ? 1 - k : k, p = path[Math.min(299, Math.max(0, Math.round(u * 299)))]; pose.position.copy(p); pose.rotation.set(0, 0, 0); pose.scale.setScalar(on ? (1 - (i % 11) / 12) * Math.sin(k * Math.PI) ** 0.4 * 1.25 : 0.0001); pose.updateMatrix(); m.setMatrixAt(i, pose.matrix); m.setColorAt(i, tint.set(back ? '#FF5468' : '#A9E4FF').multiplyScalar(1.5 - (i % 11) * 0.09)) } void d }} />
      <Part on={crowd} from={0.75} speed={2.4}><Crowd on={crowd} g={G.many} m={[M.rose, M.gold, M.deep, M.steel]} jewel={G.jewel} ruby={M.ruby} spin={s} /></Part>
    </group></>
}
function dial(m: InstancedMesh, n: number) { for (let i = 0; i < n; i++) { const a = -2.25 + (i / (n - 1)) * 4.5; pose.position.set(-Math.sin(a) * 1.98, Math.cos(a) * 1.98, 0); pose.rotation.set(0, 0, a); pose.scale.setScalar(1); pose.updateMatrix(); m.setMatrixAt(i, pose.matrix) } }
function Crowd({ on, g, m, jewel, ruby: red, spin }: { on: boolean; g: ExtrudeGeometry[]; m: Mesh['material'][]; jewel: LatheGeometry; ruby: Mesh['material']; spin: React.RefObject<{ free: number }> }) {
  const rot = useRef<number[]>(CROWD.all.map(() => 0)), sets = useMemo(() => g.map((_, k) => CROWD.all.map((o, i) => ({ ...o, i })).filter((o) => o.k === k)), [g])
  useFrame(() => { if (on) CROWD.all.forEach((o, i) => { rot.current[i] = o.from < 0 ? spin.current.free * (i % 2 ? 1 : -1) : mesh(rot.current[o.from], CROWD.all[o.from].n, o.n, o.th) }) }, -1)
  const z: V3 = [0, 0, -0.45]
  return <group position={z}>{sets.map((list, k) => <Copies key={k} n={list.length} geo={g[k]} mat={m[k] as never} shadow={false} move={(q, _, d) => { if (d && !on) return; list.forEach((o, i) => { pose.position.set(o.x, o.y, 0); pose.rotation.set(0, 0, rot.current[o.i]); pose.scale.setScalar(1); pose.updateMatrix(); q.setMatrixAt(i, pose.matrix) }) }} />)}
    <Copies n={CROWD.all.length} geo={jewel} mat={red as never} once shadow={false} move={(q) => CROWD.all.forEach((o, i) => { pose.position.set(o.x, o.y, 0.06); pose.rotation.set(0, 0, 0); pose.scale.setScalar(1); pose.updateMatrix(); q.setMatrixAt(i, pose.matrix) })} /></group>
}
