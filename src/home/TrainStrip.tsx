import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { accuracy, createNet, dataset, meanLoss, trainEpoch, type Net } from '../engine/mlp'
import { fmt, Icon } from '../ui/controls'
import { useReduced, useTicker, webgl } from '../ui/hooks'

const TrainScene = lazy(() => import('./TrainScene'))
const N = 200, DATA = dataset('moons', 0.12, 200)
/** A 2-6-1 network trained in the browser. Every pass is kept, so training can be dragged both ways. */
export default function TrainStrip() {
  const box = useRef<HTMLDivElement>(null), [nets, setNets] = useState<Net[]>([]), [e, setE] = useState(0), [play, setPlay] = useState(false), reduced = useReduced()
  useEffect(() => { // train in short slices so the page stays responsive
    let t = 0; const out = [createNet([2, 6, 1], 'tanh', 4)]
    const go = () => { for (let k = 0; k < 20 && out.length <= N; k++) out.push(trainEpoch(out.at(-1)!, DATA, 0.1, 10, 0, out.length - 1)); if (out.length <= N) t = window.setTimeout(go, 0); else { setNets(out); if (reduced) setE(N) } }
    const io = new IntersectionObserver(([x]) => { if (x.isIntersecting) { io.disconnect(); go() } }, { rootMargin: '600px' })
    io.observe(box.current!); return () => { io.disconnect(); clearTimeout(t) }
  }, [box, reduced])
  // Runs once by itself when it comes into view. Any press or drag takes over.
  const ran = useRef(false)
  useEffect(() => { if (!nets.length || reduced) return; const o = new IntersectionObserver(([x]) => { if (x.isIntersecting) { o.disconnect(); if (!ran.current) setPlay(true); ran.current = true } }, { threshold: 0.45 }); o.observe(box.current!); return () => o.disconnect() }, [nets, box, reduced])
  const stats = useMemo(() => nets.map((n) => ({ loss: meanLoss(n, DATA), acc: accuracy(n, DATA) })), [nets]), ready = nets.length > 0
  const at = Math.max(0, Math.min(e, nets.length - 1))
  useTicker(() => setE((v) => { if (v >= N) { setPlay(false); return N } return v + 1 }), play, 50, box)
  const top = ready ? Math.max(...stats.map((s) => s.loss)) : 1, X = (i: number) => (i / N) * 100, Y = (v: number) => 94 - (v / top) * 86
  const path = useMemo(() => stats.map((s, i) => `${i ? 'L' : 'M'}${X(i).toFixed(2)} ${Y(s.loss).toFixed(2)}`).join(''), [stats, top])
  const wrong = ready ? DATA.length - Math.round(stats[at].acc * DATA.length) : 0
  const toggle = () => { ran.current = true; if (reduced) { setE(e >= N ? 0 : N); return } if (e >= N) setE(0); setPlay(!play) }
  const stage = !ready || at < 4 ? 0 : wrong > DATA.length * 0.05 ? 1 : 2
  const SAY = [['It knows nothing yet', 'Its numbers are random. White rings mark its mistakes.'], ['It is learning', 'Each round makes it a little less wrong. Watch the rings go.'], ['It has found the shape', 'Blue stands high. Orange stands low. Nobody drew that curve.']]
  return <div className="ts wrap" ref={box}>
    <div className="ts3">
      <div className="ts-view" role="img" aria-label={`A surface that bends to separate blue points from orange points, after ${at} training passes. ${wrong} of ${DATA.length} are still wrong.`}>{ready && (webgl ? <Suspense fallback={null}><TrainScene net={nets[at]} data={DATA} /></Suspense> : <p>The 3D view needs WebGL. The numbers beside it still update.</p>)}</div>
      <div className="ts-side">
        <div aria-live="polite" className="ts-say"><h3>{SAY[stage][0]}</h3><p>{SAY[stage][1]}</p></div>
        <ul className="ts-key"><li><i style={{ background: '#39A8FF' }} />blue group</li><li><i style={{ background: '#FF8A3D' }} />orange group</li><li><i style={{ background: '#FFE27A' }} />cannot decide</li></ul>
        <dl className="ts-n"><div><dt>{at === 1 ? 'practice round' : 'practice rounds'}</dt><dd className="num">{at}</dd></div><div><dt>balls wrong</dt><dd className="num">{wrong}</dd></div><div><dt>loss (how wrong)</dt><dd className="num">{ready ? fmt(stats[at].loss) : '0.00'}</dd></div></dl>
      </div>
    </div>
    <div className="ts-c">
      <button type="button" className="btn primary lg" onClick={toggle} disabled={!ready}><Icon name={play ? 'pause' : e >= N ? 'reset' : 'play'} />{play ? 'Pause' : e >= N ? 'Start again' : 'Train it'}</button>
      <div className="ts-track">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden><path d={path} />{ready && <line x1={X(at)} x2={X(at)} y1={Y(stats[at].loss)} y2="100" />}</svg>
        {ready && <i style={{ left: `calc(8px + (100% - 16px) * ${at / N})`, top: `${Y(stats[at].loss) * 0.72}px` }} />}
        <input type="range" min={0} max={N} value={e} disabled={!ready} aria-label="Training passes" aria-valuetext={`${e} passes, ${wrong} wrong`} style={{ '--p': `${X(e)}%` } as React.CSSProperties} onChange={(v) => { ran.current = true; setPlay(false); setE(+v.target.value) }} />
      </div>
    </div>
  </div>
}
