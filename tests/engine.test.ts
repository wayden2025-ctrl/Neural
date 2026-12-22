import { describe, expect, it } from 'vitest'
import { accuracy, ACTIVATIONS, backward, bce, createNet, dataset, forward, predict, trainEpoch, type Activation } from '../src/engine/mlp'
import { parseExpr } from '../src/engine/expr'
import { gradient, initOpt, optStep, SURFACES, type OptimizerName } from '../src/engine/optim'
import { trainBpe } from '../src/engine/bpe'
import { createQ, greedyPath, runEpisode, solvable, WORLDS } from '../src/engine/gridworld'
import { rng } from '../src/engine/rng'
import { centered, DigitCnn, DigitMlp, normaliseDigit } from '../src/engine/digits'
import { Transformer } from '../src/engine/transformer'
import mlp from '../src/models/mlp.json'
import cnn from '../src/models/cnn.json'
import tf from '../src/models/transformer.json'
import images from './fixtures/images.json'
import digits from './fixtures/digits.json'
import tfFix from './fixtures/transformer.json'

const close = (a: ArrayLike<number>, b: ArrayLike<number>, tol: number) => {
  expect(a.length).toBe(b.length)
  expect(Math.max(...Array.from(a, (v, i) => Math.abs(v - b[i])))).toBeLessThan(tol)
}

describe('mlp', () => {
  it.each(Object.keys(ACTIVATIONS) as Activation[])('backprop matches finite differences (%s)', (act) => {
    const net = createNet([2, 4, 3, 1], act, 5), x = [0.6, -0.3], y = 1, h = 1e-5
    const g = backward(net, forward(net, x), y)
    for (let l = 0; l < 3; l++) for (let j = 0; j < net.weights[l].length; j++) {
      const probe = (arr: number[], i: number) => {
        const o = arr[i]; arr[i] = o + h; const p = bce(predict(net, x), y); arr[i] = o - h; const m = bce(predict(net, x), y); arr[i] = o
        return (p - m) / (2 * h)
      }
      expect(g.biases[l][j]).toBeCloseTo(probe(net.biases[l], j), 5)
      net.weights[l][j].forEach((_, i) => expect(g.weights[l][j][i]).toBeCloseTo(probe(net.weights[l][j], i), 5))
    }
  })
  it.each([['circles', 60], ['xor', 80], ['moons', 120], ['linear', 20]] as const)('learns %s', (name, epochs) => {
    const d = dataset(name)
    let n = createNet([2, 6, 4, 1], 'tanh', 1)
    for (let e = 0; e < epochs; e++) n = trainEpoch(n, d, 0.3, 10, 0, e)
    expect(accuracy(n, d)).toBeGreaterThan(0.93)
  })
})
describe('expression parser', () => {
  it.each([['2+3*4', 14], ['-x^2', -4], ['2x*y', 12], ['sin(pi/2)', 1], ['2^3^2', 512], ['(x+1)(y-1)', 6], ['x-1-1', 0], ['exp(-x)', Math.exp(-2)]])('%s', (s, v) => expect(parseExpr(s)(2, 3)).toBeCloseTo(v))
  it.each(['', 'x+', 'foo(x)', '(x', 'constructor(x)', 'x)', 'sin x'])('rejects %s', (s) => expect(() => parseExpr(s)).toThrow())
})
describe('optimisers', () => {
  it.each(['sgd', 'momentum', 'rmsprop', 'adam'] as OptimizerName[])('%s descends the bowl', (k) => {
    let s = initOpt([1.6, 1.3])
    for (let i = 0; i < 300; i++) s = optStep(k, s, gradient(SURFACES[0].f, s.p), k === 'momentum' ? 0.05 : 0.05)
    expect(SURFACES[0].f(...s.p)).toBeLessThan(0.01)
  })
  it('listed minima are stationary points', () => {
    for (const s of SURFACES) for (const m of s.minima) expect(Math.hypot(...gradient(s.f, m)), s.id).toBeLessThan(0.05)
  })
})
describe('bpe', () => {
  it('merges the most frequent pair and preserves the text', () => {
    const t = 'low lower lowest slow'
    expect(trainBpe(t, 1).merges[0]).toMatchObject({ a: 'l', b: 'o', count: 4 })
    expect(trainBpe(t, 20).words.map((w) => w.join('').slice(1)).join(' ')).toBe(t)
  })
})
describe('q-learning', () => {
  it.each(WORLDS.map((w) => [w.id, w.world] as const))('solves %s', (_, w) => {
    expect(solvable(w)).toBe(true)
    const q = createQ(w), r = rng(3)
    for (let i = 0; i < 800; i++) runEpisode(w, q, { alpha: 0.3, gamma: 0.95, epsilon: 0.2, slip: 0 }, r)
    expect(greedyPath(w, q).reached).toBe(true)
  })
})
describe('browser inference matches PyTorch', () => {
  it('digit MLP and CNN', () => {
    const m = new DigitMlp(mlp), c = new DigitCnn(cnn)
    images.forEach((im, i) => { close(m.run(im).logits, digits.mlp[i], 0.01); close(c.run(im).logits, digits.cnn[i], 0.01) })
  })
  it('normalising an already normalised digit keeps the prediction', () => {
    const c = new DigitCnn(cnn)
    const same = images.filter((im) => { const a = c.run(im).probs, b = c.run(normaliseDigit(im, 28, 28)).probs; return a.indexOf(Math.max(...a)) === b.indexOf(Math.max(...b)) })
    expect(same.length).toBeGreaterThanOrEqual(9)
  })
  it('transformer logits and attention', () => {
    const t = new Transformer(tf)
    for (const f of tfFix) {
      const tr = t.run(t.split(f.text))
      close(tr.logits.at(-1)!, f.logits, 0.02)
      f.att.forEach((layer, l) => layer.forEach((row, h) => close(tr.layers[l].heads[h].weights.at(-1)!, row, 0.003)))
    }
  })
})

describe('centering a drawing', () => {
  const stroke = (x: number, y0: number, y1: number) => { const v = new Float32Array(196); for (let y = y0; y <= y1; y++) v[y * 14 + x] = 1; return v }
  it('moves off-center ink to the middle and keeps all of it', () => {
    const c = centered(stroke(0, 0, 8)), ink = [...c.keys()].filter((i) => c[i] > 0)
    expect(ink.length).toBe(9)
    expect(ink.every((i) => i % 14 === 6 || i % 14 === 7)).toBe(true)
    expect(Math.min(...ink.map((i) => Math.floor(i / 14)))).toBeGreaterThanOrEqual(2)
  })
  it('leaves empty and already centered grids alone', () => {
    const e = new Float32Array(196), m = centered(stroke(0, 0, 8))
    expect(centered(e)).toBe(e); expect(centered(m)).toBe(m)
  })
})
