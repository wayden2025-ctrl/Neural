import { useEffect, useRef, useState } from 'react'
import { animate } from 'motion/react'
import { fmt, Slider } from '../ui/controls'
import { useReduced } from '../ui/hooks'

const RATE = 0.3, L = (t: number) => (t - 2) ** 2 / 2, X = (t: number) => 40 + ((t + 1.5) / 7) * 560, Y = (v: number) => 320 - v * 45
const CURVE = Array.from({ length: 61 }, (_, i) => { const t = -1.5 + (i / 60) * 7; return `${i ? 'L' : 'M'}${X(t).toFixed(1)} ${Y(L(t)).toFixed(1)}` }).join('')
/** One gradient step, held in a single number that the sentence, picture, formula, and code all read. */
export default function FourWays() {
  const [t, setT] = useState(4.6), run = useRef<ReturnType<typeof animate> | null>(null), goal = useRef(4.6), reduced = useReduced()
  useEffect(() => () => run.current?.stop(), [])
  const slope = t - 2, next = t - RATE * slope, flat = Math.abs(slope) < 0.05, dir = slope > 0 ? 'left' : 'right'
  const set = (v: number) => { run.current?.stop(); goal.current = v; setT(v) }
  // A second press mid-step retargets from the current position instead of waiting.
  const step = () => { run.current?.stop(); goal.current -= RATE * (goal.current - 2); if (reduced) setT(goal.current); else run.current = animate(t, goal.current, { duration: 0.45, ease: [0.77, 0, 0.175, 1], onUpdate: setT }) }
  const k = 62 / Math.hypot(80, slope * 45), dx = 80 * k, dy = slope * 45 * k
  return <div className="fw">
    <div className="fw-pic">
      <svg viewBox="0 0 640 350" role="img" aria-label={`A bowl-shaped loss curve. The weight is ${fmt(t, 1)} and the slope there is ${fmt(slope, 1)}.`}>
        <path d="M40 320H600" stroke="var(--line-2)" /><path d={CURVE} fill="none" stroke="var(--text)" strokeWidth="2.2" />
        <path d={`M${X(t) - dx} ${Y(L(t)) + dy}L${X(t) + dx} ${Y(L(t)) - dy}`} stroke="var(--orange)" strokeWidth="3" strokeLinecap="round" />
        {!flat && <><path d={`M${X(t)} ${Y(L(t))}V320`} stroke="var(--line-2)" strokeDasharray="3 4" /><path d={`M${X(t)} 320H${X(next)}`} stroke="var(--accent)" strokeWidth="4" /><circle cx={X(next)} cy="320" r="5" fill="var(--bg)" stroke="var(--accent)" strokeWidth="2.4" /></>}
        <circle cx={X(t)} cy={Y(L(t))} r="9" fill="var(--accent)" stroke="var(--bg)" strokeWidth="2.5" />
        <text x="600" y="342" textAnchor="end" fontSize="14" fill="var(--text-3)">weight</text><text x="600" y="22" fontSize="14" fill="var(--text-3)" textAnchor="end">loss</text>
      </svg>
      <div className="fw-ctl"><Slider label="Weight" min={-1.4} max={5.4} step={0.1} value={t} onChange={set} /><button type="button" className="btn primary" onClick={step}>Take one step</button></div>
    </div>
    <dl className="fw-say">
      <div><dt>In words</dt><dd className="fw-words">{flat ? 'The curve is flat here. There is nothing left to improve.' : `The curve rises to the ${dir === 'left' ? 'right' : 'left'}, so move ${dir}. ${Math.abs(slope) > 1.5 ? 'It is steep, so take a big step.' : 'It is nearly level, so take a small step.'}`}</dd></div>
      <div><dt>In numbers</dt><dd className="num fw-eq">{fmt(t)} − 0.3 × <span className="neg">{slope < 0 ? `(${fmt(slope)})` : fmt(slope)}</span> = <span className="acc">{fmt(next)}</span></dd></div>
      <div><dt>In code</dt><dd><pre className="num">{`slope = weight - 2\nweight = weight - 0.3 * slope`}</pre></dd></div>
    </dl>
  </div>
}
