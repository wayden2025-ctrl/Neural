import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { digitCnn, SAMPLES } from '../engine/models'
import { normaliseDigit } from '../engine/digits'
import { fileToGray, inkFromPhoto } from '../ui/image'
import { Bars, Select } from '../ui/controls'
import { C, paint, seqRgb, signedRgb } from '../ui/draw'
import { DrawPad } from './DrawPad'
const Cnn3D = lazy(() => import('../three/Cnn3D'))
export interface MapSel { stage: number; map: number }
const NOTE: Record<string, string> = {
  input: 'The image as 28 by 28 numbers between 0 and 1.', c1: 'Eight learned 5 by 5 filters slide over the image. Each map shows where its own pattern appears.', p1: 'Each 2 by 2 block keeps only its largest value. Half the resolution, same patterns.',
  c2: 'Sixteen filters read all eight pooled maps at once, combining strokes into corners and loops.', p2: 'The last maps: 16 grids of 4 by 4, or 256 numbers. One final weighted sum turns them into ten scores.',
}
export default function CnnLab() {
  const [img, setImg] = useState(SAMPLES[3][0]), [k, setK] = useState(0), [sel, setSel] = useState<MapSel>({ stage: 1, map: 0 }), [err, setErr] = useState(''), file = useRef<HTMLInputElement>(null)
  const tr = useMemo(() => digitCnn.run(img), [img]), S = tr.stages[sel.stage], m = S.maps[sel.map], max = Math.max(1e-6, ...m), empty = !img.some((v) => v > 0), best = tr.probs.indexOf(Math.max(...tr.probs))
  const load = (f?: File) => { if (f) fileToGray(f, 160).then((r) => { setImg(normaliseDigit(inkFromPhoto(r.data, r.w, r.h), r.w, r.h)); setErr('') }, (e) => setErr(e.message)) }
  return (
    <div className="lab">
      <div className="lab-stage flush">
        <Suspense fallback={<div className="scene" />}><Cnn3D tr={tr} sel={sel} onSel={setSel} /></Suspense>
        <div className="cols" style={{ padding: 20, borderTop: `1px solid ${C.line}` }}>
          <div><div className="pane-title">{S.name}{S.maps.length > 1 && `, map ${sel.map + 1} of ${S.maps.length}`}</div><div className="row" style={{ alignItems: 'start', gap: 16, flexWrap: 'nowrap' }}><MapView data={m} size={S.size} max={max} />{(S.id === 'c1' || S.id === 'c2') && <Kernel stage={S.id} map={sel.map} />}</div><p className="small" style={{ marginTop: 10 }}>{NOTE[S.id]}</p></div>
          <div><div className="pane-title">{empty ? 'Draw a digit to begin' : `The network reads this as ${best}`}</div><Bars items={tr.probs.map((p, i) => ({ label: String(i), value: empty ? 0 : p }))} /></div>
        </div>
      </div>
      <div className="lab-side"><div className="stack two">
        <div><div className="pane-title">Draw a digit</div><DrawPad onDigit={setImg} shown={img} /></div>
        <div className="field"><span className="field-label">Or use one the network never trained on</span><div className="chips">{SAMPLES.map((s, d) => <button key={d} className="chip num" aria-label={`Sample digit ${d}`} onClick={() => { const n = (k + 1) % s.length; setK(n); setImg(s[n]); setErr('') }}>{d}</button>)}</div></div>
        <div className="row"><button className="btn" onClick={() => setImg(new Float32Array(784))}>Clear</button><button className="btn" onClick={() => file.current!.click()}>Upload a photo</button><input ref={file} type="file" accept="image/*" className="sr" aria-label="Upload a photo of a digit" tabIndex={-1} onChange={(e) => { load(e.target.files?.[0]); e.target.value = '' }} /></div>
        {err && <p className="err" role="alert">{err}</p>}
        <Select label="Inspect stage" value={String(sel.stage)} options={tr.stages.map((s, i) => ({ value: String(i), label: `${s.name} (${s.maps.length} \u00d7 ${s.size} \u00d7 ${s.size})` }))} onChange={(v) => setSel({ stage: +v, map: 0 })} />
        <p className="small">{digitCnn.file.params.toLocaleString('en-US')} parameters, {(digitCnn.file.testAccuracy * 100).toFixed(1)}% correct on 1,000 held-out MNIST digits. It only knows the digits 0 to 9, so a photo of anything else still gets forced into one of ten answers.</p>
      </div></div>
    </div>
  )
}
export function MapView({ data, size, max, px = 150 }: { data: ArrayLike<number>; size: number; max: number; px?: number }) {
  const cv = useRef<HTMLCanvasElement>(null)
  useEffect(() => paint(cv.current!, size, size, (i) => seqRgb(data[i] / max)), [data, size, max])
  return <canvas ref={cv} style={{ width: px, height: px, imageRendering: 'pixelated', border: `1px solid ${C.line2}`, flex: 'none' }} role="img" aria-label="Selected activation map" />
}
function Kernel({ stage, map }: { stage: string; map: number }) {
  const W = digitCnn.t[`${stage}.weight`], [, inp, k] = W.shape, cv = useRef<HTMLCanvasElement>(null)
  useEffect(() => { const b = map * inp * k * k, v = W.data.slice(b, b + inp * k * k), m = v.reduce((a, c) => Math.max(a, Math.abs(c)), 0), cols = inp > 1 ? 4 : 1, rows = inp / cols, w = cols * (k + 1) - 1
    paint(cv.current!, w, rows * (k + 1) - 1, (i) => { const x = i % w, y = Math.floor(i / w), cx = x % (k + 1), cy = y % (k + 1); return cx === k || cy === k ? [255, 255, 255] : signedRgb(v[(Math.floor(y / (k + 1)) * cols + Math.floor(x / (k + 1))) * k * k + cy * k + cx] / m) }) }, [W, inp, k, map])
  return <div><canvas ref={cv} style={{ width: inp > 1 ? 138 : 74, imageRendering: 'pixelated' }} role="img" aria-label="Learned filter weights" /><p className="small" style={{ marginTop: 6 }}>Learned filter{inp > 1 && 's, one per input map'}</p></div>
}
