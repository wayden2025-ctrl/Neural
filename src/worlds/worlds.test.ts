import { expect, test } from 'vitest'
import W from '../models/worlds.json'
import { digitCnn, SAMPLES } from '../engine/models'
import { ACTIONS, parseWorld } from '../engine/gridworld'
import { backward, bce, dataset, forward, type Net } from '../engine/mlp'
import { lm, PROMPTS } from '../engine/lm'
import { rng } from '../engine/rng'
import { BEATS } from './beats'

const said = (id: string, i: number, ...words: string[]) => { for (const w of words) expect(BEATS[id][i].h + ' ' + BEATS[id][i].p).toContain(w) }
const pct = (v: number) => `${Math.round(v * 100)}%`
test('three neurons sort every ring point', () => {
  const N = W.fold as unknown as Net, R = dataset('circles', 0.1, 220); expect(N.sizes).toEqual([2, 3, 1])
  expect(R.filter((s) => (forward(N, s.x).a.at(-1)![0] > 0.5) === (s.y > 0.5)).length).toBe(220); said('neural-network', 2, '220')
  // no straight line does: the best of many cuts still misses points
  let best = 0; for (let a = 0; a < 180; a += 2) for (let c = -12; c <= 12; c++) { const t = (a * Math.PI) / 180, k = R.filter((s) => (s.x[0] * Math.cos(t) + s.x[1] * Math.sin(t) > c / 10) === (s.y > 0.5)).length; best = Math.max(best, k, 220 - k) } expect(best).toBeLessThan(200)
})
test('walkers that reach the lowest point', () => {
  const run = (mom: boolean) => { const r = rng(3); let n = 0; for (let i = 0; i < 1500; i++) { let x = (r() * 2 - 1) * 1.95, y = (r() * 2 - 1) * 1.95, a = 0, b = 0; for (let s = 0; s < 64; s++) { const g = 0.4 * x + Math.sin(5 * x), h = 0.4 * y + Math.sin(5 * y); a = mom ? 0.9 * a + g : g; b = mom ? 0.9 * b + h : h; x -= 0.05 * a; y -= 0.05 * b } if (Math.hypot(x, y) < 0.25) n++ } return n }
  said('gradient-descent', 2, `${run(false)} lights`, `brought ${run(true)}`)
})
test('one backpropagation step', () => {
  const N = W.deep as unknown as Net, x = W.point.x as number[], y = W.point.y, t = forward(N, x), g = backward(N, t, y), lr = 0.5
  const M: Net = { ...N, weights: N.weights.map((m, l) => m.map((r, j) => r.map((w, i) => w - lr * g.weights[l][j][i]))), biases: N.biases.map((b, l) => b.map((v, j) => v - lr * g.biases[l][j])) }
  const a = t.a.at(-1)![0], b = forward(M, x).a.at(-1)![0]; expect(y).toBe(0); expect(bce(b, y)).toBeLessThan(bce(a, y))
  said('backpropagation', 0, pct(a)); said('backpropagation', 2, `${N.weights.flat(2).length + N.biases.flat().length} numbers`, pct(a), pct(b))
})
test('the digit reader sees a 7', () => {
  const t = digitCnn.run(SAMPLES[7][0]); expect(t.probs.indexOf(Math.max(...t.probs))).toBe(7); said('cnn', 0, String(t.stages[0].maps[0].length)); expect(t.stages[1].maps.length).toBe(8); expect(t.stages[3].maps.length).toBe(16); said('cnn', 2, pct(t.probs[7]))
})
test('one head looks back at the hat', () => {
  const t = lm.run(lm.split(PROMPTS[0].text)), w = t.layers[1].heads[0].weights.at(-1)!; expect(t.tokens[9]).toBe('hat'); said('attention', 2, pct(w[9]), lm.next(t)[0].word)
})
test('the learned route', () => {
  const M = parseWorld(W.map); let s = M.cells.indexOf('start'), n = 0; while (M.cells[s] !== 'goal' && n < 99) { const a = ACTIONS[W.best[s]]; s += a.dx + a.dy * M.w; n++ }
  said('reinforcement-learning', 2, `${n} moves`, W.marks.at(-1)!.toLocaleString('en-US')); expect(W.route.length - 1).toBe(n)
})
