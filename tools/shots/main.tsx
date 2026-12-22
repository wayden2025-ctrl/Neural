import { useMemo, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { _roots } from '@react-three/fiber'
import { Spherical, Vector3, type PerspectiveCamera } from 'three'
import type { OrbitControls } from 'three-stdlib'
import { deepVars } from '../../src/worlds/World'
import { DEEP } from '../../src/worlds/beats'
import { createNet, dataset, forward, trainEpoch } from '../../src/engine/mlp'
import { gradient, initOpt, optStep, SURFACES } from '../../src/engine/optim'
import { lm, PROMPTS } from '../../src/engine/lm'
import { digitCnn, SAMPLES } from '../../src/engine/models'
import { filter3, KERNELS } from '../../src/engine/digits'
import { createQ, greedyPath, qStep, runEpisode, startOf, WORLDS } from '../../src/engine/gridworld'
import { rng } from '../../src/engine/rng'
import { compute } from '../../src/labs/BackpropLab'
import { sampleScene } from '../../src/labs/FilterLab'
import { PARTS } from '../../src/labs/TransformerLab'
import { C } from '../../src/ui/draw'
import Network3D from '../../src/three/Network3D'
import Landscape3D from '../../src/three/Landscape3D'
import Backprop3D from '../../src/three/Backprop3D'
import Surface3D from '../../src/three/Surface3D'
import Attention3D from '../../src/three/Attention3D'
import Transformer3D from '../../src/three/Transformer3D'
import Relief3D from '../../src/three/Relief3D'
import Cnn3D from '../../src/three/Cnn3D'
import Grid3D from '../../src/three/Grid3D'

const FPS = 30, NONE = Array(6).fill(null), BLANK = Array(6).fill(''), nil = () => {}
/** One recording: how long it runs, how close the camera sits, and what the lab is doing at frame i. */
interface Take { sec: number; zoom: number; poster: number; aim?: [number, number, number]; turn?: number; make: () => (i: number) => ReactNode }
const TAKES: Record<string, Take> = {
  'neural-network': { sec: 6, zoom: 0.93, poster: 150, make: () => {
    const d = dataset('circles', 0.1), nets = [createNet([2, 6, 5, 1], 'tanh', 3)]; for (let e = 0; e < 260; e++) nets.push(trainEpoch(nets[e], d, 0.1, 10, 0, e))
    return (i) => { const net = nets[Math.min(nets.length - 1, i)], a = (i / 180) * Math.PI * 2; return <Network3D net={net} a={forward(net, [Math.cos(a) * 0.5, Math.sin(a) * 0.5]).a} sel={{ kind: 'w', l: 9, j: 0, i: 0 }} onSel={nil} nm={() => ''} /> }
  } },
  'gradient-descent': { sec: 6, zoom: 0.82, poster: 130, turn: 0.15, aim: [0, 0.1, 0], make: () => {
    const S = SURFACES[4], go = (k: 'sgd' | 'momentum', lr: number) => { const r = [initOpt([1.8, -1.8])]; for (let i = 0; i < 90; i++) r.push(optStep(k, r[i], gradient(S.f, r[i].p), lr, 0.9)); return r }, a = go('sgd', S.lr), b = go('momentum', 0.02)
    return (i) => { const n = Math.max(1, Math.floor(i / 2.1) - 5); return <Landscape3D surface={S} grad={gradient(S.f, a[Math.min(a.length, n) - 1].p)} paths={[{ pts: a.slice(0, n).map((r) => r.p), color: C.accent }, { pts: b.slice(0, n).map((r) => r.p), color: C.blue }]} onPick={nil} /> }
  } },
  backpropagation: { sec: 7.2, zoom: 0.99, poster: 158, make: () => {
    const p = { x1: 0.8, x2: 0.3, y: 1, w: [0.5, -0.6, 0.9, 0.4, -1.1, 0.7], b: [0.1, -0.2, 0] }, c = compute(p), seenF = [0, 0, 1, 2, 3, 4], seenG = [8, 8, 8, 8, 6, 6], vals = [p.x1, p.x2, c.h1, c.h2, c.o, c.loss]
    const S = [[[], [0, 1], 0], [[0, 1], [2], 0], [[2, 3], [3], 0], [[4, 5], [4], 0], [[6], [5], 0], [[6], [4], 1], [[4, 5], [4], 1], [[4, 5], [2, 3], 1], [[0, 1, 2, 3], [0, 1], 1]] as [number[], number[], number][]
    return (f) => { const i = Math.min(8, Math.floor(f / 24)), s = S[i]; return <Backprop3D w={p.w} grads={c.gw.map((g, k) => (i >= seenG[k] ? g : null))} values={vals.map((v, k) => (i >= seenF[k] ? v : null))} deltas={NONE} names={BLANK} edges={s[0]} nodes={s[1]} back={!!s[2]} sel={-1} onSel={nil} /> }
  } },
  surfaces: { sec: 6, zoom: 0.86, poster: 40, aim: [0, 0.3, 0], make: () => {
    const f = (x: number, y: number) => Math.sin(x) * Math.cos(y)
    return (i) => { const a = (i / 180) * Math.PI * 2, p: [number, number] = [Math.cos(a) * 1.5, Math.sin(a) * 1.3]; return <Surface3D f={f} range={3} p={p} g={gradient(f, p)} plane onPick={nil} /> }
  } },
  attention: { sec: 6, zoom: 0.88, poster: 160, make: () => { const w = lm.split(PROMPTS[0].text), tr = lm.run(w); return (i) => <Attention3D tr={tr} head={PROMPTS[0].layer * 4 + PROMPTS[0].head} row={[13, 10, 7, 13, 4, 9][Math.floor(i / 30) % 6]} /> } },
  transformer: { sec: 7.2, zoom: 0.86, poster: 100, aim: [0, 0, 0], make: () => { const tr = lm.run(lm.split(PROMPTS[0].text)); return (i) => <Transformer3D tr={tr} ex={0.62 - 0.3 * Math.cos((i / 216) * Math.PI * 2)} sel={PARTS[Math.floor(i / 24) % PARTS.length].id} onSel={nil} /> } },
  filters: { sec: 6, zoom: 0.74, poster: 30, make: () => { const s = sampleScene(), out = [1, 2].map((k) => filter3(s.data, s.w, s.h, KERNELS[k].k)); return (i) => <Relief3D data={out[Math.floor(i / 90) % 2]} w={s.w} h={s.h} signed /> } },
  cnn: { sec: 7.2, zoom: 0.86, poster: 60, make: () => { const T = [3, 5, 8].map((n) => digitCnn.run(SAMPLES[n][0])); return (i) => <Cnn3D tr={T[Math.floor(i / 72) % 3]} sel={{ stage: 1 + (Math.floor(i / 18) % 4), map: Math.floor(i / 72) }} onSel={nil} /> } },
  'reinforcement-learning': { sec: 7.2, zoom: 1.14, poster: 190, make: () => {
    const W = WORLDS[0].world, q = createQ(W), r = rng(11), P = { alpha: 0.3, gamma: 0.95, epsilon: 0.2, slip: 0 }, film: { q: number[][]; pos: number }[] = []; let pos = startOf(W)
    for (let i = 0; i < 130; i++) { for (let k = 0; k < Math.floor(i / 22); k++) runEpisode(W, q, P, r); const s = qStep(W, q, pos, P, r); pos = s.done ? startOf(W) : s.next; film.push({ q: q.map((a) => [...a]) as never, pos }) }
    for (let i = 0; i < 400; i++) runEpisode(W, q, P, r); const best = greedyPath(W, q).path
    return (i) => { const f = Math.floor(i / 2); if (i < 130) return <Grid3D world={W} q={film[f * 2].q as never} ver={f} pos={film[f * 2].pos} path={[]} onPick={nil} />; const k = Math.floor((i - 130) / 7); return <Grid3D world={W} q={q} ver={999 + k} pos={best[Math.min(best.length - 1, k)]} path={best} onPick={nil} /> }
  } },
}
const rest = (n = 3) => new Promise<void>((r) => { const c = new MessageChannel(); let k = 0; c.port1.onmessage = () => (++k >= n ? r() : c.port2.postMessage(0)); c.port2.postMessage(0) }), real = (ms: number) => new Promise((r) => setTimeout(r, ms))
const host = document.getElementById('root')!, out = document.getElementById('out') as HTMLCanvasElement, g = out.getContext('2d')!, root = createRoot(host), URL_ = 'http://localhost:5191'
const jpeg = () => new Promise<Blob>((r) => out.toBlob((b) => r(b!), 'image/jpeg', 0.96)), post = (path: string, body?: Blob) => fetch(URL_ + path, { method: 'POST', body })
/** The lab's own CSS background, drawn once as a picture. */
async function sky(id: string) { const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><foreignObject width="1200" height="800"><div xmlns="http://www.w3.org/1999/xhtml" style="width:1200px;height:800px;background:${DEEP[id].bg}"></div></foreignObject></svg>`); await i.decode(); return i }
function Frame({ id, children }: { id: string; children: ReactNode }) { const v = useMemo(() => deepVars(id), [id]); return <div style={v}>{children}</div> }

async function open(id: string) {
  const t = TAKES[id], view = t.make(), bg = await sky(id), show = (i: number) => flushSync(() => root.render(<Frame key={id} id={id}>{view(i)}</Frame>))
  show(0); let cv: HTMLCanvasElement | null = null; for (let k = 0; k < 1500 && !(cv && _roots.has(cv as never)); k++) { await real(40); tick(16); cv = host.querySelector('canvas') }
  if (!cv || !_roots.has(cv as never)) throw Error(`no scene for ${id}: ${host.innerHTML.slice(0, 300)}`)
  await real(400); tick(16); await rest(6); const st = _roots.get(cv as never)!.store.getState(); st.setDpr(2)
  const cam = st.camera as PerspectiveCamera, ctl = st.controls as unknown as OrbitControls, aim = new Vector3(...(t.aim ?? ctl.target.toArray())), off = cam.position.clone().sub(ctl.target).multiplyScalar(t.zoom), base = new Spherical().setFromVector3(off)
  ctl.target.copy(aim); (ctl as { minDistance: number }).minDistance = 0.1; const n = Math.round(t.sec * FPS)
  const draw = async (i: number) => { show(i); await rest(2); const a = ((i % n) / n) * Math.PI * 2, s = base.clone(); s.theta += (t.turn ?? 0) + 0.2 * Math.sin(a); s.phi += 0.05 * Math.sin(a + 1); cam.position.setFromSpherical(s).add(aim); cam.lookAt(aim); tick(1000 / 60); st.invalidate(); tick(1000 / 60); g.globalAlpha = 1; g.imageSmoothingQuality = 'high'; g.drawImage(bg, 0, 0); g.drawImage(cv!, 0, 0, 1200, 800) }
  return { draw, n, t }
}
async function record(id: string) {
  const { draw, n, t } = await open(id), K = 20, keep: ImageBitmap[] = []
  for (let i = -24; i < 0; i++) await draw(0) // let everything that eases in arrive first
  await post(`/start?id=${id}`)
  // The first frames are held back and faded in over the last ones, so the loop has no visible join.
  for (let i = 0; i < n + K; i++) {
    await draw(i); if (i < K) { keep.push(await createImageBitmap(out)); continue }
    if (i >= n) { g.globalAlpha = (i - n + 1) / K; g.drawImage(keep[i - n], 0, 0); g.globalAlpha = 1 }
    if (i === t.poster) await post(`/image?id=${id}`, await new Promise<Blob>((r) => out.toBlob((b) => r(b!), 'image/png')))
    await post(`/frame?id=${id}`, await jpeg())
  }
  await post(`/end?id=${id}`)
}
const q = new URLSearchParams(location.search), done: string[] = []; Object.assign(window, { done, bad: '' })
;(async () => {
  const go = q.get('go'), see = q.get('see')
  if (see) { const { draw } = await open(see), t = Math.round(+(q.get('t') ?? 2) * FPS); for (let i = Math.max(0, t - 60); i <= t; i++) await draw(i); done.push(see) }
  else if (go) { const [id, ...more] = go === 'all' ? Object.keys(TAKES) : go.split(','); await record(id); if (more.length) location.search = `?go=${more.join()}`; else done.push(id) } // a fresh page for each
})().catch((e) => { (window as never as { bad: string }).bad = String(e.stack ?? e) })
declare global { function tick(ms: number): void }
