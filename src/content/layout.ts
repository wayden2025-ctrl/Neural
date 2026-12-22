import { CONCEPTS, concept } from './concepts'
import { rng } from '../engine/rng'

type V3 = [number, number, number]
/** x is the longest chain of prerequisites; y and z come from a small force simulation. */
export const LAYOUT = (() => {
  const depth = (id: string): number => { const n = concept(id).needs; return n.length ? 1 + Math.max(...n.map(depth)) : 0 }, r = rng(8), D = CONCEPTS.map((c) => depth(c.id)), max = Math.max(...D), idx = new Map(CONCEPTS.map((c, i) => [c.id, i]))
  const p: V3[] = CONCEPTS.map((_, i) => [(D[i] / max - 0.5) * 13, (r() - 0.5) * 6, (r() - 0.5) * 6])
  for (let k = 0; k < 400; k++) {
    const f = p.map(([, y, z]) => [-y * 0.05, -z * 0.07])
    for (let a = 0; a < p.length; a++) for (let b = 0; b < a; b++) { const dx = p[a][0] - p[b][0], dy = p[a][1] - p[b][1], dz = p[a][2] - p[b][2], q = 1.5 / (dx * dx + dy * dy + dz * dz + 0.15) ** 1.2; f[a][0] += dy * q; f[a][1] += dz * q; f[b][0] -= dy * q; f[b][1] -= dz * q }
    CONCEPTS.forEach((c, a) => c.needs.forEach((n) => { const b = idx.get(n)!; for (const m of [0, 1]) { const d = (p[b][m + 1] - p[a][m + 1]) * 0.05; f[a][m] += d; f[b][m] -= d } }))
    f.forEach(([y, z], i) => { p[i][1] += y * 0.3; p[i][2] += z * 0.3 })
  }
  for (const [k, h] of [[1, 3.1], [2, 1.3]] as const) { const v = p.map((q) => q[k]), lo = Math.min(...v), hi = Math.max(...v); p.forEach((q) => { q[k] = ((q[k] - lo) / (hi - lo) - 0.5) * 2 * h }) }
  // Labels are wide and short, so nodes that would share a line of text are pushed apart vertically.
  for (let k = 0; k < 80; k++) for (let i = 0; i < p.length; i++) for (let j = 0; j < i; j++) {
    const dx = Math.abs(p[i][0] - p[j][0]), dy = p[i][1] - p[j][1]
    if (dx < 2.4 && Math.abs(dy) < 0.68) { const s = ((dy < 0 ? -1 : 1) * (0.68 - Math.abs(dy))) / 2; p[i][1] += s; p[j][1] -= s }
  }
  return new Map(CONCEPTS.map((c, i) => [c.id, p[i]]))
})()
