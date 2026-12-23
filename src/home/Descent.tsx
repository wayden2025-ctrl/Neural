import { lazy, Suspense, useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { Link } from 'react-router'
import { useScroll } from 'motion/react'
import { descend, height, LAND, STEPS, type End } from '../engine/landscape'
import { rng } from '../engine/rng'
import type { LandApi } from '../show/Land3D'
import { paint, setup } from '../ui/draw'
import { Icon } from '../ui/controls'
import { Words } from '../ui/Rise'
import { useReduced, useSize, webgl } from '../ui/hooks'
const Land3D = lazy(() => import('../show/Land3D'))

const SIZE: { id: keyof typeof STEPS; name: string; say: string }[] = [
  { id: 'small', name: 'Tiny', say: 'Tiny steps are safe but slow. Most balls run out of steps before they reach the bottom.' },
  { id: 'good', name: 'Medium', say: 'Medium steps settle at the bottom of a valley. Which valley depends on where the ball started.' },
  { id: 'large', name: 'Huge', say: 'Huge steps jump clean over the valley floor, so most balls never settle.' },
]
const ENDS: [End, string][] = [['best', 'reached the deepest valley'], ['stuck', 'settled in a shallower one'], ['short', 'ran out of steps'], ['lost', 'left the map']]
const zero = { best: 0, stuck: 0, short: 0, lost: 0 }

/** The same balls on a flat height map, for browsers without 3D. */
function Map2D({ api, lr, onEnd }: { api: RefObject<LandApi | null>; lr: number; onEnd: (e: End | null) => void }) {
  const [box, { w }] = useSize<HTMLDivElement>(), cv = useRef<HTMLCanvasElement>(null), h = Math.round((w * LAND.ry) / LAND.rx), [paths, setPaths] = useState<{ path: [number, number][]; end: End }[]>([])
  useEffect(() => { api.current = { drop: (at) => { const r = descend(at, lr); setPaths((p) => [...p.slice(-59), r]); onEnd(r.end) }, clear: () => { setPaths([]); onEnd(null) } } })
  useEffect(() => {
    if (!w) return; const g = setup(cv.current!, w, h), k = 150, off = document.createElement('canvas'), at = (p: [number, number]): [number, number] => [((p[0] / LAND.rx + 1) / 2) * w, ((p[1] / LAND.ry + 1) / 2) * h]
    paint(off, k, 100, (i) => { const v = Math.min(1, (height(((i % k) / k) * 6 - 3, (Math.floor(i / k) / 100) * 4 - 2) + 1.12) / 1.9); return [255 - 175 * v, 205 - 140 * Math.min(1, v * 1.6), 80 + 110 * v] }); g.imageSmoothingQuality = 'high'; g.drawImage(off, 0, 0, w, h)
    for (const b of paths) { g.strokeStyle = 'rgb(255 255 255 / .8)'; g.beginPath(); b.path.forEach((p, i) => (i ? g.lineTo(...at(p)) : g.moveTo(...at(p)))); g.stroke(); g.fillStyle = '#fff'; g.strokeStyle = '#1B1446'; g.beginPath(); g.arc(...at(b.path.at(-1)!), 6, 0, 7); g.fill(); g.stroke() }
  }, [paths, w, h])
  return <div className="land-2d" ref={box}><canvas ref={cv} style={{ height: h }} role="img" aria-label="A height map with one deep valley and three shallower ones." onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); api.current?.drop([((e.clientX - r.left) / r.width) * 6 - 3, ((e.clientY - r.top) / r.height) * 4 - 2]) }} /></div>
}
export default function Descent() {
  const track = useRef<HTMLElement>(null), reduced = useReduced(), api = useRef<LandApi | null>(null), rand = useRef(rng(5)), began = useRef(false), [near, setNear] = useState(false), [seen, setSeen] = useState(false), [size, setSize] = useState<keyof typeof STEPS>('good'), [n, setN] = useState<Record<End, number>>(zero)
  const { scrollYProgress: p } = useScroll({ target: track, offset: ['start 40%', 'end end'] }), total = n.best + n.stuck + n.short + n.lost
  useEffect(() => { const early = setTimeout(() => setNear(true), 2600), a = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '900px' }), b = new IntersectionObserver(([e]) => setSeen(e.isIntersecting)); a.observe(track.current!); b.observe(track.current!); return () => { clearTimeout(early); a.disconnect(); b.disconnect() } }, []) // prepared while the opening is on screen
  const onEnd = useCallback((e: End | null) => setN((v) => (e ? { ...v, [e]: v[e] + 1 } : zero)), [])
  const drop = (k: number) => { began.current = true; for (let i = 0; i < k; i++) setTimeout(() => api.current?.drop([(rand.current() * 2 - 1) * 2.6, (rand.current() * 2 - 1) * 1.6]), reduced ? 0 : i * 70) }
  // The first balls fall by themselves, once the land has risen and the scene is ready.
  useEffect(() => { if (!seen || reduced || !webgl) return; const t = setInterval(() => { if (began.current) clearInterval(t); else if (p.get() > 0.45 && api.current) drop(8) }, 250); return () => clearInterval(t) }, [seen, reduced, p])
  return <section ref={track} className={'land' + (webgl && !reduced ? ' deep' : '')}><div className="land-pin">
    {near && (webgl ? <Suspense fallback={null}><Land3D p={p} seen={seen} lr={STEPS[size]} api={api} onEnd={onEnd} still={reduced} /></Suspense> : <Map2D api={api} lr={STEPS[size]} onEnd={onEnd} />)}
    <div className="wrap land-h"><Words>Learning is stepping downhill</Words><div><p className="plain">Think of walking down a foggy hill. You can’t see the bottom, so you feel for the way down and take a step.</p><p>AI learns like this. High means many mistakes, low means few. Press the hill to drop a ball.</p></div></div>
    <div className="wrap land-c">
      <div className="land-k"><span id="step-size">Step size</span><div className="seg" role="group" aria-labelledby="step-size">{SIZE.map((s) => <button key={s.id} type="button" aria-pressed={size === s.id} onClick={() => { setSize(s.id); api.current?.clear(); drop(12) }}>{s.name}</button>)}</div><button type="button" className="btn primary lg" onClick={() => drop(20)}><Icon name="plus" />Drop 20 balls</button><button type="button" className="btn lg" onClick={() => { began.current = true; api.current?.clear() }}>Clear</button></div>
      <p>{SIZE.find((s) => s.id === size)!.say} <Link className="link" to="/learn/gradient-descent">Learn why</Link></p>
      <dl aria-live="off">{ENDS.map(([k, t]) => <div key={k} data-end={k}><dd className="num">{n[k]}</dd><dt>{t}</dt></div>)}</dl><span className="sr" role="status">{total ? `${total} balls finished. ${n.best} in the deepest valley.` : ''}</span>
    </div>
  </div></section>
}
