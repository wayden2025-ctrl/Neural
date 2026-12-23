import { useEffect, useMemo, useRef, useState } from 'react'
import { digitMlp } from '../engine/models'
import { useDigits, type Digits } from './useDigits'
import { C, setup, signed } from './draw'
import { Icon } from './controls'
import { useReduced, useSize } from './hooks'

/** Flat version of the opening, for browsers without WebGL. Lines are weight times activation, so what you see is the calculation itself. */
export default function HeroNet({ onInput }: { onInput?: (v: Float32Array) => void }) {
  const [box, { w }] = useSize<HTMLDivElement>(), cv = useRef<HTMLCanvasElement>(null), reduced = useReduced(), drawing = useRef(false), [seen, setSeen] = useState(true)
  const d = useDigits(onInput, seen), { tr, empty, ans, own, t0 } = d
  const tall = w > 0 && w < 700, [room] = useState(() => innerHeight - 400), h = tall ? 600 : Math.max(380, Math.min(540, w * 0.42, room))
  // Digits stop changing once the network is off screen, so the section below keeps one example.
  useEffect(() => { const o = new IntersectionObserver(([e]) => setSeen(e.intersectionRatio > 0.4), { threshold: [0, 0.4, 1] }); o.observe(box.current!); return () => o.disconnect() }, [box])

  const geo = useMemo(() => {
    const cell = tall ? Math.min(15, (w - 40) / 14) : Math.min(32, (h - 36) / 14), side = cell * 14
    const gx = tall ? (w - side) / 2 : 0, gy = tall ? 24 : (h - side) / 2
    const cross = tall ? w - 36 : h - 56, start = tall ? gy + side : gx + side, end = tall ? h - 78 : w - Math.max(150, w * 0.14)
    const at = (l: 1 | 2 | 3, i: number): [number, number] => { const n = l === 3 ? 10 : 16, u = start + (end - start) * [0, 0.42, 0.74, 1][l], v = (tall ? w : h) / 2 + ((i - (n - 1) / 2) / (n - 1)) * cross * (l === 3 ? 0.94 : 1); return tall ? [v, u] : [u, v] }
    return { cell, side, gx, gy, at, pix: (i: number): [number, number] => [gx + ((i % 14) + 0.5) * cell, gy + (Math.floor(i / 14) + 0.5) * cell] }
  }, [w, h, tall])

  useEffect(() => {
    if (!w) return
    const g = setup(cv.current!, w, h), W1 = digitMlp.t['l1.weight'].data, W2 = digitMlp.t['l2.weight'].data, W3 = digitMlp.t['l3.weight'].data
    type E = { a: [number, number]; b: [number, number]; c: number; s: number }
    const mk = (W: Float32Array, x: Float32Array, n: number, A: (i: number) => [number, number], B: (j: number) => [number, number], top: number): E[] => {
      const m = x.length, all: E[] = []
      for (let j = 0; j < n; j++) { const r: E[] = []; for (let i = 0; i < m; i++) { const c = W[j * m + i] * x[i]; if (c) r.push({ a: A(i), b: B(j), c, s: 0 }) } r.sort((p, q) => Math.abs(q.c) - Math.abs(p.c)); all.push(...r.slice(0, top)) }
      const M = Math.max(1e-6, ...all.map((e) => Math.abs(e.c))); all.forEach((e) => { e.s = Math.abs(e.c) / M }); return all.sort((p, q) => p.s - q.s)
    }
    const sets = [mk(W1, tr.input, 16, geo.pix, (j) => geo.at(1, j), 9), mk(W2, tr.h1, 16, (i) => geo.at(1, i), (j) => geo.at(2, j), 16), mk(W3, tr.h2, 10, (i) => geo.at(2, i), (j) => geo.at(3, j), 16)]
    const mx = [tr.h1, tr.h2].map((a) => Math.max(1e-6, ...a)), still = reduced || own.current, ease = (t: number) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c) }
    let raf = 0
    const frame = (now: number) => {
      const t = still ? 9 : (now - t0.current) / 1000
      g.clearRect(0, 0, w, h)
      // pixels
      const pi = ease(t / 0.5)
      for (let i = 0; i < 196; i++) { const [x, y] = geo.pix(i), v = tr.input[i] * pi; g.fillStyle = '#E4E7EC'; g.beginPath(); g.arc(x, y, geo.cell * 0.1, 0, 7); g.fill(); if (v > 0.02) { g.fillStyle = C.text; g.globalAlpha = 0.2 + 0.8 * v; g.beginPath(); g.arc(x, y, geo.cell * (0.12 + 0.32 * Math.sqrt(v)), 0, 7); g.fill(); g.globalAlpha = 1 } }
      // connections grow in the direction of the computation
      sets.forEach((s, l) => {
        const p = ease((t - 0.35 - l * 0.6) / 0.85)
        if (!p) return
        for (const e of s) {
          const [x1, y1] = e.a, [x2, y2] = e.b, m = (a: number, b: number) => (a + b) / 2, c1: [number, number] = tall ? [x1, m(y1, y2)] : [m(x1, x2), y1], c2: [number, number] = tall ? [x2, m(y1, y2)] : [m(x1, x2), y2]
          g.strokeStyle = e.c >= 0 ? C.blue : C.orange; g.globalAlpha = 0.05 + 0.6 * e.s; g.lineWidth = 0.6 + 2 * e.s
          // de Casteljau split: draw only the first p of the curve
          const L = (a: [number, number], b: [number, number]): [number, number] => [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p], q0 = L(e.a, c1), q1 = L(c1, c2), q2 = L(c2, e.b), r0 = L(q0, q1), r1 = L(q1, q2), end = L(r0, r1)
          g.beginPath(); g.moveTo(x1, y1); g.bezierCurveTo(...q0, ...r0, ...end); g.stroke()
        }
        g.globalAlpha = 1
      })
      // neurons
      const R = tall ? 7 : Math.min(11, h / 46)
      ;[tr.h1, tr.h2].forEach((a, l) => { const p = ease((t - 1.05 - l * 0.6) / 0.35); a.forEach((v, i) => { const [x, y] = geo.at((l + 1) as 1 | 2, i); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.fillStyle = signed((v / mx[l]) * p); g.fill(); g.strokeStyle = v * p > 0 ? C.blue : C.line2; g.lineWidth = 1.2; g.stroke() }) })
      const p = ease((t - 2.25) / 0.5), P = Math.max(...tr.probs)
      tr.probs.forEach((v, i) => {
        const [x, y] = geo.at(3, i), on = !empty && v === P && p > 0.4, L = tall ? 40 : Math.min(110, w * 0.09)
        g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, R + 2, 0, 7); g.fill(); g.strokeStyle = on ? C.accent : C.line2; g.lineWidth = on ? 2 : 1.2; g.fillStyle = on ? C.accent : '#fff'; g.fill(); g.stroke()
        g.font = `${on ? 600 : 400} ${tall ? 14 : 16}px "Onest Variable", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = on ? '#4F47C4' : '#626873'
        const b = empty ? 0 : v * p * L
        if (tall) { g.fillText(String(i), x, y + 22); g.fillStyle = on ? C.accent : C.line2; g.fillRect(x - 5, y + 34, 10, Math.max(1, b)) } else { g.fillText(String(i), x + R + 17, y + 1); g.fillStyle = on ? C.accent : C.line2; g.fillRect(x + R + 32, y - 3.5, Math.max(1, b), 7) }
      })
      if (t < 3) raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [tr, geo, w, h, tall, reduced, empty])

  const draw = (e: React.PointerEvent, fresh: boolean) => { const r = cv.current!.getBoundingClientRect(); d.ink((e.clientX - r.left - geo.gx) / geo.cell, (e.clientY - r.top - geo.gy) / geo.cell, fresh) }
  const inside = (e: React.PointerEvent) => { const r = cv.current!.getBoundingClientRect(), x = e.clientX - r.left - geo.gx, y = e.clientY - r.top - geo.gy; return x >= -4 && y >= -4 && x <= geo.side + 4 && y <= geo.side + 4 }
  useEffect(() => { // let a finger draw on the grid without scrolling, while the rest of the canvas still scrolls
    const c = cv.current!, f = (e: TouchEvent) => { if (drawing.current) e.preventDefault() }
    c.addEventListener('touchmove', f, { passive: false }); return () => c.removeEventListener('touchmove', f)
  }, [])
  return (
    <div>
      <div ref={box}><canvas ref={cv} style={{ height: h || 480 }} role="img" aria-label={empty ? 'Empty drawing grid connected to a neural network' : `A trained neural network reading a handwritten digit. Its answer is ${ans}.`}
        onPointerDown={(e) => { if (inside(e)) { drawing.current = true; e.currentTarget.setPointerCapture(e.pointerId); draw(e, true) } }}
        onPointerMove={(e) => { if (drawing.current) draw(e, false); else e.currentTarget.style.cursor = inside(e) ? 'crosshair' : 'default' }} onPointerUp={() => { if (drawing.current) d.lift(); drawing.current = false }} onPointerCancel={() => { drawing.current = false }} /></div>
      <HeroCaption d={d} />
    </div>
  )
}
export function HeroCaption({ d, plain, quiet }: { d: Digits; /** No play button, for a digit that stays put. */ plain?: boolean; /** The answer has not been reached yet. */ quiet?: boolean }) {
  return <div className="hero-cap">
    <p>{d.empty || quiet ? <b>{d.empty ? 'Draw a digit on the grid.' : 'Try it: draw your own digit on the squares.'}</b> : <><b>It reads this as {d.ans}, <span className="num">{d.sure}%</span> sure.</b> Draw your own on the grid.</>}</p>
    <div className="row"><button className="btn" onClick={d.clear}>Clear</button><button className="btn" onClick={d.step}>Next digit</button>{!plain && <button className="btn icon" aria-label={d.auto ? 'Pause animation' : 'Play animation'} onClick={d.toggle}><Icon name={d.auto ? 'pause' : 'play'} /></button>}</div>
  </div>
}
