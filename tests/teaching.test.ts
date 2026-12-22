import { describe, expect, it } from 'vitest'
import { accuracy, createNet, dataset, trainEpoch } from '../src/engine/mlp'
import { gradient, initOpt, optStep, SURFACES, type OptimizerName } from '../src/engine/optim'
import { createQ, runEpisode, WORLDS } from '../src/engine/gridworld'
import { rng } from '../src/engine/rng'
import { lm, PROMPTS } from '../src/engine/lm'
import { digitCnn } from '../src/engine/models'
import { softmax } from '../src/engine/tensors'

// Each lesson asks for a prediction before its lab. These check that the answer given to the reader is what the lab does.
describe('prediction answers', () => {
  it('rings need three tanh neurons, not two', () => {
    const d = dataset('circles', 0.1, 160)
    const fit = (h: number, seed: number) => { let n = createNet([2, h, 1], 'tanh', seed); for (let e = 0; e < 200; e++) n = trainEpoch(n, d, 0.3, 10, 0, e); return accuracy(n, d) }
    for (const s of [1, 2, 3]) { expect(fit(2, s)).toBeLessThan(0.95); expect(fit(3, s)).toBe(1) }
  })
  it('both optimizers stop in the same dip by default, and momentum escapes at 0.05', () => {
    const S = SURFACES.find((s) => s.id === 'ripples')!
    const end = (k: OptimizerName, lr: number) => { let s = initOpt(S.start); for (let i = 0; i < 300; i++) s = optStep(k, s, gradient(S.f, s.p), lr); return S.f(...s.p) }
    expect(end('sgd', S.lr)).toBeGreaterThan(0.5)
    expect(end('momentum', S.lr * 0.25)).toBeCloseTo(end('sgd', S.lr), 3)
    expect(end('momentum', 0.05)).toBeLessThan(0.001)
  })
  it('the digit network shares all of its confidence between ten digits, even for a blank or a letter', () => {
    const a = new Float32Array(784); for (let y = 5; y < 23; y++) { const o = Math.round((y - 5) / 2.6); for (const x of [13 - o, 14 + o]) a[y * 28 + x] = a[y * 28 + x + 1] = 1; if (y === 16) for (let x = 10; x < 18; x++) a[y * 28 + x] = 1 }
    const p = digitCnn.run(a).probs
    expect(p).toHaveLength(10); expect(p.reduce((s, v) => s + v, 0)).toBeCloseTo(1, 5); expect(Math.max(...p)).toBeGreaterThan(0.2)
  })
  it('"the keys near the cat" takes a plural verb', () => {
    const p = softmax(lm.run(lm.split(PROMPTS[1].text)).logits.at(-1)!), of = (w: string) => p[lm.index.get(w)!]
    expect(of('were') + of('are')).toBeGreaterThan(0.95)
  })
  it('value spreads backward from the goal', () => {
    const w = WORLDS[0].world, q = createQ(w), r = rng(11), v = (x: number, y: number) => Math.max(...q[y * w.w + x])
    for (let i = 0; i < 20; i++) runEpisode(w, q, { alpha: 0.3, gamma: 0.95, epsilon: 0.2, slip: 0 }, r)
    expect(v(7, 4)).toBeGreaterThan(0.5); expect(v(1, 4)).toBeLessThan(0.05)
  })
})
