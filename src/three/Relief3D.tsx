import { useMemo } from 'react'
import { Blocks } from './Blocks'
import { Scene } from './Scene'
const WIDE = 10
/** A filter's output as a relief: the stronger the response, the taller the block. */
export default function Relief3D({ data, w, h, signed }: { data: Float32Array; w: number; h: number; signed: boolean }) {
  const m = Math.min(150, w), n = Math.max(1, Math.round((m * h) / w)), c = WIDE / Math.max(m, n * 1.4)
  const at = useMemo(() => { const a = new Float32Array(m * n * 5); for (let i = 0; i < m * n; i++) a.set([((i % m) - (m - 1) / 2) * c, 0, (Math.floor(i / m) - (n - 1) / 2) * c, c, c], i * 5); return a }, [m, n, c])
  const v = useMemo(() => Float32Array.from({ length: m * n }, (_, i) => { const x = Math.min(w - 1, Math.floor((((i % m) + 0.5) / m) * w)), y = Math.min(h - 1, Math.floor(((Math.floor(i / m) + 0.5) / n) * h)); return data[y * w + x] }), [data, w, h, m, n])
  return <Scene label="Filter response in 3D" height={400} camera={[3.4, 7.4, 8.6]} target={[0, 0, 0.3]} aspect={1.6} fallback="3D is unavailable here. The flat images show the same response.">
    <Blocks key={signed ? 's' : 'p'} at={at} v={v} tall={1.25} signed={signed} colors={signed ? ['#FF8A40', '#123B46', '#4FC3FF'] : ['#0E3A3C', '#3FB59A', '#E9FFF4']} />
  </Scene>
}
