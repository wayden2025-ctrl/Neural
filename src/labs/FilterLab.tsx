import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { filter3, KERNELS } from '../engine/digits'
import { Select, Toggle, fmt } from '../ui/controls'
import { fileToGray, toGray } from '../ui/image'
import { webgl } from '../ui/hooks'
import { C, css, inkRgb, paint, signedRgb } from '../ui/draw'

const Relief3D = lazy(() => import('../three/Relief3D'))
interface Img { data: Float32Array; w: number; h: number }
export function sampleScene(): Img {
  const w = 220, h = 165, cv = document.createElement('canvas'); cv.width = w; cv.height = h
  const g = cv.getContext('2d', { willReadFrequently: true })!, sky = g.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, '#9db4cf'); sky.addColorStop(1, '#eef2f6'); g.fillStyle = sky; g.fillRect(0, 0, w, h)
  g.fillStyle = '#fff'; g.beginPath(); g.arc(174, 36, 16, 0, 7); g.fill()
  g.fillStyle = '#8b97a8'; g.beginPath(); g.moveTo(0, 118); g.lineTo(52, 60); g.lineTo(98, 112); g.lineTo(140, 74); g.lineTo(220, 124); g.lineTo(220, 165); g.lineTo(0, 165); g.fill()
  g.fillStyle = '#4c5b52'; g.fillRect(0, 122, w, 43)
  g.fillStyle = '#e8e2d6'; g.fillRect(74, 84, 66, 52); g.fillStyle = '#5b4a45'; g.beginPath(); g.moveTo(66, 86); g.lineTo(107, 54); g.lineTo(148, 86); g.fill()
  g.fillStyle = '#39404c'; g.fillRect(100, 106, 14, 30); g.fillRect(82, 96, 12, 12); g.fillRect(121, 96, 12, 12); g.strokeStyle = '#e8e2d6'; g.lineWidth = 1.4; for (const x of [88, 127]) { g.beginPath(); g.moveTo(x, 96); g.lineTo(x, 108); g.moveTo(x - 6, 102); g.lineTo(x + 6, 102); g.stroke() }
  g.fillStyle = '#2f3b34'; for (const [x, r] of [[28, 17], [184, 20]]) { g.fillRect(x - 2, 112, 5, 30); g.beginPath(); g.arc(x, 104, r, 0, 7); g.fill() }
  return { data: toGray(g.getImageData(0, 0, w, h).data), w, h }
}
export default function FilterLab() {
  const [img, setImg] = useState<Img>(sampleScene), [kid, setKid] = useState('vertical'), [k, setK] = useState(KERNELS[1].k), [relu, setRelu] = useState(false), [at, setAt] = useState<[number, number]>([74, 100]), [err, setErr] = useState('')
  const a = useRef<HTMLCanvasElement>(null), b = useRef<HTMLCanvasElement>(null), file = useRef<HTMLInputElement>(null)
  const out = useMemo(() => filter3(img.data, img.w, img.h, k), [img, k]), signedOut = k.reduce((s, v) => s + v, 0) < 0.5, relief = useMemo(() => (relu ? out.map((v) => Math.max(0, v)) : out), [out, relu])
  useEffect(() => paint(a.current!, img.w, img.h, (i) => { const v = Math.round(img.data[i] * 255); return [v, v, v] }), [img])
  useEffect(() => paint(b.current!, img.w, img.h, (i) => { const v = relu ? Math.max(0, out[i]) : out[i]; if (signedOut) return signedRgb(v * 1.1); const c = Math.max(0, Math.min(255, Math.round(v * 255))); return [c, c, c] }), [out, relu, img, signedOut])
  const [x, y] = [Math.min(img.w - 2, Math.max(1, at[0])), Math.min(img.h - 2, Math.max(1, at[1]))]
  const patch = Array.from({ length: 9 }, (_, i) => img.data[(y + Math.floor(i / 3) - 1) * img.w + x + (i % 3) - 1]), sum = patch.reduce((s, v, i) => s + v * k[i], 0)
  const move = (e: React.PointerEvent<HTMLDivElement>) => { const r = e.currentTarget.getBoundingClientRect(); setAt([Math.floor(((e.clientX - r.left) / r.width) * img.w), Math.floor(((e.clientY - r.top) / r.height) * img.h)]) }
  const load = (f?: File) => { if (f) fileToGray(f, 260).then((r) => { setImg(r); setErr(''); setAt([r.w >> 1, r.h >> 1]) }, (e) => setErr(e.message)) }
  const pic = (ref: typeof a, label: string) => <div style={{ position: 'relative', aspectRatio: `${img.w}/${img.h}`, maxHeight: 420, cursor: 'crosshair', overflow: 'hidden', borderRadius: 4, border: `1px solid ${C.line}` }} onPointerMove={move} onPointerDown={move}>
    <canvas ref={ref} style={{ width: '100%', height: '100%' }} role="img" aria-label={label} />
    <svg viewBox={`0 0 ${img.w} ${img.h}`} style={{ position: 'absolute', inset: 0 }} preserveAspectRatio="none"><rect x={x - 1} y={y - 1} width="3" height="3" fill="none" stroke={C.accent} strokeWidth="1" /><circle cx={x + 0.5} cy={y + 0.5} r="7" fill="none" stroke="#fff" strokeWidth="2.6" /><circle cx={x + 0.5} cy={y + 0.5} r="7" fill="none" stroke={C.accent} strokeWidth="1.2" /></svg></div>
  const grid = (v: number[], cols: (i: number) => string, dark: (i: number) => boolean, d = 2) => <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, clamp(36px, 9.6vw, 46px))', gap: 2 }}>{v.map((n, i) => <span key={i} className="num" style={{ height: 38, display: 'grid', placeItems: 'center', fontSize: 13, background: cols(i), color: dark(i) ? '#fff' : C.text, border: `1px solid ${C.line}` }}>{fmt(n, d)}</span>)}</div>
  return (
    <div className="lab">
      <div className="lab-stage" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); load(e.dataTransfer.files[0]) }}>
        <div className="cols"><div><div className="pane-title">Input image</div>{pic(a, 'Input image in grayscale')}</div><div><div className="pane-title">Filter response</div>{pic(b, 'Image after the filter')}</div></div>
        {webgl && <div><div className="pane-title">The response as a landscape</div><Suspense fallback={<div className="scene" style={{ height: 400 }} />}><Relief3D data={relief} w={img.w} h={img.h} signed={signedOut} /></Suspense></div>}
        <div><div className="pane-title">The arithmetic under the marker, pixel ({x}, {y})</div>
          <div className="row" style={{ gap: 14 }}>{grid(patch, (i) => css(inkRgb(1 - patch[i])), (i) => patch[i] < 0.55)}<span>&times;</span>{grid(k, (i) => css(signedRgb(k[i] / 5)), () => false, k.some((v) => v % 1) ? 2 : 0)}<span>=</span><b className="num" style={{ fontSize: 20 }}>{fmt(sum, 3)}</b></div>
          <p className="small" style={{ marginTop: 10 }}>Multiply matching cells, add all nine products, and write the total at the marker. Repeat for every pixel.</p></div>
      </div>
      <div className="lab-side"><div className="stack two">
        <div className="field"><input ref={file} type="file" accept="image/*" className="sr" aria-label="Upload an image" tabIndex={-1} onChange={(e) => { load(e.target.files?.[0]); e.target.value = '' }} /><div className="row"><button className="btn" onClick={() => file.current!.click()}>Upload an image</button><button className="btn" onClick={() => { setImg(sampleScene()); setErr('') }}>Sample</button></div><p className="small">Processed on your device. Nothing is sent anywhere.</p>{err && <p className="err" role="alert">{err}</p>}</div>
        <Select label="Filter" value={kid} options={[...KERNELS.map((q) => ({ value: q.id, label: q.name })), ...(kid === 'custom' ? [{ value: 'custom', label: 'Your own' }] : [])]} onChange={(v) => { const q = KERNELS.find((q) => q.id === v); if (q) { setKid(v); setK(q.k) } }} />
        <p className="small">{KERNELS.find((q) => q.id === kid)?.note ?? 'Your own filter. Weights that add up to zero ignore flat regions.'}</p>
        <div className="field"><span className="field-label">Filter weights</span><div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>{k.map((v, i) => <input key={i} type="number" step="0.5" className="text-in num" style={{ padding: '6px 4px', textAlign: 'center' }} aria-label={`Row ${Math.floor(i / 3) + 1}, column ${(i % 3) + 1}`} value={+v.toFixed(3)} onChange={(e) => { setKid('custom'); setK(k.map((q, j) => (j === i ? +e.target.value || 0 : q))) }} />)}</div></div>
        <Toggle label="Apply ReLU" value={relu} onChange={setRelu} />
        {signedOut && <div className="legend"><span><i style={{ background: C.blue }} />Positive</span><span><i style={{ background: C.orange }} />Negative</span></div>}
      </div></div>
    </div>
  )
}
