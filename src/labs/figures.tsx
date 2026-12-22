import { useEffect, useMemo, useRef, useState } from 'react'
import { sigmoid } from '../engine/mlp'
import { softmax } from '../engine/tensors'
import { SAMPLES } from '../engine/models'
import { PlayControls, Slider, fmt } from '../ui/controls'
import { useReduced, useTicker } from '../ui/hooks'
import { C, css, inkRgb, seq, signed, signedRgb, paint } from '../ui/draw'
import { MapView } from './CnnLab'

/** One neuron splits the plane with a line. */
export function NeuronFig() {
  const [w1, a] = useState(1.6), [w2, b] = useState(1), [b0, c] = useState(-0.4), cv = useRef<HTMLCanvasElement>(null), [p, setP] = useState([0.6, 0.4])
  useEffect(() => paint(cv.current!, 60, 60, (i) => signedRgb((sigmoid(4 * (w1 * (((i % 60) + 0.5) / 30 - 1) + w2 * (1 - (Math.floor(i / 60) + 0.5) / 30) + b0)) * 2 - 1) * 0.5)), [w1, w2, b0])
  const z = w1 * p[0] + w2 * p[1] + b0, k = 60 / Math.max(0.6, Math.hypot(w1, w2)), n = Math.hypot(w1, w2) || 1, o = [-w1 * b0 / n ** 2, -w2 * b0 / n ** 2]
  return <div className="cols">
    <div style={{ position: 'relative', aspectRatio: '1', cursor: 'crosshair', border: `1px solid ${C.line}` }} onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setP([((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2]) }}>
      <canvas ref={cv} style={{ width: '100%', height: '100%' }} role="img" aria-label="Neuron output across the plane" />
      <svg viewBox="-100 -100 200 200" style={{ position: 'absolute', inset: 0 }}><path d="M-100 0H100M0-100V100" stroke="#fff" strokeWidth="1" /><line x1={o[0] * 100 - w2 / n * 300} y1={-o[1] * 100 - w1 / n * 300} x2={o[0] * 100 + w2 / n * 300} y2={-o[1] * 100 + w1 / n * 300} stroke={C.text} strokeWidth="1.4" />
        <line x1={o[0] * 100} y1={-o[1] * 100} x2={o[0] * 100 + w1 * k / 2.2} y2={-o[1] * 100 - w2 * k / 2.2} stroke={C.accent} strokeWidth="2.6" /><circle cx={o[0] * 100 + w1 * k / 2.2} cy={-o[1] * 100 - w2 * k / 2.2} r="3.6" fill={C.accent} /><circle cx={p[0] * 100} cy={-p[1] * 100} r="5" fill="#fff" stroke={C.text} strokeWidth="1.6" /></svg>
    </div>
    <div className="stack"><Slider label="Weight on x" min={-3} max={3} value={w1} onChange={a} /><Slider label="Weight on y" min={-3} max={3} value={w2} onChange={b} /><Slider label="Bias" min={-3} max={3} value={b0} onChange={c} />
      <p className="mono">{fmt(w1)} &times; {fmt(p[0])} + {fmt(w2)} &times; {fmt(p[1])} + {fmt(b0)} = <b className={z >= 0 ? 'pos' : 'neg'}>{fmt(z)}</b></p><p className="small">The black line is where the sum is exactly zero. The weights (purple arrow) set which way it faces. The bias slides it. Click the plane to move the test point.</p></div>
  </div>
}
/** 1D descent with a tangent line. */
export function SlopeFig() {
  const f = (x: number) => 0.25 * x ** 4 - 0.9 * x * x + 0.25 * x + 1.2, d = (x: number) => x ** 3 - 1.8 * x + 0.25
  const [x, setX] = useState(2), [lr, setLr] = useState(0.12), [tr, setTr] = useState<number[]>([]), [play, setPlay] = useState(false), box = useRef<HTMLDivElement>(null), reduced = useReduced()
  const X = (v: number) => 40 + ((v + 2.4) / 4.8) * 600, Y = (v: number) => 250 - v * 72, g = d(x)
  const step = () => { const n = x - lr * g; setTr([...tr, x].slice(-40)); setX(Math.max(-2.4, Math.min(2.4, n))); if (Math.abs(lr * g) < 1e-4 || tr.length > 60) setPlay(false) }
  useTicker(step, play, reduced ? 2 : 4, box)
  const pick = (e: React.PointerEvent<SVGSVGElement>) => { const r = e.currentTarget.getBoundingClientRect(); setPlay(false); setTr([]); setX(Math.max(-2.4, Math.min(2.4, (((e.clientX - r.left) / r.width) * 680 - 40) / 600 * 4.8 - 2.4))) }
  return <div ref={box} className="stack"><svg className="big-t" viewBox="0 0 680 280" width="100%" style={{ cursor: 'ew-resize', touchAction: 'pan-y' }} onPointerDown={pick} onPointerMove={(e) => e.buttons && pick(e)} role="img" aria-label="A loss curve with a point and its tangent">
    <line x1="30" x2="650" y1="250" y2="250" stroke={C.line2} /><path d={Array.from({ length: 121 }, (_, i) => { const v = -2.4 + i * 0.04; return `${i ? 'L' : 'M'}${X(v)} ${Y(f(v))}` }).join('')} fill="none" stroke={C.text} strokeWidth="2" />
    {tr.map((v, i) => <circle key={i} cx={X(v)} cy={Y(f(v))} r="4" fill={C.accent} opacity={0.15 + (0.5 * i) / tr.length} />)}
    <line x1={X(x) - 70 / Math.hypot(1, g * 0.576)} x2={X(x) + 70 / Math.hypot(1, g * 0.576)} y1={Y(f(x)) + (70 * g * 0.576) / Math.hypot(1, g * 0.576)} y2={Y(f(x)) - (70 * g * 0.576) / Math.hypot(1, g * 0.576)} stroke={C.orange} strokeWidth="2.6" />
    <circle cx={X(x)} cy={Y(f(x))} r="8" fill={C.accent} stroke="#fff" strokeWidth="2" /><text x="650" y="270" textAnchor="end" fontSize="14" fill="#626873">weight</text><text x="654" y="16" textAnchor="end" fontSize="14" fill="#626873">loss</text>
  </svg><div className="cols"><div className="stack"><Slider label="Position" min={-2.4} max={2.4} value={x} onChange={(v) => { setX(v); setTr([]); setPlay(false) }} /><Slider label="Learning rate" min={0.01} max={0.6} value={lr} onChange={setLr} /></div><div className="stack"><p className="mono">{fmt(x)} &minus; {fmt(lr)} &times; <span className="neg">{fmt(g)}</span> = {fmt(x - lr * g)}</p><PlayControls playing={play} onPlay={() => setPlay(!play)} onStep={step} /></div></div></div>
}
/** A chain of three multipliers. */
export function ChainFig() {
  const [w, setW] = useState(0.5), a = 3 * w, b = a * 2, c = b * -0.5, xs = [70, 250, 430, 610], v = [w, a, b, c], r = [3, 2, -0.5], g = [-3, -1, -0.5, 1]
  return <div className="stack"><div className="scroll-x"><svg viewBox="0 0 680 170" width="100%" style={{ minWidth: 520 }} role="img" aria-label="Local rates multiply along a chain">
    {r.map((k, i) => <g key={i}><line x1={xs[i] + 38} x2={xs[i + 1] - 38} y1="70" y2="70" stroke={C.blue} strokeWidth="2" /><text className="m" x={(xs[i] + xs[i + 1]) / 2} y="58" textAnchor="middle" fontSize="15" fill="#4F47C4">&times; {fmt(k, k % 1 ? 1 : 0)}</text><path d={`M${xs[i + 1] - 20} 118C${xs[i + 1] - 50} 142 ${xs[i] + 50} 142 ${xs[i] + 22} 120`} fill="none" stroke={C.orange} strokeWidth="1.8" /></g>)}
    {v.map((n, i) => <g key={i}><circle cx={xs[i]} cy="70" r="37" fill={signed(n / 6)} stroke={C.line2} /><text x={xs[i]} y="64" textAnchor="middle" fontSize="14">{['w', 'a', 'b', 'L'][i]}</text><text className="m" x={xs[i]} y="84" textAnchor="middle" fontSize="14">{fmt(n)}</text><text className="m" x={xs[i]} y="158" textAnchor="middle" fontSize="14" fill="#B4521A">{fmt(g[i], 1)}</text></g>)}
  </svg></div><div className="cols"><Slider label="Move w" min={-1} max={1} value={w} onChange={setW} /><p className="small">Raise w by 0.10 and L changes by 3 &times; 2 &times; (&minus;0.5) &times; 0.10 = <b className="mono">&minus;0.30</b>. Read the orange numbers from right to left: each is the one after it times the rate between them.</p></div></div>
}
/** 2D dot-product attention. */
export function QueryFig() {
  const [ang, setAng] = useState(35), [sh, setSh] = useState(3), words = ['cat', 'sat', 'red', 'mat'], ks = [20, 95, 200, -35], q = [Math.cos((ang * Math.PI) / 180), Math.sin((ang * Math.PI) / 180)], s = ks.map((k) => sh * (q[0] * Math.cos((k * Math.PI) / 180) + q[1] * Math.sin((k * Math.PI) / 180))), p = softmax(s)
  return <div className="cols"><svg viewBox="-120 -120 240 240" width="100%" role="img" aria-label="Query arrow and four key arrows"><circle r="85" fill="none" stroke={C.line} />
    {ks.map((k, i) => { const x = 85 * Math.cos((k * Math.PI) / 180), y = -85 * Math.sin((k * Math.PI) / 180); return <g key={k}><line x2={x} y2={y} stroke={C.blue} strokeWidth={1 + 7 * p[i]} opacity={0.35 + 0.65 * p[i]} strokeLinecap="round" /><text x={x * 1.22} y={y * 1.22 + 4} textAnchor="middle" fontSize="12.5">{words[i]}</text></g> })}
    <line x2={62 * q[0]} y2={-62 * q[1]} stroke={C.accent} strokeWidth="3.4" strokeLinecap="round" /><circle cx={62 * q[0]} cy={-62 * q[1]} r="5.5" fill={C.accent} /></svg>
    <div className="stack"><Slider label="Direction of the query" min={-180} max={180} step={1} value={ang} onChange={setAng} format={(v) => `${v}\u00b0`} /><Slider label="Length of the query" min={0} max={8} step={0.1} value={sh} onChange={setSh} format={(v) => fmt(v, 1)} />
      <table className="table"><thead><tr><th>Key</th><th>Dot product</th><th>Attention</th></tr></thead><tbody>{words.map((w, i) => <tr key={w}><td>{w}</td><td>{fmt(s[i])}</td><td style={{ background: seq(p[i] * 0.45) }}>{(p[i] * 100).toFixed(0)}%</td></tr>)}</tbody></table><p className="small">Aim the purple query at a word to attend to it. A longer query makes the choice more decisive.</p></div></div>
}
/** A 5x5 learned-style kernel sliding over a digit. */
export function SlideFig() {
  const im = SAMPLES[7][0], K = [-1, 0, 1, -2, 0, 2, -1, 0, 1], N = 26, [i, setI] = useState(260), [play, setPlay] = useState(false), box = useRef<HTMLDivElement>(null), reduced = useReduced()
  const out = useMemo(() => Float32Array.from({ length: N * N }, (_, j) => K.reduce((s, k, m) => s + k * im[(Math.floor(j / N) + Math.floor(m / 3)) * 28 + (j % N) + (m % 3)], 0)), [im]) // eslint-disable-line react-hooks/exhaustive-deps
  useTicker(() => setI((v) => { if (v >= N * N - 1) { setPlay(false); return v } return v + 1 }), play, reduced ? 4 : 40, box)
  const r = Math.floor(i / N), c = i % N, shown = useMemo(() => out.map((v, j) => (j <= i ? Math.max(0, v) : 0)), [out, i])
  return <div ref={box} className="stack"><div className="cols" style={{ alignItems: 'start' }}>
    <svg viewBox="0 0 28 28" width="100%" style={{ border: `1px solid ${C.line}` }} role="img" aria-label="Digit with the filter window">{Array.from(im, (v, j) => v > 0.02 ? <rect key={j} x={j % 28} y={Math.floor(j / 28)} width="1.02" height="1.02" fill={css(inkRgb(v))} /> : null)}{K.map((k, m) => <rect key={m} x={c + (m % 3)} y={r + Math.floor(m / 3)} width="1" height="1" fill={signed(k / 2)} opacity=".55" />)}<rect x={c} y={r} width="3" height="3" fill="none" stroke={C.accent} strokeWidth=".3" /></svg>
    <div style={{ position: 'relative' }}><div style={{ aspectRatio: '1', display: 'grid' }}><MapFill data={shown} size={N} /></div></div></div>
    <Slider label="Filter position" min={0} max={N * N - 1} step={1} value={i} onChange={(v) => { setPlay(false); setI(v) }} format={() => `row ${r + 1}, column ${c + 1}, response ${fmt(out[i])}`} />
    <PlayControls playing={play} playLabel="Slide" onPlay={() => { if (i >= N * N - 1) setI(0); setPlay(!play) }} onStep={() => setI(Math.min(N * N - 1, i + 1))} onReset={() => { setPlay(false); setI(0) }} /></div>
}
function MapFill({ data, size }: { data: Float32Array; size: number }) { return <div className="fill"><style>{'.fill canvas{width:100%!important;height:auto!important;aspect-ratio:1}'}</style><MapView data={data} size={size} max={4} /></div> }
/** Value iteration along a corridor. */
export function CorridorFig() {
  const [g, setG] = useState(0.9), [n, setN] = useState(3), N = 9, v = useMemo(() => { let V = new Array(N).fill(0); for (let k = 0; k < n; k++) V = V.map((_, i) => (i === N - 1 ? 0 : i === N - 2 ? 1 : g * Math.max(V[i + 1], V[Math.max(0, i - 1)]))); return V }, [g, n])
  return <div className="stack"><div className="scroll-x"><svg viewBox="0 0 722 120" width="100%" style={{ minWidth: 520 }} role="img" aria-label="Values spreading back from the goal">{v.map((x, i) => <g key={i} transform={`translate(${i * 80 + 1} 10)`}><rect width="80" height="80" fill={i === N - 1 ? '#DCEAFB' : signed(x * 0.7)} stroke={C.line2} /><text className="m" x="40" y="46" textAnchor="middle" fontSize="16">{i === N - 1 ? '' : fmt(x)}</text>{i === N - 1 && <text x="40" y="46" textAnchor="middle" fontSize="16" fontWeight="600" fill="#1F67C4">+1</text>}{x > 0 && <path d="M32 63H48M43 58L48 63L43 68" fill="none" stroke={C.text} strokeWidth="1.6" />}</g>)}</svg></div>
    <div className="cols"><Slider label="Update sweeps" min={0} max={9} step={1} value={n} onChange={setN} format={(v) => String(v)} /><Slider label="Discount" min={0.3} max={1} value={g} onChange={setG} /></div></div>
}
