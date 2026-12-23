import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { AdditiveBlending, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, CylinderGeometry, Float32BufferAttribute, InstancedBufferAttribute, InstancedMesh, LatheGeometry, Mesh, MeshStandardMaterial, PlaneGeometry, ShaderMaterial, SphereGeometry, TubeGeometry, Vector2, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { rng } from '../engine/rng'
import { COLS, lay, ROWS, SAID, TALK, type Place } from '../guide/talk'
import { brass, dark, ruby, steel, wood } from './materials'
import { Copies, damp, Etch, grip, Lamps, Note, Part, pose, put, Studio, Table, tick, tint } from './stage'
import { wheel } from './Watch'

const SET = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ.,?\'-', W = 0.335, H = 0.56, TW = 0.3, TH = 0.245, N = ROWS * COLS, BW = COLS * W, BH = ROWS * H, MID = 2.75, X = (c: number) => (c - (COLS - 1) / 2) * W, Y = (r: number) => MID + ((ROWS - 1) / 2 - r) * H, CREAM = new Color('#F6EBD2'), GOLD = new Color('#FFC02E'), PINK = new Color('#FF86B4'), MINT = new Color('#4CF0A9')
const glyphs = () => {
  const c = document.createElement('canvas'), g = c.getContext('2d')!, F = '760 190px "Big Shoulders Variable"', t = new CanvasTexture(c); c.width = c.height = 1024; t.anisotropy = 8
  const draw = () => { g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = F + ', "Onest Variable", sans-serif'; [...SET].forEach((s, i) => g.fillText(s, (i % 8) * 128 + 64, Math.floor(i / 8) * 204.8 + 108, 112)); t.needsUpdate = true }
  draw(); void document.fonts.load(F, SET).then(draw); return t
}
/** One half of a letter card. Letters are printed on both halves, split at the hinge. */
function half(top: boolean) { const g = new PlaneGeometry(TW, TH, 1, 1).translate(0, top ? TH / 2 + 0.006 : -TH / 2 - 0.006, 0), u = g.getAttribute('uv'); for (let i = 0; i < u.count; i++) u.setY(i, top ? 0.5 + u.getY(i) * 0.5 : u.getY(i) * 0.5); return g }
function card(map: CanvasTexture) {
  const m = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.55, metalness: 0.05 }); m.onBeforeCompile = (s) => { s.uniforms.uMap = { value: map }; s.vertexShader = 'attribute float aG; varying vec2 vG; varying vec2 vC; varying vec3 vI;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=uv; vI=instanceColor; vG=vec2((mod(aG,8.)+uv.x)/8., 1.-(floor(aG/8.)+1.-uv.y)/5.);').replace('#include <color_vertex>', '')
    s.fragmentShader = 'uniform sampler2D uMap; varying vec2 vG; varying vec2 vC; varying vec3 vI;\n' + s.fragmentShader.replace('#include <color_fragment>', 'float ink=smoothstep(.35,.6,texture2D(uMap,vG).r); float e=abs(vC.y-.5)*2.; float side=min(vC.x,1.-vC.x); vec3 lit=vI; float hot=smoothstep(.12,.5,max(max(lit.r,lit.g),lit.b)-min(min(lit.r,lit.g),lit.b)); vec3 base=mix(vec3(.018,.018,.024),lit*.10,hot)*(.8+.35*e); base*=smoothstep(0.,.03,side)*.35+.65; diffuseColor.rgb=mix(base,lit*.92,ink);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vI*ink*(.12+hot*.75);') }
  return m
}
const thread = () => new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uT: { value: 0 }, uP: { value: 0 } }, vertexShader: 'attribute float aS; varying vec2 vU; varying float vS; varying vec3 vN; varying vec3 vV; void main(){vU=uv; vS=aS; vec4 p=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-p.xyz); gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 vU; varying float vS; varying vec3 vN; varying vec3 vV; uniform float uT; uniform float uP; void main(){ if(vU.x>uP*1.25-vS*.25) discard; float f=pow(max(dot(vN,vV),0.),1.5); float r=fract(vU.x*1.3-uT*(.35+vS*.35)+vS*7.); float bead=smoothstep(.9,1.,r)*2.6; vec3 c=mix(vec3(1.,.66,.16),vec3(1.,.30,.58),clamp(vU.x*1.15+vS*.2-.1,0.,1.)); gl_FragColor=vec4(c*(.10+f*.42+bead*.8),.85);}' })

export default function Flaps({ step, pick, choose }: { step: number; pick: number; choose: (i: number) => void }) {
  const base = useMemo(() => lay([...TALK.words, TALK.guess]), []), last = base.length - 1, looks = step >= 2 && step < 5
  const s = useRef({ cur: new Uint8Array(N), t: new Float32Array(N).fill(1), goal: new Uint8Array(N), col: new Float32Array(N * 3).fill(0.8), spin: new Float32Array(N), busy: 0, page: 0, page0: 0, words: base as Place[] })
  const map = useMemo(glyphs, []), M = useMemo(() => ({ card: card(map), brass: brass('brushed'), turned: brass('turned'), gold: brass('sunray', 0.24), dark: dark('brushed'), steel: steel('plain', 0.16), wood: wood('walnut'), woodY: wood('walnut', 'y'), thread: thread(), ruby: ruby(), shell: new MeshStandardMaterial({ color: '#0C0C12', roughness: 0.7, metalness: 0.4 }) }), [map])
  const G = useMemo(() => { const top = half(true), bot = half(false); return { top, bot, axle: new CylinderGeometry(0.012, 0.012, W, 10).rotateZ(Math.PI / 2), cog: wheel(0.05, 12, 0, 0.018, 0.012).rotateY(Math.PI / 2), big: [wheel(0.42, 40, 5, 0.06, 0.021), wheel(0.25, 24, 4, 0.06, 0.021), wheel(0.33, 32, 5, 0.06, 0.021)], knob: new LatheGeometry([[0, 0.05], [0.04, 0.048], [0.055, 0.03], [0.055, 0]].map(([x, y]) => new Vector2(x, y)), 26).rotateX(Math.PI / 2), foot: new LatheGeometry([[0, 0], [0.42, 0], [0.44, 0.04], [0.42, 0.09], [0.16, 0.15], [0.085, 0.3], [0.075, 1.2], [0, 1.2]].map(([x, y]) => new Vector2(x, y)), 60), peg: new LatheGeometry([[0, 0.16], [0.022, 0.155], [0.03, 0.13], [0.018, 0.11], [0.018, 0.03], [0.045, 0.015], [0.045, 0]].map(([x, y]) => new Vector2(x, y)), 22).rotateX(Math.PI / 2), bead: new SphereGeometry(0.03, 14, 10) } }, [])
  useEffect(() => { const a = [G.top, G.bot].map((g) => { const t = new InstancedBufferAttribute(new Float32Array(N * 2), 1); g.setAttribute('aG', t); return t }); return () => { a.length = 0 } }, [G])
  useEffect(() => { const q = s.current; if (step === 5) { q.page = 0; q.page0 = -1 } }, [step])
  const colour = (i: number): Color => { if (step === 5) return i === s.current.words.length - 1 ? MINT : CREAM; if (i === last) return step === 4 ? MINT : CREAM; if (i === pick && step >= 1) return GOLD; return looks && i < pick && TALK.look[pick][i] > 0.12 ? PINK : CREAM }
  const tops = useRef<InstancedMesh>(null), bots = useRef<InstancedMesh>(null), shaft = useRef<(Mesh | null)[]>([])
  useFrame(({ clock }, raw) => {
    const q = s.current, d = tick(raw), time = clock.elapsedTime, A = tops.current, B = bots.current; if (!A || !B) return
    if (step === 5) { const p = Math.floor(time / 4.6); if (p !== q.page0) { q.page0 = p; q.page++; q.words = SAID[q.page % SAID.length] } } else q.words = base
    q.goal.fill(0); const who = new Int16Array(N).fill(-1); q.words.forEach((p, i) => { const hide = step < 4 && i === last; [...p.w.toUpperCase()].forEach((ch, k) => { const c = p.r * COLS + p.c + k; who[c] = i; q.goal[c] = hide ? 255 : Math.max(0, SET.indexOf(ch)) }) })
    const ga = G.top.getAttribute('aG') as InstancedBufferAttribute, gb = G.bot.getAttribute('aG') as InstancedBufferAttribute; let busy = 0
    for (let i = 0; i < N; i++) {
      const r = Math.floor(i / COLS), c = i % COLS, x = X(c), y = Y(r), undecided = q.goal[i] === 255, L = SET.length
      // A real board can only turn forward, so each card runs through the alphabet until it reaches its letter.
      if (q.t[i] >= 1) { if (undecided ? Math.sin(time * 2.2 + c) > -0.3 : q.cur[i] !== q.goal[i]) { q.t[i] = 0; busy++ } } else { busy++; q.t[i] += d * (undecided ? 6.5 : 17 + ((i * 7) % 5)); q.spin[i] += d * 9; if (q.t[i] >= 1) { q.cur[i] = undecided ? 1 + (q.cur[i] % 26) : (q.cur[i] + 1) % L } }
      const live = q.t[i] < 1, now = q.cur[i], next = live ? (undecided ? 1 + (now % 26) : (now + 1) % L) : now, th = live ? q.t[i] ** 1.5 * Math.PI : 0, f = 1 - Math.exp(-7 * d), k = who[i] < 0 ? CREAM : colour(who[i]); q.col[i * 3] += (k.r - q.col[i * 3]) * f; q.col[i * 3 + 1] += (k.g - q.col[i * 3 + 1]) * f; q.col[i * 3 + 2] += (k.b - q.col[i * 3 + 2]) * f; tint.setRGB(q.col[i * 3], q.col[i * 3 + 1], q.col[i * 3 + 2])
      const set = (m: InstancedMesh, j: number, z: number, rx: number) => { pose.position.set(x, y, z); pose.rotation.set(rx, 0, 0); pose.scale.setScalar(1); pose.updateMatrix(); m.setMatrixAt(j, pose.matrix); m.setColorAt(j, tint) }
      set(A, i, 0.1, 0); set(B, i, 0.1, 0); set(A, N + i, 0.108, th); set(B, N + i, 0.108, live ? th - Math.PI : 0); ga.array[i] = next; gb.array[i] = now; ga.array[N + i] = now; gb.array[N + i] = live ? next : now
    }
    ga.needsUpdate = gb.needsUpdate = A.instanceMatrix.needsUpdate = B.instanceMatrix.needsUpdate = true; if (A.instanceColor) A.instanceColor.needsUpdate = true; if (B.instanceColor) B.instanceColor.needsUpdate = true
    q.busy = damp(q.busy, Math.min(1, busy / 14), 4, d); shaft.current.forEach((o, i) => { if (o) o.rotation.z += d * (0.3 + q.busy * 5) * [1, -40 / 24, (40 / 32)][i] })
  })
  const silk = useMemo(() => {
    if (!looks) return null; const r = rng(5), a = base[pick], from = new Vector3(X(a.c + (a.w.length - 1) / 2), Y(a.r) + 0.02, 0.34), parts: BufferGeometry[] = [], ends: Vector3[] = [from]
    TALK.look[pick].forEach((w, j) => { if (j >= pick || w <= 0.06) return; const b = base[j], to = new Vector3(X(b.c + (b.w.length - 1) / 2), Y(b.r) + 0.02, 0.34), n = Math.max(2, Math.round(w * 26)), l = from.distanceTo(to); ends.push(to); for (let i = 0; i < n; i++) { const e = r(), an = r() * 6.28, sp = Math.sqrt(r()) * (0.05 + w * 0.13), ox = Math.cos(an) * sp, oy = Math.sin(an) * sp, z = 0.55 + l * 0.26, p = [from.clone().setZ(0.36), from.clone().lerp(to, 0.16).add(new Vector3(ox * 0.8, oy * 0.8 + 0.06, z * 0.62)), from.clone().lerp(to, 0.5).add(new Vector3(ox * 2, oy * 2 + 0.14, z)), from.clone().lerp(to, 0.84).add(new Vector3(ox * 0.8, oy * 0.8 + 0.06, z * 0.62)), to.clone().setZ(0.36)], g = new TubeGeometry(new CatmullRomCurve3(p), 54, 0.0085, 6); g.setAttribute('aS', new Float32BufferAttribute(new Float32Array(g.getAttribute('position').count).fill(e), 1)); parts.push(g) } })
    return { g: parts.length ? mergeGeometries(parts)! : null, ends }
  }, [pick, looks, base])
  useEffect(() => { M.thread.uniforms.uP.value = 0; return () => { silk?.g?.dispose() } }, [silk, M])
  useFrame(({ clock }, raw) => { const u = M.thread.uniforms; u.uT.value = clock.elapsedTime; u.uP.value = damp(u.uP.value, 1, 2.6, tick(raw)) })
  const tap = (e: ThreeEvent<PointerEvent>, i: number) => { if (step < 1 || step > 4 || i >= last) return; e.stopPropagation(); grip.on = true; choose(i) }
  const fw = BW + 0.34, fh = BH + 0.34
  return <><Studio glow="#C04BFF" warm="#FFB07A" power={0.95} /><Lamps at={[-4, 8, 8]} reach={5.6} rim="#E49BFF" power={2.3} /><Table color="#1D0A2A" r={13} />
    <mesh position={[0, MID, -0.12]} receiveShadow material={M.shell}><boxGeometry args={[BW + 0.1, BH + 0.1, 0.12]} /></mesh>
    <instancedMesh ref={tops} args={[G.top, M.card, N * 2]} frustumCulled={false} castShadow receiveShadow /><instancedMesh ref={bots} args={[G.bot, M.card, N * 2]} frustumCulled={false} castShadow receiveShadow />
    <Copies n={N} geo={G.axle} mat={M.dark} once shadow={false} move={(m) => { for (let i = 0; i < N; i++) put(m, i, X(i % COLS), Y(Math.floor(i / COLS)), 0.1) }} />
    <Copies n={N} geo={G.cog} mat={M.brass} shadow={false} move={(m) => { for (let i = 0; i < N; i++) { pose.position.set(X(i % COLS) + W / 2, Y(Math.floor(i / COLS)), 0.125); pose.rotation.set(s.current.spin[i], 0, 0); pose.scale.setScalar(1); pose.updateMatrix(); m.setMatrixAt(i, pose.matrix) } }} />
    {Array.from({ length: ROWS - 1 }, (_, i) => <mesh key={i} position={[0, Y(i) - H / 2, 0.13]} material={M.dark}><boxGeometry args={[BW, 0.028, 0.1]} /></mesh>)}
    {([[0, fh / 2, fw + 0.3, 0.3], [0, -fh / 2, fw + 0.3, 0.3]] as const).map(([x, y, w, h], i) => <mesh key={i} position={[x, MID + y, 0.06]} material={M.wood} castShadow receiveShadow><boxGeometry args={[w, h, 0.5]} /></mesh>)}{[-1, 1].map((k) => <mesh key={k} position={[(k * fw) / 2, MID, 0.06]} material={M.woodY} castShadow receiveShadow><boxGeometry args={[0.3, fh - 0.3, 0.5]} /></mesh>)}
    {([[0, BH / 2 + 0.035, BW + 0.09, 0.03], [0, -BH / 2 - 0.035, BW + 0.09, 0.03], [-BW / 2 - 0.03, 0, 0.03, BH + 0.1], [BW / 2 + 0.03, 0, 0.03, BH + 0.1]] as const).map(([x, y, w, h], i) => <mesh key={i} position={[x, MID + y, 0.3]} material={M.brass}><boxGeometry args={[w, h, 0.05]} /></mesh>)}
    {[-1, 1].flatMap((a) => [-1, 0, 1].flatMap((b) => [<mesh key={`${a}${b}`} geometry={G.knob} material={M.turned} position={[(b * fw) / 2, MID + (a * fh) / 2, 0.31]} castShadow />]))}
    <mesh position={[-BW / 2 + 0.75, MID - fh / 2, 0.317]} material={M.brass}><boxGeometry args={[1.25, 0.15, 0.012]} /></mesh><Etch text="NEXT WORD" at={[-BW / 2 + 0.75, MID - fh / 2, 0.326]} h={0.1} />
    {[-2.2, 2.2].map((x) => <mesh key={x} geometry={G.foot} material={M.turned} position={[x, 0, 0]} castShadow receiveShadow />)}<mesh position={[0, 0.55, 0]} rotation={[0, 0, Math.PI / 2]} material={M.steel} castShadow><cylinderGeometry args={[0.035, 0.035, 4.4, 18]} /></mesh>
    {([[1.1, 0.85, 0.2], [1.1 - 0.67, 0.85, 0.2], [1.1 + 0.55, 0.85 + 0.51, 0.2]] as const).map((p, i) => <mesh key={i} ref={(o) => { shaft.current[i] = o }} geometry={G.big[i]} material={[M.gold, M.steel, M.gold][i]} position={[p[0], p[1] - 0.12, p[2]]} castShadow />)}
    {base.map((p, i) => <mesh key={i} position={[X(p.c + (p.w.length - 1) / 2), Y(p.r), 0.3]} onPointerDown={(e) => tap(e, i)}><planeGeometry args={[p.w.length * W, H]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>)}
    <group>{silk?.g && <mesh geometry={silk.g} material={M.thread} frustumCulled={false} renderOrder={4} />}{silk?.ends.map((p, i) => <group key={i} position={[p.x, p.y, 0.2]}><mesh geometry={G.peg} material={M.turned} castShadow /><mesh geometry={G.bead} material={M.ruby} position={[0, 0, 0.17]} /></group>)}</group>
    <Part on={step === 0}><Note text="?" at={[X(base[last].c + base[last].w.length + 0.5), Y(base[last].r), 0.4]} h={0.5} ink="#FFD76A" /></Part></>
}
