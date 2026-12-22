import { lazy, Suspense, useMemo, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { sigmoid } from '../engine/mlp'
import { PlayControls, Segmented, Slider, fmt } from '../ui/controls'
import { useReduced, useTicker, webgl } from '../ui/hooks'
import { C } from '../ui/draw'
import { Tex } from '../ui/Tex'

const Backprop3D = lazy(() => import('../three/Backprop3D'))
export interface P { x1: number; x2: number; y: number; w: number[]; b: number[] }
const INIT: P = { x1: 0.8, x2: 0.3, y: 1, w: [0.5, -0.6, 0.9, 0.4, -1.1, 0.7], b: [0.1, -0.2, 0] }
/** w = [x1h1, x2h1, x1h2, x2h2, h1o, h2o]; b = [h1, h2, o]. Sigmoid units with squared error. */
export function compute(p: P) {
  const { x1, x2, y, w, b } = p
  const z1 = w[0] * x1 + w[1] * x2 + b[0], z2 = w[2] * x1 + w[3] * x2 + b[1], h1 = sigmoid(z1), h2 = sigmoid(z2)
  const zo = w[4] * h1 + w[5] * h2 + b[2], o = sigmoid(zo), loss = 0.5 * (o - y) ** 2
  const dO = o - y, sO = o * (1 - o), eO = dO * sO, s1 = h1 * (1 - h1), s2 = h2 * (1 - h2), e1 = eO * w[4] * s1, e2 = eO * w[5] * s2
  return { z1, z2, h1, h2, zo, o, loss, dO, sO, eO, s1, s2, e1, e2, gw: [e1 * x1, e1 * x2, e2 * x1, e2 * x2, eO * h1, eO * h2], gb: [e1, e2, eO] }
}
const EDGES = [[0, 2], [1, 2], [0, 3], [1, 3], [2, 4], [3, 4]], POS = [[70, 90], [70, 270], [330, 90], [330, 270], [570, 180], [700, 180]]
const n = (v: number, d = 3) => { const s = fmt(v, d).replace('\u2212', '-'); return v < 0 && s.startsWith('-') ? `(${s})` : s }

export default function BackpropLab() {
  const [p, setP] = useState(INIT), [i, setI] = useState(0), [playing, setPlaying] = useState(false), [lr, setLr] = useState(2), [updates, setUpdates] = useState(0), [edge, setEdge] = useState(4), [view, setView] = useState<'2d' | '3d'>(webgl ? '3d' : '2d')
  const box = useRef<HTMLDivElement>(null), reduced = useReduced(), c = useMemo(() => compute(p), [p])
  const steps = useMemo(() => [
    { t: 'Start with the inputs', d: 'Two numbers enter the network. Nothing has been computed yet.', tex: `\\s{x_1}=${n(p.x1, 2)}\\qquad \\s{x_2}=${n(p.x2, 2)}`, e: [], nodes: [0, 1], back: false },
    { t: 'Forward: first hidden neuron', d: 'Multiply each input by its weight, add the bias, and squash the total with a sigmoid.', tex: `\\s{h_1}=\\sigma(\\underbrace{\\w{${n(p.w[0], 2)}}\\cdot${n(p.x1, 2)}+\\w{${n(p.w[1], 2)}}\\cdot${n(p.x2, 2)}+\\w{${n(p.b[0], 2)}}}_{z_1=${n(c.z1)}})=${n(c.h1)}`, e: [0, 1], nodes: [2], back: false },
    { t: 'Forward: second hidden neuron', d: 'The same recipe with different weights.', tex: `\\s{h_2}=\\sigma(\\underbrace{\\w{${n(p.w[2], 2)}}\\cdot${n(p.x1, 2)}+\\w{${n(p.w[3], 2)}}\\cdot${n(p.x2, 2)}+\\w{${n(p.b[1], 2)}}}_{z_2=${n(c.z2)}})=${n(c.h2)}`, e: [2, 3], nodes: [3], back: false },
    { t: 'Forward: the output', d: 'The hidden values become the inputs of the last neuron. This is the prediction.', tex: `\\s{o}=\\sigma(\\underbrace{\\w{${n(p.w[4], 2)}}\\cdot${n(c.h1)}+\\w{${n(p.w[5], 2)}}\\cdot${n(c.h2)}+\\w{${n(p.b[2], 2)}}}_{z_o=${n(c.zo)}})=${n(c.o)}`, e: [4, 5], nodes: [4], back: false },
    { t: 'Measure the loss', d: 'Half the squared distance from the target. Everything after this asks one question: what would change this number?', tex: `L=\\tfrac12(\\s{o}-y)^2=\\tfrac12(${n(c.o)}-${n(p.y, 0)})^2=${fmt(c.loss, 4)}`, e: [], nodes: [5], back: false },
    { t: 'Backward: error at the output', d: 'How the loss reacts to the output, times how the output reacts to its own sum. The product is the error signal of this neuron.', tex: `\\g{\\delta_o}=\\underbrace{(o-y)}_{${n(c.dO)}}\\cdot\\underbrace{o(1-o)}_{${n(c.sO)}}=\\g{${n(c.eO, 4)}}`, e: [], nodes: [4], back: true },
    { t: 'Backward: gradients of the last weights', d: 'Each weight gets the error signal in front of it times the value that came through it.', tex: `\\g{\\frac{\\partial L}{\\partial w_5}}=\\delta_o h_1=${n(c.eO, 4)}\\cdot${n(c.h1)}=\\g{${n(c.gw[4], 4)}}\\qquad\\g{\\frac{\\partial L}{\\partial w_6}}=\\delta_o h_2=\\g{${n(c.gw[5], 4)}}`, e: [4, 5], nodes: [4], back: true },
    { t: 'Backward: error reaches the hidden layer', d: 'The error travels back along the same weights. A large weight passes on a large share of the blame.', tex: `\\g{\\delta_1}=\\delta_o\\,\\w{w_5}\\,h_1(1-h_1)=\\g{${n(c.e1, 4)}}\\qquad\\g{\\delta_2}=\\delta_o\\,\\w{w_6}\\,h_2(1-h_2)=\\g{${n(c.e2, 4)}}`, e: [4, 5], nodes: [2, 3], back: true },
    { t: 'Backward: gradients of the first weights', d: 'The same rule once more: error in front, times value behind.', tex: `\\begin{array}{ll}\\g{\\nabla w_1}=\\delta_1x_1=${n(c.gw[0], 4)}&\\quad\\g{\\nabla w_2}=\\delta_1x_2=${n(c.gw[1], 4)}\\\\[4pt]\\g{\\nabla w_3}=\\delta_2x_1=${n(c.gw[2], 4)}&\\quad\\g{\\nabla w_4}=\\delta_2x_2=${n(c.gw[3], 4)}\\end{array}`, e: [0, 1, 2, 3], nodes: [0, 1], back: true },
  ], [p, c])
  const last = steps.length - 1, s = steps[i]
  useTicker(() => { if (i < last) setI(i + 1); else setPlaying(false) }, playing, 0.55, box)
  const update = () => { setP({ ...p, w: p.w.map((w, k) => w - lr * c.gw[k]), b: p.b.map((b, k) => b - lr * c.gb[k]) }); setUpdates(updates + 1); setPlaying(false) }
  const seenF = [0, 0, 1, 2, 3, 4], seenG = [8, 8, 8, 8, 6, 6], vals = [p.x1, p.x2, c.h1, c.h2, c.o, c.loss], names = ['x\u2081', 'x\u2082', 'h\u2081', 'h\u2082', 'o', 'L'], deltas = [null, null, c.e1, c.e2, c.eO, null], dSeen = [99, 99, 7, 7, 5, 99]
  const setW = (v: number) => { setP({ ...p, w: p.w.map((w, k) => (k === edge ? v : w)) }) }
  const h = 1e-4, numeric = (compute({ ...p, w: p.w.map((w, k) => (k === edge ? w + h : w)) }).loss - compute({ ...p, w: p.w.map((w, k) => (k === edge ? w - h : w)) }).loss) / (2 * h)
  return (
    <div className="lab" ref={box}>
      <div className="lab-bar">
        <PlayControls playing={playing} onPlay={() => { if (i === last) setI(0); setPlaying(!playing) }} onBack={() => { setPlaying(false); setI(Math.max(0, i - 1)) }} onStep={() => { setPlaying(false); setI(Math.min(last, i + 1)) }} onReset={() => { setP(INIT); setI(0); setPlaying(false); setUpdates(0) }} />
        <div className="legend push"><span><i className="ln" style={{ background: C.blue }} />Values forward</span><span><i className="ln" style={{ background: C.orange }} />Gradients backward</span></div>
        <Segmented label="View" value={view} options={[{ value: '2d', label: '2D' }, { value: '3d', label: '3D' }]} onChange={setView} />
      </div>
      <div className="lab-stage">
        {view === '3d' ? <><Suspense fallback={<div className="scene" style={{ height: 440 }} />}><Backprop3D w={p.w} grads={c.gw.map((g, k) => (i >= seenG[k] ? g : null))} values={vals.map((v, k) => (i >= seenF[k] ? v : null))} deltas={deltas.map((d, k) => (i >= dSeen[k] ? d : null))} names={names} edges={i === 4 || i === 5 ? [6] : s.e} nodes={s.nodes} back={s.back} sel={edge} onSel={setEdge} /></Suspense><p className="small">Thicker wires are larger weights. Pick a weight to change it.</p></>
        : <div className="scroll-x"><svg viewBox="0 0 770 350" width="100%" style={{ minWidth: 560 }} role="group" aria-label="A network with two inputs, two hidden neurons and one output">
          {EDGES.map(([a, b], k) => {
            const [x1, y1] = POS[a], [x2, y2] = POS[b], on = s.e.includes(k as never), t = k === 1 || k === 2 ? 0.27 : 0.5, mx = x1 + (x2 - x1) * t, my = y1 + (y2 - y1) * t
            return <g key={k} className="hit" tabIndex={0} role="button" aria-label={`Weight ${k + 1}, value ${fmt(p.w[k])}`} onClick={() => setEdge(k)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setEdge(k) } }}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth="22" />
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={on ? (s.back ? C.orange : C.blue) : C.line2} strokeWidth={on ? 3 : 1.5} />
              {on && !reduced && [0, 0.5].map((d) => <motion.circle key={`${i}-${d}`} r="4.5" fill={s.back ? C.orange : C.blue} initial={{ cx: s.back ? x2 : x1, cy: s.back ? y2 : y1 }} animate={{ cx: s.back ? x1 : x2, cy: s.back ? y1 : y2 }} transition={{ duration: 1.3, delay: d * 1.3, repeat: Infinity, ease: 'linear' }} />)}
              <rect className="ring" x={mx - 34} y={my - (i >= seenG[k] ? 21 : 12)} width="68" height={i >= seenG[k] ? 42 : 24} rx="5" fill="#fff" stroke={edge === k ? C.accent : C.line2} strokeWidth={edge === k ? 2 : 1} />
              <text className="m" x={mx} y={my + (i >= seenG[k] ? -4 : 4.5)} textAnchor="middle" fontSize="13" fill="#4F47C4">{fmt(p.w[k])}</text>
              {i >= seenG[k] && <text className="m" x={mx} y={my + 13} textAnchor="middle" fontSize="11.5" fill="#B4521A">{fmt(c.gw[k], 4)}</text>}
            </g>
          })}
          <line x1={570} y1={180} x2={700} y2={180} stroke={i === 4 ? C.blue : i === 5 ? C.orange : C.line2} strokeWidth={i === 4 || i === 5 ? 3 : 1.5} />
          {POS.map(([x, y], k) => {
            const on = s.nodes.includes(k as never), seen = i >= seenF[k]
            return <g key={k}><circle cx={x} cy={y} r="31" fill="#fff" stroke={on ? (s.back ? C.orange : C.blue) : C.line2} strokeWidth={on ? 3 : 1.5} />
              <text x={x} y={y - 5} textAnchor="middle" fontSize="15" fontWeight="500" fill={C.text}>{names[k]}</text><text className="m" x={x} y={y + 14} textAnchor="middle" fontSize="12.5" fill={seen ? '#1F67C4' : '#9AA0AB'}>{seen ? fmt(vals[k], 3) : '?'}</text>
              {deltas[k] !== null && i >= dSeen[k] && <text className="m" x={x} y={y + 50} textAnchor="middle" fontSize="12.5" fill="#B4521A">{'\u03b4 '}{fmt(deltas[k]!, 4)}</text>}
            </g>
          })}
        </svg></div>}
        <div aria-live="polite" style={{ minHeight: 190 }}>
          <div className="pane-title" style={{ fontSize: 17 }}>{s.t}<span className="small num">{i + 1} of {steps.length}</span></div>
          <p className="note">{s.d}</p><div style={{ marginTop: 14 }}><Tex block>{s.tex}</Tex></div>
        </div>
      </div>
      <div className="lab-side"><div className="stack two">
        <Slider label={`Selected weight, w${edge + 1}`} min={-3} max={3} value={Math.max(-3, Math.min(3, p.w[edge]))} onChange={setW} />
        <table className="table"><tbody><tr><th>Gradient from backprop</th><td>{fmt(c.gw[edge], 5)}</td></tr><tr><th>Gradient by nudging</th><td>{fmt(numeric, 5)}</td></tr></tbody></table>
        <p className="small">The second row moves w{edge + 1} by a tiny amount and measures the loss again. The two always agree.</p>
        <Slider label="Input x1" min={-1} max={1} value={p.x1} onChange={(v) => setP({ ...p, x1: v })} /><Slider label="Input x2" min={-1} max={1} value={p.x2} onChange={(v) => setP({ ...p, x2: v })} /><Slider label="Target y" min={0} max={1} step={1} value={p.y} onChange={(v) => setP({ ...p, y: v })} format={(v) => String(v)} />
        <Slider label="Learning rate" min={0.1} max={10} step={0.1} value={lr} onChange={setLr} format={(v) => fmt(v, 1)} />
        <div><button className="btn" onClick={update}>Apply one update</button><p className="small" style={{ marginTop: 10 }}>Loss is <span className="num">{fmt(c.loss, 5)}</span> after {updates} update{updates === 1 ? '' : 's'}.</p></div>
      </div></div>
    </div>
  )
}
