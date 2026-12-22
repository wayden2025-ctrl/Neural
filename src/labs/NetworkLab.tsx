import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { accuracy, ACTIVATIONS, createNet, dataset, forward, meanLoss, trainEpoch, type Activation, type DatasetName, type Net } from '../engine/mlp'
import { Icon, PlayControls, Segmented, Select, Slider, Tip, fmt } from '../ui/controls'
import { useReduced, useTicker, webgl } from '../ui/hooks'
import { C, paint, setup, signed, signedRgb } from '../ui/draw'

const Network3D = lazy(() => import('../three/Network3D'))
type Sel = { kind: 'w'; l: number; j: number; i: number } | { kind: 'b'; l: number; j: number }
const N = 44

export default function NetworkLab() {
  const [data, setData] = useState<DatasetName>('circles'), [noise, setNoise] = useState(0.1)
  const [hidden, setHidden] = useState([4, 3]), [act, setAct] = useState<Activation>('tanh'), [seed, setSeed] = useState(3)
  const [lr, setLr] = useState(0.1), [playing, setPlaying] = useState(false), [view, setView] = useState<'2d' | '3d'>(webgl ? '3d' : '2d')
  const [net, setNet] = useState<Net>(() => createNet([2, 4, 3, 1], 'tanh', 3)), [epoch, setEpoch] = useState(0), [hist, setHist] = useState<number[]>([])
  const [sel, setSel] = useState<Sel>({ kind: 'w', l: 0, j: 0, i: 0 }), [probe, setProbe] = useState<[number, number]>([0.2, 0.1])
  const box = useRef<HTMLDivElement>(null), reduced = useReduced()
  const samples = useMemo(() => dataset(data, noise), [data, noise])
  const rebuild = useCallback((h: number[], a: Activation, s: number) => {
    setNet(createNet([2, ...h, 1], a, s)); setEpoch(0); setHist([]); setSel({ kind: 'w', l: 0, j: 0, i: 0 })
  }, [])
  const step = () => {
    const n = trainEpoch(net, samples, lr, 10, 0, epoch)
    setNet(n); setEpoch(epoch + 1); setHist((h) => [...h, meanLoss(n, samples)].slice(-400))
  }
  useTicker(step, playing, reduced ? 4 : 30, box)
  const trace = forward(net, probe), loss = meanLoss(net, samples), acc = accuracy(net, samples)
  const layers = (h: number[]) => { setHidden(h); rebuild(h, act, seed) }
  const val = sel.kind === 'w' ? net.weights[sel.l][sel.j][sel.i] : net.biases[sel.l][sel.j]
  const setVal = (v: number) => setNet((n) => { const c = structuredClone(n); if (sel.kind === 'w') c.weights[sel.l][sel.j][sel.i] = v; else c.biases[sel.l][sel.j] = v; return c })
  const nm = (l: number, i: number) => (l === 0 ? (i ? 'y' : 'x') : l === net.sizes.length - 1 ? 'output' : `h${l}.${i + 1}`)
  return (
    <div className="lab" ref={box}>
      <div className="lab-bar">
        <PlayControls playing={playing} playLabel="Train" onPlay={() => setPlaying(!playing)} onStep={() => { setPlaying(false); step() }} stepLabel="One epoch" onReset={() => { setPlaying(false); const s = seed + 1; setSeed(s); rebuild(hidden, act, s) }} />
        <div className="push"><Segmented label="View" value={view} options={[{ value: '2d', label: '2D' }, { value: '3d', label: '3D' }]} onChange={setView} /></div>
      </div>
      <div className="lab-stage">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div className="stat"><div><b>{epoch}</b>{epoch === 1 ? 'epoch' : 'epochs'}</div><div><b>{loss.toFixed(3)}</b>loss</div><div><b>{(acc * 100).toFixed(0)}%</b>correct</div></div>
          <div className="row" role="group" aria-label="Hidden layers">
            <button className="btn" disabled={hidden.length === 0} onClick={() => layers(hidden.slice(0, -1))}><Icon name="minus" />Layer</button>
            <button className="btn" disabled={hidden.length === 4} onClick={() => layers([...hidden, 3])}><Icon name="plus" />Layer</button>
          </div>
        </div>
        {view === '2d' ? <Diagram net={net} a={trace.a} sel={sel} onSel={setSel} nm={nm} />
          : <Suspense fallback={<div className="scene" style={{ height: 440 }} />}><Network3D net={net} a={trace.a} sel={sel} onSel={setSel} nm={nm} /></Suspense>}
        {hidden.length > 0 && <div className="neurons" style={{ gridTemplateColumns: `repeat(${hidden.length}, minmax(0,1fr))`, paddingInline: `${((50 + 310 / (hidden.length + 1)) / 720) * 100}%` }}>
          {hidden.map((n, i) => (
            <div key={i} className="count">
              <button className="btn icon" aria-label={`Remove a neuron from hidden layer ${i + 1}`} disabled={n === 1} onClick={() => layers(hidden.map((v, k) => (k === i ? v - 1 : v)))}><Icon name="minus" /></button>
              <span className="num small" aria-label={`${n} neurons`}>{n}</span>
              <button className="btn icon" aria-label={`Add a neuron to hidden layer ${i + 1}`} disabled={n === 8} onClick={() => layers(hidden.map((v, k) => (k === i ? v + 1 : v)))}><Icon name="plus" /></button>
            </div>))}
        </div>}
        <div className="cols">
          <div><div className="pane-title"><span>What the network believes<Tip text="Every pixel is one forward pass. Click to send a different point through the network above." /></span></div><Boundary net={net} samples={samples} probe={probe} onProbe={setProbe} /></div>
          <div><div className="pane-title">Loss per epoch</div><LossCurve hist={hist} h={250} /><div className="legend" style={{ marginTop: 14 }}><span><i style={{ background: C.blue }} />Positive, class 1</span><span><i style={{ background: C.orange }} />Negative, class 0</span></div></div>
        </div>
      </div>
      <div className="lab-side"><div className="stack two">
        <div className="field">
          <Slider label={sel.kind === 'w' ? `Weight ${nm(sel.l, sel.i)} to ${nm(sel.l + 1, sel.j)}` : `Bias of ${nm(sel.l + 1, sel.j)}`} min={-6} max={6} step={0.05} value={Math.max(-6, Math.min(6, val))} onChange={(v) => { setPlaying(false); setVal(v) }} />
          <p className="small">Select any connection or neuron in the diagram to edit it.</p>
        </div>
        <Select label="Activation function" value={act} onChange={(a) => { setAct(a); rebuild(hidden, a, seed) }} options={(Object.keys(ACTIVATIONS) as Activation[]).map((k) => ({ value: k, label: { tanh: 'Tanh', relu: 'ReLU', sigmoid: 'Sigmoid', linear: 'None (linear)' }[k] }))} />
        <Select label="Dataset" value={data} onChange={(d) => { setData(d); rebuild(hidden, act, seed) }} options={[{ value: 'circles', label: 'Rings' }, { value: 'moons', label: 'Two moons' }, { value: 'xor', label: 'XOR quadrants' }, { value: 'spiral', label: 'Spiral (hard)' }, { value: 'linear', label: 'Two clusters' }]} />
        <Slider label="Learning rate" min={-3} max={0.5} step={0.1} value={Math.log10(lr)} onChange={(v) => setLr(10 ** v)} format={(v) => (10 ** v).toPrecision(2)} />
        <Slider label="Noise" min={0} max={0.5} step={0.02} value={noise} onChange={setNoise} />
        <p className="note"><b>Try this.</b> Pick Rings, set the activation to None, and train. However many layers you add, the boundary stays a straight line. Switch to Tanh and it can close into a loop.</p>
      </div></div>
    </div>
  )
}

function Diagram({ net, a, sel, onSel, nm }: { net: Net; a: number[][]; sel: Sel; onSel: (s: Sel) => void; nm: (l: number, i: number) => string }) {
  const W = 720, H = 330, L = net.sizes.length
  const at = (l: number, i: number) => [50 + (l * (W - 100)) / (L - 1), H / 2 + (i - (net.sizes[l] - 1) / 2) * Math.min(62, (H - 40) / net.sizes[l])]
  const key = (f: () => void) => (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f() } }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="group" aria-label="Network diagram. Select a neuron to edit its bias or a connection to edit its weight.">
      {net.weights.map((m, l) => m.map((row, j) => row.map((w, i) => {
        const [x1, y1] = at(l, i), [x2, y2] = at(l + 1, j), on = sel.kind === 'w' && sel.l === l && sel.j === j && sel.i === i, d = `M${x1} ${y1}C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}`
        return <g key={`${l}-${j}-${i}`} className="hit" onClick={() => onSel({ kind: 'w', l, j, i })}>
          <title>{`${nm(l, i)} to ${nm(l + 1, j)}: ${fmt(w)}`}</title>
          <path d={d} fill="none" stroke="transparent" strokeWidth="11" />
          {on && <path d={d} fill="none" stroke={C.accent} strokeWidth={Math.min(7, Math.abs(w) * 1.6 + 0.6) + 5} opacity=".25" />}
          <path d={d} fill="none" stroke={w >= 0 ? C.blue : C.orange} strokeWidth={Math.min(7, Math.abs(w) * 1.6 + 0.6)} opacity={0.25 + 0.6 * Math.min(1, Math.abs(w) / 2)} />
        </g>
      })))}
      {net.sizes.map((n, l) => Array.from({ length: n }, (_, i) => {
        const [x, y] = at(l, i), v = a[l][i], on = sel.kind === 'b' && sel.l === l - 1 && sel.j === i, pick = () => l > 0 && onSel({ kind: 'b', l: l - 1, j: i })
        return <g key={`${l}.${i}`} className={l ? 'hit' : ''} tabIndex={l ? 0 : undefined} role={l ? 'button' : undefined} aria-label={l ? `${nm(l, i)}, output ${fmt(v)}. Edit bias.` : undefined} onClick={pick} onKeyDown={key(pick)}>
          <circle className="ring" cx={x} cy={y} r="18" fill={signed(Math.max(-1, Math.min(1, l === L - 1 ? 2 * v - 1 : v)) * 0.75)} stroke={on ? C.accent : C.line2} strokeWidth={on ? 3 : 1.2} />
          <text className="m" x={x} y={y + 4} textAnchor="middle" fontSize="11.5" fill={C.text}>{fmt(v, 1)}</text>
          {l === 0 && <text x={x - 30} y={y + 5} fontSize="16" textAnchor="middle" fill={C.text}>{i ? 'y' : 'x'}</text>}
        </g>
      }))}
    </svg>
  )
}
function Boundary({ net, samples, probe, onProbe }: { net: Net; samples: { x: number[]; y: number }[]; probe: [number, number]; onProbe: (p: [number, number]) => void }) {
  const cv = useRef<HTMLCanvasElement>(null)
  useEffect(() => { paint(cv.current!, N, N, (i) => signedRgb((forward(net, [((i % N) + 0.5) / N * 2.4 - 1.2, 1.2 - (Math.floor(i / N) + 0.5) / N * 2.4]).a.at(-1)![0] * 2 - 1) * 0.5)) }, [net])
  const X = (v: number) => ((v + 1.2) / 2.4) * 100, Y = (v: number) => ((1.2 - v) / 2.4) * 100
  return (
    <div style={{ position: 'relative', aspectRatio: '1', border: `1px solid ${C.line}`, borderRadius: 6, overflow: 'hidden', cursor: 'crosshair' }} role="img" aria-label="Predicted class for every point, with the training data on top"
      onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); onProbe([((e.clientX - r.left) / r.width) * 2.4 - 1.2, 1.2 - ((e.clientY - r.top) / r.height) * 2.4]) }}>
      <canvas ref={cv} style={{ width: '100%', height: '100%' }} />
      <svg viewBox="0 0 100 100" style={{ position: 'absolute', inset: 0 }}>
        {samples.map((s, i) => <circle key={i} cx={X(s.x[0])} cy={Y(s.x[1])} r="1.25" fill={s.y ? C.blue : C.orange} stroke="#fff" strokeWidth=".4" />)}
        <circle cx={X(probe[0])} cy={Y(probe[1])} r="2.6" fill="none" stroke={C.text} strokeWidth=".8" /><circle cx={X(probe[0])} cy={Y(probe[1])} r=".7" fill={C.text} />
      </svg>
    </div>
  )
}
export function LossCurve({ hist, h = 170 }: { hist: number[]; h?: number }) {
  const cv = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const w = cv.current!.clientWidth, g = setup(cv.current!, w, h), m = Math.max(0.75, ...hist)
    g.strokeStyle = C.line; g.fillStyle = C.text2; g.font = '12px "Geist Mono Variable"'
    for (const v of [0, m / 2, m]) { const y = h - 8 - (v / m) * (h - 24); g.beginPath(); g.moveTo(34, y); g.lineTo(w, y); g.stroke(); g.fillText(v.toFixed(1), 0, y + 4) }
    if (hist.length < 2) { g.font = '14px "Onest Variable"'; g.fillText('Press Train to begin', 46, h / 2 - 12); return }
    g.strokeStyle = C.accent; g.lineWidth = 1.8; g.beginPath()
    hist.forEach((v, i) => g.lineTo(34 + (i / Math.max(60, hist.length - 1)) * (w - 38), h - 8 - (v / m) * (h - 24))); g.stroke()
  }, [hist, h])
  return <canvas ref={cv} style={{ width: '100%', height: h }} role="img" aria-label={hist.length ? `Loss is now ${hist.at(-1)!.toFixed(3)}` : 'No training yet'} />
}
