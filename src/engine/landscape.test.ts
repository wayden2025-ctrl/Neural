import { expect, it } from 'vitest'
import { descend, height, LAND, lay, slope, STEPS, type End } from './landscape'
import { rng } from './rng'
const tally = (lr: number) => { const r = rng(1), n: Record<End, number> = { best: 0, stuck: 0, short: 0, lost: 0 }; for (let i = 0; i < 400; i++) n[descend([(r() * 2 - 1) * 2.7, (r() * 2 - 1) * 1.7], lr).end]++; return n }
it('names the true lowest point', () => { let lo = Infinity, at = [0, 0]; for (let x = -3; x <= 3; x += 0.02) for (let y = -2; y <= 2; y += 0.02) if (height(x, y) < lo) { lo = height(x, y); at = [x, y] } expect(Math.hypot(at[0] - LAND.best[0], at[1] - LAND.best[1])).toBeLessThan(0.05) })
it('gives the mesh the same height and slope the balls use', () => { const o: [number, number, number] = [0, 0, 0]; for (const p of [[0, 0], [1.3, -0.6], [-2, 1.1]] as [number, number][]) { lay(...p, o); const g = slope(p); expect(o[0]).toBeCloseTo(height(...p), 9); expect(o[1]).toBeCloseTo(g[0], 5); expect(o[2]).toBeCloseTo(g[1], 5) } })
it('behaves the way the homepage text says for each step size', () => {
  const s = tally(STEPS.small), g = tally(STEPS.good), l = tally(STEPS.large); console.log(s, g, l)
  expect(s.short).toBeGreaterThan(300); expect(g.best + g.stuck).toBeGreaterThan(360); expect(g.stuck).toBeGreaterThan(60); expect(l.short + l.lost).toBeGreaterThan(200)
})
it('always goes down with the medium step', () => { const { path } = descend([-0.1, 0.5], STEPS.good); for (let i = 1; i < path.length; i++) expect(height(...path[i])).toBeLessThanOrEqual(height(...path[i - 1]) + 1e-9) })
