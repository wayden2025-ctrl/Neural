import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { gradient, initOpt, OPTIMIZERS, optStep, SURFACES, type OptimizerName, type OptState, type Vec2 } from '../engine/optim'
import { PlayControls, Select, Slider, fmt } from '../ui/controls'
import { useReduced, useTicker } from '../ui/hooks'
import { C, contours, setup } from '../ui/draw'
import { Tex } from '../ui/Tex'

const Landscape3D = lazy(() => import('../three/Landscape3D'))
const NAMES = Object.keys(OPTIMIZERS) as OptimizerName[]
const defaultLr = (k: OptimizerName, base: number) => (k === 'sgd' ? base : k === 'momentum' ? base * 0.25 : 0.05)

export default function DescentLab() {
  const [sid, setSid] = useState('ripples'), S = SURFACES.find((s) => s.id === sid)!
  const [kind, setKind] = useState<OptimizerName>('sgd'), [ghost, setGhost] = useState<OptimizerName | 'none'>('momentum')
  const [lr, setLr] = useState(S.lr), [beta, setBeta] = useState(0.9), [start, setStart] = useState<Vec2>(S.start)
  const [run, setRun] = useState<OptState[]>([initOpt(S.start)]), [run2, setRun2] = useState<OptState[]>([initOpt(S.start)]), [playing, setPlaying] = useState(false)
  const box = useRef<HTMLDivElement>(null), reduced = useReduced()
  const reset = (p: Vec2) => { setStart(p); setRun([initOpt(p)]); setRun2([initOpt(p)]) }
  const adv = (h: OptState[], k: OptimizerName, rate: number) => { const s = h.at(-1)!; return Math.max(Math.abs(s.p[0]), Math.abs(s.p[1])) > S.range * 3 ? h : [...h, optStep(k, s, gradient(S.f, s.p), rate, beta)] }
  const step = () => {
    setRun((h) => adv(h, kind, lr)); if (ghost !== 'none') setRun2((h) => adv(h, ghost, defaultLr(ghost, S.lr)))
    if (run.length > 300) setPlaying(false)
  }
  useTicker(step, playing, reduced ? 3 : 14, box)
  const s = run.at(-1)!, g = gradient(S.f, s.p), slope = Math.hypot(...g), away = Math.max(Math.abs(s.p[0]), Math.abs(s.p[1])) > S.range * 1.5
  const place = (p: Vec2) => reset(p.map((v) => Math.max(-S.range, Math.min(S.range, v))) as Vec2)
  const paths = useMemo(() => [{ pts: run.map((r) => r.p), color: C.accent }, ...(ghost === 'none' ? [] : [{ pts: run2.map((r) => r.p), color: C.blue }])], [run, run2, ghost])
  return (
    <div className="lab" ref={box}>
      <div className="lab-bar">
        <PlayControls playing={playing} playLabel="Descend" onPlay={() => setPlaying(!playing)} onStep={() => { setPlaying(false); step() }} onReset={() => { setPlaying(false); reset(start) }} />
        <div className="legend push"><span><i style={{ background: 'linear-gradient(90deg, #FFE07A 50%, ' + C.accent + ' 50%)' }} />{OPTIMIZERS[kind].name}</span>{ghost !== 'none' && <span><i style={{ background: 'linear-gradient(90deg, #fff 50%, ' + C.blue + ' 50%)', boxShadow: '0 0 0 1px ' + C.line2 }} />{OPTIMIZERS[ghost].name}</span>}</div>
      </div>
      <div className="lab-stage flush">
        <Suspense fallback={<div className="scene" style={{ borderRadius: 0 }} />}><Landscape3D surface={S} paths={paths} grad={g} onPick={(x, y) => { setPlaying(false); place([x, y]) }} /></Suspense>
        <div className="cols" style={{ padding: 20, borderTop: `1px solid ${C.line}` }}>
          <div><div className="pane-title">Seen from above</div><Contour S={S} paths={paths} grad={g} onPick={(p) => { setPlaying(false); place(p) }} start={start} /></div>
          <div className="stack">
            <div className="stat"><div><b>{s.t}</b>steps</div><div><b>{fmt(S.f(...s.p), 4)}</b>loss</div><div><b>{fmt(slope, 3)}</b>slope</div></div>
            <div><div className="pane-title">The update being applied</div><Tex block>{OPTIMIZERS[kind].tex}</Tex></div>
            <table className="table"><thead><tr><th>Coordinate</th><th>Position</th><th>Gradient</th></tr></thead><tbody>{['x', 'y'].map((n, i) => <tr key={n}><td>{n}</td><td>{fmt(s.p[i], 3)}</td><td className="neg">{fmt(g[i], 3)}</td></tr>)}</tbody></table>
            <p className="small" aria-live="polite">{away ? 'Diverged: each step overshoots by more than the last. Lower the learning rate.' : slope < 0.004 && s.t > 0 ? (S.minima.some((m) => Math.hypot(m[0] - s.p[0], m[1] - s.p[1]) < 0.06) ? (S.id === 'wells' && s.p[0] < 0 ? 'Settled in the shallower valley. The gradient is zero, so it cannot tell a deeper one exists.' : 'Converged to a lowest point.') : 'The slope is almost zero here, but this is not the lowest point.') : 'Click the map, or double-click the surface, to choose a new start.'}</p>
          </div>
        </div>
      </div>
      <div className="lab-side"><div className="stack two">
        <Select label="Landscape" value={sid} options={SURFACES.map((s) => ({ value: s.id, label: s.name }))} onChange={(v) => { const n = SURFACES.find((s) => s.id === v)!; setSid(v); setPlaying(false); setLr(defaultLr(kind, n.lr)); reset(n.start) }} />
        <p className="small">{S.note}</p>
        <Select label="Optimizer" value={kind} options={NAMES.map((k) => ({ value: k, label: OPTIMIZERS[k].name }))} onChange={(k) => { setKind(k); setLr(defaultLr(k, S.lr)); setPlaying(false); reset(start) }} />
        <p className="small">{OPTIMIZERS[kind].note}</p>
        <Slider label="Learning rate" min={-3} max={0.7} step={0.02} value={Math.log10(lr)} onChange={(v) => setLr(10 ** v)} format={(v) => (10 ** v).toPrecision(2)} />
        {kind !== 'sgd' && <Slider label="Memory (beta)" min={0} max={0.99} value={beta} onChange={setBeta} tip="How much of the running average is kept at each step." />}
        <Select label="Compare with" value={ghost} options={[{ value: 'none', label: 'Nothing' }, ...NAMES.map((k) => ({ value: k, label: OPTIMIZERS[k].name }))]} onChange={(v) => { setGhost(v); reset(start) }} />
        <p className="note"><b>Try this.</b> On the narrow ravine, raise the learning rate past 2.0 and watch plain descent bounce out along the steep axis.</p>
      </div></div>
    </div>
  )
}
export function Contour({ S, paths, grad, onPick, start }: { S: (typeof SURFACES)[number]; paths: { pts: Vec2[]; color: string }[]; grad?: Vec2; onPick?: (p: Vec2) => void; start?: Vec2 }) {
  const cv = useRef<HTMLCanvasElement>(null), R = S.range
  const lines = useMemo(() => { const vs: number[] = []; for (let i = 0; i < 900; i++) vs.push(S.f(-R + (2 * R * (i % 30)) / 29, -R + (2 * R * Math.floor(i / 30)) / 29)); vs.sort((a, b) => a - b); return contours(S.f, R, Array.from({ length: 13 }, (_, i) => vs[Math.floor(((i + 0.5) / 13) * 900)])) }, [S, R])
  useEffect(() => {
    const w = cv.current!.clientWidth, g = setup(cv.current!, w, w), X = (v: number) => ((v + R) / (2 * R)) * w
    g.lineCap = 'round'
    lines.forEach((l, i) => { g.strokeStyle = `rgb(99 91 219 / ${0.5 - i * 0.03})`; g.lineWidth = 1; g.beginPath(); l.forEach(([a, b, c, d]) => { g.moveTo(X(a), X(b)); g.lineTo(X(c), X(d)) }); g.stroke() })
    for (const p of [...paths].reverse()) {
      g.strokeStyle = g.fillStyle = p.color; g.lineWidth = 2; g.beginPath(); p.pts.forEach(([x, y]) => g.lineTo(X(x), X(y))); g.stroke()
      if (p.pts.length < 80) p.pts.forEach(([x, y]) => { g.beginPath(); g.arc(X(x), X(y), 2.4, 0, 7); g.fill() })
      const [x, y] = p.pts.at(-1)!; g.beginPath(); g.arc(X(x), X(y), 6, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.stroke()
    }
    if (grad) { const [x, y] = paths[0].pts.at(-1)!, n = Math.hypot(...grad); if (n > 1e-3) { const k = Math.min(46, 14 + n * 24) / n, ex = X(x) - grad[0] * k, ey = X(y) - grad[1] * k, th = Math.atan2(-grad[1], -grad[0]); g.strokeStyle = g.fillStyle = C.orange; g.lineWidth = 2; g.beginPath(); g.moveTo(X(x), X(y)); g.lineTo(ex, ey); g.stroke(); g.beginPath(); g.moveTo(ex + 7 * Math.cos(th), ey + 7 * Math.sin(th)); g.lineTo(ex + 5 * Math.cos(th + 2.2), ey + 5 * Math.sin(th + 2.2)); g.lineTo(ex + 5 * Math.cos(th - 2.2), ey + 5 * Math.sin(th - 2.2)); g.fill() } }
  }, [lines, paths, grad, R])
  return <canvas ref={cv} style={{ width: '100%', aspectRatio: '1', border: `1px solid ${C.line}`, borderRadius: 6, cursor: onPick ? 'crosshair' : undefined }} tabIndex={onPick ? 0 : undefined} role="img" aria-label="Contour map of the loss. Click, or use the arrow keys, to move the starting point."
    onKeyDown={onPick && start && ((e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { e.preventDefault(); onPick([start[0] + d[0] * R * 0.08, start[1] + d[1] * R * 0.08]) } })}
    onClick={onPick && ((e) => { const r = e.currentTarget.getBoundingClientRect(); onPick([((e.clientX - r.left) / r.width) * 2 * R - R, ((e.clientY - r.top) / r.height) * 2 * R - R]) })} />
}
