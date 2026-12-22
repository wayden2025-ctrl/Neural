import { useEffect, useRef, useState } from 'react'
import { normaliseDigit } from '../engine/digits'
import { C } from '../ui/draw'

const N = 112
/** Freehand pad. Reports a normalised 28x28 image after every stroke segment. */
export function DrawPad({ onDigit, shown, size = 200 }: { onDigit: (d: Float32Array) => void; shown: Float32Array; size?: number }) {
  const cv = useRef<HTMLCanvasElement>(null), last = useRef<[number, number] | null>(null), own = useRef(false), [inked, setInked] = useState(false)
  const g = () => cv.current!.getContext('2d', { willReadFrequently: true })!
  useEffect(() => { // show samples and uploads on the pad too
    if (own.current) { own.current = false; return }
    const c = g(), im = c.createImageData(28, 28); shown.forEach((v, i) => im.data.set([23, 25, 29, v * 255], i * 4))
    const t = document.createElement('canvas'); t.width = t.height = 28; t.getContext('2d')!.putImageData(im, 0, 0)
    c.clearRect(0, 0, N, N); c.imageSmoothingEnabled = true; c.drawImage(t, 0, 0, N, N); setInked(false)
  }, [shown])
  const pt = (e: React.PointerEvent): [number, number] => { const r = cv.current!.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * N, ((e.clientY - r.top) / r.height) * N] }
  const read = () => { const d = g().getImageData(0, 0, N, N).data, a = new Float32Array(N * N); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] / 255; own.current = true; onDigit(normaliseDigit(a, N, N)) }
  const line = (a: [number, number], b: [number, number]) => { const c = g(); c.strokeStyle = C.text; c.lineWidth = 10; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(...a); c.lineTo(b[0] + 0.01, b[1]); c.stroke() }
  return <canvas ref={cv} width={N} height={N} style={{ width: size, height: size, maxWidth: '100%', border: `1px solid ${C.line2}`, borderRadius: 6, background: '#fff', touchAction: 'none', cursor: 'crosshair' }} role="img" aria-label="Drawing pad. Draw a digit with a mouse, pen or finger. Keyboard users can choose a sample digit instead."
    onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); if (!inked) { g().clearRect(0, 0, N, N); setInked(true) } last.current = pt(e); line(last.current, last.current); read() }}
    onPointerMove={(e) => { if (!last.current) return; const p = pt(e); line(last.current, p); last.current = p; read() }} onPointerUp={() => { last.current = null }} onPointerCancel={() => { last.current = null }} />
}
