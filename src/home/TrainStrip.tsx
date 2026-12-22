import { useEffect, useMemo, useRef, useState } from 'react'
import { accuracy, createNet, dataset, meanLoss, predict, trainEpoch, type Net } from '../engine/mlp'
import { C, paint, setup, signedRgb } from '../ui/draw'
import { fmt, Icon } from '../ui/controls'
import { useReduced, useSize, useTicker } from '../ui/hooks'

const N = 200, DATA = dataset('moons', 0.12, 200)
/** A 2-6-1 network trained in the browser. Every pass is kept, so training can be dragged both ways. */
export default function TrainStrip() {
  const [box, { w }] = useSize<HTMLDivElement>(), cv = useRef<HTMLCanvasElement>(null), [nets, setNets] = useState<Net[]>([]), [e, setE] = useState(0), [play, setPlay] = useState(false), reduced = useReduced()
  useEffect(() => { // train in short slices so the page stays responsive
    let t = 0; const out = [createNet([2, 6, 1], 'tanh', 4)]
    const go = () => { for (let k = 0; k < 20 && out.length <= N; k++) out.push(trainEpoch(out.at(-1)!, DATA, 0.1, 10, 0, out.length - 1)); if (out.length <= N) t = window.setTimeout(go, 0); else { setNets(out); if (reduced) setE(N) } }
    const io = new IntersectionObserver(([x]) => { if (x.isIntersecting) { io.disconnect(); go() } }, { rootMargin: '600px' })
    io.observe(box.current!); return () => { io.disconnect(); clearTimeout(t) }
  }, [box, reduced])
  // Runs once by itself when it comes into view. Any press or drag takes over.
  const ran = useRef(false)
  useEffect(() => { if (!nets.length || reduced) return; const o = new IntersectionObserver(([x]) => { if (x.isIntersecting) { o.disconnect(); if (!ran.current) setPlay(true); ran.current = true } }, { threshold: 0.7 }); o.observe(box.current!); return () => o.disconnect() }, [nets, box, reduced])
  const stats = useMemo(() => nets.map((n) => ({ loss: meanLoss(n, DATA), acc: accuracy(n, DATA) })), [nets]), ready = nets.length > 0
  const h = w < 700 ? 320 : Math.min(520, Math.round(w * 0.34)), at = Math.min(e, nets.length - 1)
  useTicker(() => setE((v) => { if (v >= N) { setPlay(false); return N } return v + 1 }), play, 50, box)
  useEffect(() => {
    if (!w || !ready) return
    const g = setup(cv.current!, w, h), n = nets[at], sx = Math.min(w / 2.7, h * 0.95), sy = h / 2.35, k = 120, r = Math.round((k * h) / w), off = document.createElement('canvas')
    paint(off, k, r, (i) => signedRgb((predict(n, [(((i % k) + 0.5) / k * w - w / 2) / sx, (h / 2 - ((Math.floor(i / k) + 0.5) / r) * h) / sy]) * 2 - 1) * 0.62))
    g.imageSmoothingQuality = 'high'; g.drawImage(off, 0, 0, w, h)
    for (const s of DATA) { const wrong = predict(n, s.x) > 0.5 !== s.y > 0.5; g.fillStyle = s.y ? C.blue : C.orange; g.strokeStyle = wrong ? C.text : '#fff'; g.lineWidth = wrong ? 2 : 1.3; g.beginPath(); g.arc(w / 2 + s.x[0] * sx, h / 2 - s.x[1] * sy, w < 700 ? 3.6 : 5, 0, 7); g.fill(); g.stroke() }
  }, [nets, at, w, h, ready])
  const top = ready ? Math.max(...stats.map((s) => s.loss)) : 1, X = (i: number) => (i / N) * 100, Y = (v: number) => 94 - (v / top) * 86
  const path = useMemo(() => stats.map((s, i) => `${i ? 'L' : 'M'}${X(i).toFixed(2)} ${Y(s.loss).toFixed(2)}`).join(''), [stats, top])
  const wrong = ready ? DATA.length - Math.round(stats[at].acc * DATA.length) : 0
  const toggle = () => { ran.current = true; if (reduced) { setE(e >= N ? 0 : N); return } if (e >= N) setE(0); setPlay(!play) }
  return <div className="ts">
    <div ref={box}><canvas ref={cv} style={{ height: h }} role="img" aria-label={`Two groups of points and the boundary between them after ${at} training passes. ${wrong} of ${DATA.length} are on the wrong side.`} /></div>
    <div className="wrap ts-c">
      <button type="button" className="btn primary lg" onClick={toggle} disabled={!ready}><Icon name={play ? 'pause' : e >= N ? 'reset' : 'play'} />{play ? 'Pause' : e >= N ? 'Start again' : 'Train it'}</button>
      <div className="ts-track">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden><path d={path} />{ready && <line x1={X(at)} x2={X(at)} y1={Y(stats[at].loss)} y2="100" />}</svg>
        {ready && <i style={{ left: `calc(8px + (100% - 16px) * ${at / N})`, top: `${Y(stats[at].loss) * 0.72}px` }} />}
        <input type="range" min={0} max={N} value={e} disabled={!ready} aria-label="Training passes" aria-valuetext={`${e} passes, ${wrong} wrong`} style={{ '--p': `${X(e)}%` } as React.CSSProperties} onChange={(v) => { ran.current = true; setPlay(false); setE(+v.target.value) }} />
      </div>
      <dl className="ts-n"><div><dt>{at === 1 ? 'pass over the data' : 'passes over the data'}</dt><dd className="num">{Math.max(0, at)}</dd></div><div><dt>loss</dt><dd className="num">{ready ? fmt(stats[at].loss) : '0.00'}</dd></div><div><dt>points wrong</dt><dd className="num">{wrong}</dd></div></dl>
    </div>
  </div>
}
