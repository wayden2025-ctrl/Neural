import { useEffect, useMemo, useRef, useState } from 'react'
import { digitMlp } from '../engine/models'
import { inkRgb, paint, signedRgb } from '../ui/draw'
import { fmt } from '../ui/controls'

const W = digitMlp.t['l1.weight'].data, B = digitMlp.t['l1.bias'].data
const WM = Math.max(...W.map(Math.abs)) * 0.55
const pct = (i: number) => ({ left: `${((i % 14) / 14) * 100}%`, top: `${(Math.floor(i / 14) / 14) * 100}%` })

function Grid({ data, ink, label, px, onPx }: { data: ArrayLike<number>; ink?: boolean; label: string; px: number; onPx: (i: number | null) => void }) {
  const cv = useRef<HTMLCanvasElement>(null)
  useEffect(() => { const m = ink ? 1 : Math.max(1e-6, ...Array.from(data, Math.abs)); paint(cv.current!, 14, 14, (i) => (ink ? inkRgb(data[i]) : signedRgb(data[i] / m))) }, [data, ink])
  const at = (e: React.PointerEvent) => { const r = e.currentTarget.getBoundingClientRect(), c = (v: number) => Math.max(0, Math.min(13, Math.floor(v * 14))); onPx(c((e.clientY - r.top) / r.height) * 14 + c((e.clientX - r.left) / r.width)) }
  return <figure className="ns-grid"><div onPointerMove={at} onPointerDown={at} onPointerLeave={(e) => e.pointerType === 'mouse' && onPx(null)}><canvas ref={cv} role="img" aria-label={label} /><i style={pct(px)} /></div><figcaption>{label}</figcaption></figure>
}
function Mini({ j }: { j: number }) {
  const cv = useRef<HTMLCanvasElement>(null)
  useEffect(() => paint(cv.current!, 14, 14, (i) => signedRgb(W[j * 196 + i] / WM)), [j])
  return <canvas ref={cv} aria-hidden />
}
/** One hidden neuron of the network at the top of the page, computed for the same digit. */
export default function NeuronSum({ input }: { input: Float32Array }) {
  const h1 = useMemo(() => digitMlp.run14(input).h1, [input]), [pick, setPick] = useState<number | null>(null), [hover, setHover] = useState<number | null>(null)
  const j = pick ?? h1.indexOf(Math.max(...h1))
  const { w, prod, plus, minus, top } = useMemo(() => {
    const w = W.slice(j * 196, j * 196 + 196), prod = w.map((v, i) => v * input[i]); let plus = 0, minus = 0, top = 0
    prod.forEach((v, i) => { if (v > 0) plus += v; else minus -= v; if (Math.abs(v) > Math.abs(prod[top])) top = i })
    return { w, prod, plus, minus, top }
  }, [j, input])
  const px = hover ?? top, z = plus - minus + B[j], out = Math.max(0, z), m = Math.max(plus, minus, 1)
  return <div className="ns">
    <div className="ns-eq">
      <Grid data={input} ink label="The digit" px={px} onPx={setHover} /><b aria-hidden>×</b>
      <Grid data={w} label="What it learned" px={px} onPx={setHover} /><b aria-hidden>=</b>
      <Grid data={prod} label="The votes" px={px} onPx={setHover} />
    </div>
    <p className="ns-px num">Marked pixel: {fmt(input[px])} × {fmt(w[px])} = <span className={prod[px] < 0 ? 'neg' : 'pos'}>{fmt(prod[px])}</span></p>
    <div className="ns-sum">
      <dl>
        <div><dt>Votes for</dt><dd><i style={{ transform: `scaleX(${plus / m})`, background: 'var(--blue)' }} /></dd><dd className="num">{fmt(plus)}</dd></div>
        <div><dt>Votes against</dt><dd><i style={{ transform: `scaleX(${minus / m})`, background: 'var(--orange)' }} /></dd><dd className="num">{fmt(minus)}</dd></div>
      </dl>
      <p className="num">{fmt(plus)} − {fmt(minus)} {B[j] < 0 ? '−' : '+'} {fmt(Math.abs(B[j]))} <span>fixed bias</span> = {fmt(z)}</p>
      <p><strong className="num">{fmt(out)}</strong>{z > 0 ? 'is what this circle passes on.' : 'is what it passes on. Totals below zero are cut off, so this circle stays quiet.'}</p>
    </div>
    <div className="ns-pick"><p id="ns-l">Choose another circle. Each picture shows the pattern it looks for.</p>
      <div role="group" aria-labelledby="ns-l">{Array.from(h1, (v, i) => <button key={i} type="button" aria-pressed={i === j} aria-label={`Circle ${i + 1}, output ${fmt(v)}`} onClick={() => setPick(i)}><Mini j={i} /></button>)}</div></div>
  </div>
}
