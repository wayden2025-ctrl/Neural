import { expect, test } from 'vitest'
import { digitCnn, digitMlp, SAMPLES } from '../engine/models'
import { SURFACES } from '../engine/optim'
import { pool2 } from '../engine/digits'
import { lm, PROMPTS } from '../engine/lm'
import { PAPERS } from '../content/papers'
import L from '../models/loss.json'
import W from '../models/worlds.json'
import { ALEX, ALEX_FLAT, BPE, build, COUNT, fitSigmoids, law, ORDER, race, RES, TARGET } from './shapes'
import { blend, place } from '../beads/plates'
import { PLATES } from './plates'

test('every paper has a shape and a description, in time order', () => {
  expect(ORDER).toEqual(['pages', ...PAPERS.map((p) => p.id)]); expect(PAPERS.length).toBe(14)
  for (const id of ORDER) expect(PLATES[id]).toBeDefined(); for (const p of PAPERS) if (p.id !== 'attention') expect(PLATES[p.id].see.length).toBeGreaterThan(40)
  expect(PAPERS.map((p) => p.year)).toEqual(PAPERS.map((p) => p.year).sort((a, b) => a - b))
})
test('every shape fits in the bead field and on the stage', () => {
  ORDER.forEach((id, i) => { if (id === 'bpe') return; const s = build(i); expect(s.used, id).toBeGreaterThan(8000); expect(s.used, id).toBeLessThanOrEqual(COUNT); expect(s.pos.every((v) => Number.isFinite(v) && Math.abs(v) < 4.7), id).toBe(true) })
})
test('one hidden layer of 40 neurons stays within 0.01 of the curve', () => { const miss = (k: number) => { const f = fitSigmoids(k); let e = 0; for (let x = -1; x <= 1; x += 0.002) e = Math.max(e, Math.abs(f(x) - TARGET(x))); return e }; expect(miss(40)).toBeLessThan(0.01); expect(miss(1)).toBeGreaterThan(0.4) })
test('the maze was learned over 6,000 tries', () => { expect(W.marks.at(-1)).toBe(6000); expect(PLATES.qlearning.see).toContain('6,000') })
test('the digit in the LeNet picture is read as a 7', () => { const t = digitCnn.run(SAMPLES[7][0]); expect(t.probs.indexOf(Math.max(...t.probs))).toBe(7); expect([t.stages[1].maps.length, t.stages[3].maps.length]).toEqual([8, 16]) })
test('network sizes from the papers', () => { expect(ALEX.length).toBe(5); expect(ALEX_FLAT).toEqual([4096, 4096, 1000]); expect(1 + RES.reduce((a, b) => a + b) * 2 + 1).toBe(34) })
test('plain descent crosses the valley floor far more often than Adam', () => {
  const cross = (p: [number, number][]) => p.slice(1).filter((v, i) => v[1] * p[i][1] < 0).length, a = race('sgd', 1.86, 46), b = race('adam', 0.13, 46); expect(a.length).toBe(47)
  expect(cross(a)).toBeGreaterThan(40); expect(cross(b)).toBeLessThan(6); for (const p of [a, b]) expect(SURFACES[1].f(...p.at(-1)!)).toBeLessThan(0.01)
})
test('ten merges leave the pieces the caption names', () => { const w = BPE(); expect(w.map((t) => t.join(''))).toEqual(['low', 'lower', 'newest', 'widest']); expect(w[0]).toEqual(['low']); expect(w[1][0]).toBe('low'); expect(new Set(w.flat()).size).toBe(8) })
test('the loss map is the digit reader\u2019s own, and the trained weights sit near its lowest point', () => {
  const D = SAMPLES.flatMap((l, y) => l.map((x) => ({ x: pool2(x, 28, 'avg'), y }))), now = D.reduce((s, d) => s - Math.log(Math.max(1e-9, digitMlp.run14(d.x).probs[d.y])), 0) / D.length, mid = L.z[(L.size * L.size - 1) / 2]
  expect(D.length).toBe(L.digits); expect(mid).toBeCloseTo(now, 2); expect(mid - Math.min(...L.z)).toBeLessThan(0.02 * Math.max(...L.z))
})
test('the scaling law falls with model size and with data', () => { expect(law(1e6, 1e9)).toBeGreaterThan(law(1e8, 1e9)); expect(law(1e8, 1e8)).toBeGreaterThan(law(1e8, 1e10)) })
test('attention only looks back', () => { const t = lm.run(lm.split(PROMPTS[0].text)); for (const l of t.layers) for (const h of l.heads) h.weights.forEach((r, i) => r.forEach((w, j) => { if (j > i) expect(w).toBeLessThan(1e-6) })) })
test('a paper is fully formed whenever its page is at rest', () => { expect(place(1.35)).toBe(1); expect(place(1.35 + 1.55 * 3)).toBeCloseTo(4); expect(blend(0.3)).toBe(0); expect(blend(0.92)).toBe(1) })
