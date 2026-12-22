import { memo } from 'react'
import { SURFACES } from '../engine/optim'
import { SAMPLES } from '../engine/models'
import { rng } from '../engine/rng'
import { contours } from './draw'
import type { Art } from './topics'

const W = 1200, H = 700, f1 = (v: number) => v.toFixed(1)
const once = <T,>(f: () => T) => { let v: T | undefined; return () => (v ??= f()) }
/** Line drawings behind each topic. The contours are a real loss surface and the pixels are real handwritten digits. */
const ART: Partial<Record<Art, () => React.ReactNode>> = {
  contour: once(() => {
    const { f, range: r } = SURFACES[4], g = (x: number, y: number) => f(x * 0.8, y * 0.8), L = [0.06, 0.14, 0.24, 0.35, 0.47, 0.6, 0.74, 0.88]; let lo = Infinity, hi = -Infinity
    for (let i = 0; i < 400; i++) { const v = g(-r + (2 * r * (i % 20)) / 19, -r + (2 * r * Math.floor(i / 20)) / 19); lo = Math.min(lo, v); hi = Math.max(hi, v) }
    return contours(g, r, L.map((t) => lo + (hi - lo) * t), 54).map((s, i) => <path key={i} opacity={0.45 + i * 0.07} d={s.map(([a, b, c, d]) => `M${f1(((a / r + 1) / 2) * W)} ${f1(((b / r + 1) / 2) * W - 250)}L${f1(((c / r + 1) / 2) * W)} ${f1(((d / r + 1) / 2) * W - 250)}`).join('')} />)
  }),
  web: once(() => {
    const R = rng(5), P = Array.from({ length: 46 }, () => [R() * W, R() * H]); let d = ''
    P.forEach((p, i) => P.forEach((q, j) => { if (j > i && Math.hypot(p[0] - q[0], p[1] - q[1]) < 190) d += `M${f1(p[0])} ${f1(p[1])}L${f1(q[0])} ${f1(q[1])}` }))
    return <><path d={d} opacity=".6" />{P.map(([x, y], i) => <circle key={i} cx={f1(x)} cy={f1(y)} r={3 + (i % 4) * 2} className="fill" />)}</>
  }),
  chevrons: once(() => Array.from({ length: 12 }, (_, i) => <path key={i} strokeWidth={3 + i * 1.1} opacity={0.2 + i * 0.065} d={`M${170 + i * 95} -40L${-90 + i * 95} 350L${170 + i * 95} 740`} />)),
  pixels: once(() => [[3, 640, 40, 24], [5, 40, 330, 15], [8, 980, 420, 12]].map(([n, x0, y0, c]) => { const a = SAMPLES[n][0], out = []; for (let i = 0; i < 784; i += 1) { const x = i % 28, y = Math.floor(i / 28); if (x % 2 || y % 2) continue; const v = Math.max(a[i], a[i + 1] ?? 0, a[i + 28] ?? 0, a[i + 29] ?? 0); if (v > 0.15) out.push(<rect key={i} x={x0 + (x / 2) * c} y={y0 + (y / 2) * c} width={c - 3} height={c - 3} opacity={(v * 0.75).toFixed(2)} className="fill" />) } return <g key={n}>{out}</g> })),
  arcs: once(() => { const R = rng(9), X = Array.from({ length: 15 }, (_, i) => 30 + i * 81); return <>{X.flatMap((a, i) => X.slice(i + 1).filter(() => R() < 0.36).map((b, k) => <path key={`${i}.${k}`} strokeWidth={f1(1 + R() * 3.4)} opacity={(0.3 + R() * 0.6).toFixed(2)} d={`M${a} 610A${(b - a) / 2} ${f1((b - a) / 2)} 0 0 1 ${b} 610`} />))}{X.map((x) => <rect key={x} x={x - 26} y="622" width="52" height="18" rx="9" className="fill" opacity=".6" />)}</> }),
  tiles: once(() => Array.from({ length: 84 }, (_, i) => { const x = (i % 12) * 100 + 8, y = Math.floor(i / 12) * 100 + 8, t = (i * 7 + Math.floor(i / 5) * 3) % 4; return <g key={i} opacity={0.35 + ((i * 13) % 7) * 0.08}><rect x={x} y={y} width="84" height="84" rx="14" /><path strokeWidth="3" transform={`rotate(${t * 90} ${x + 42} ${y + 42})`} d={`M${x + 28} ${y + 42}h28m-9 -9l9 9l-9 9`} /></g> })),
  waves: once(() => Array.from({ length: 17 }, (_, k) => { let d = ''; for (let x = -20; x <= W + 20; x += 30) d += `${d ? 'L' : 'M'}${x} ${f1(70 + k * 38 + Math.sin(x / 150 + k * 0.42) * (14 + k * 2.4) + Math.sin(x / 61 + k) * 5)}`; return <path key={k} d={d} opacity={0.35 + (k % 5) * 0.13} /> })),
}
/** Decoration behind a colored area: slow pools of light, then a line drawing. Never carries information. */
export const Backdrop = memo(function Backdrop({ art, glow }: { art: Art; glow?: boolean }) {
  const A = ART[art]
  return <div className={`bd bd-${art}`} aria-hidden>{glow && <><i /><i /></>}{A && <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice">{A()}</svg>}</div>
})
