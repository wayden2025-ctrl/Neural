import { lazy, Suspense, useMemo, useState } from 'react'
import { parseExpr } from '../engine/expr'
import { gradient, type Vec2 } from '../engine/optim'
import { Slider, Toggle, fmt } from '../ui/controls'

const Surface3D = lazy(() => import('../three/Surface3D'))
const PRESETS: [string, string][] = [['Wave', 'sin(x) * cos(y)'], ['Saddle', '(x^2 - y^2) / 4'], ['Sigmoid unit', '1 / (1 + exp(-(2x + y)))'], ['Bell', 'exp(-(x^2 + y^2) / 2)'], ['Two ReLUs', '(x + abs(x)) / 2 + (y + abs(y)) / 2'], ['Rosenbrock', 'log(1 + (1 - x)^2 + 10 (y - x^2)^2)']]
export default function SurfaceLab() {
  const [src, setSrc] = useState(PRESETS[0][1]), [good, setGood] = useState(PRESETS[0][1]), [err, setErr] = useState(''), [range, setRange] = useState(3), [p, setP] = useState<Vec2>([1, 0.6]), [plane, setPlane] = useState(true)
  const f = useMemo(() => parseExpr(good), [good])
  const edit = (s: string) => { setSrc(s); try { parseExpr(s); setGood(s); setErr('') } catch (e) { setErr((e as Error).message) } }
  const q: Vec2 = [Math.max(-range, Math.min(range, p[0])), Math.max(-range, Math.min(range, p[1]))], g = gradient(f, q), z = f(...q)
  return (
    <div className="lab">
      <div className="lab-stage flush"><Suspense fallback={<div className="scene" />}><Surface3D f={f} range={range} p={q} g={g} plane={plane} onPick={(x, y) => setP([x, y])} /></Suspense></div>
      <div className="lab-side"><div className="stack two">
        <div className="field"><label className="field-label" htmlFor="expr">Surface height, f(x, y)</label><input id="expr" className="text-in mono" value={src} spellCheck={false} autoComplete="off" aria-invalid={!!err} aria-describedby="expr-e" onChange={(e) => edit(e.target.value)} /><span id="expr-e" className="err" role="status">{err && `${err}. Showing the last valid surface.`}</span></div>
        <div className="chips">{PRESETS.map(([n, e]) => <button key={n} className="chip" onClick={() => edit(e)}>{n}</button>)}</div>
        <Slider label="x" min={-range} max={range} value={q[0]} onChange={(v) => setP([v, q[1]])} /><Slider label="y" min={-range} max={range} value={q[1]} onChange={(v) => setP([q[0], v])} />
        <Slider label="Visible range" min={1} max={8} step={0.5} value={range} onChange={setRange} format={(v) => `\u00b1${v}`} />
        <Toggle label="Tangent plane" value={plane} onChange={setPlane} />
        <table className="table"><tbody><tr><th>f(x, y)</th><td>{Number.isFinite(z) ? fmt(z, 3) : 'undefined'}</td></tr><tr><th>Slope along x</th><td>{Number.isFinite(g[0]) ? fmt(g[0], 3) : 'undefined'}</td></tr><tr><th>Slope along y</th><td>{Number.isFinite(g[1]) ? fmt(g[1], 3) : 'undefined'}</td></tr></tbody></table>
        <p className="small">The orange arrow is the gradient: the direction of steepest climb. The plane touches the surface with the same two slopes. Functions: sin, cos, tan, exp, log, sqrt, abs, tanh.</p>
      </div></div>
    </div>
  )
}
