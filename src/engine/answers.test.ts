import { expect, it } from 'vitest'
import { accuracy, createNet, dataset, trainEpoch } from './mlp'
import { gradient, initOpt, optStep, SURFACES, type OptimizerName } from './optim'
// The answers shown on the lab pages quote these results.
it('two neurons cannot fence off the ring and three can', () => {
  const D = dataset('circles', 0.1), run = (h: number) => { let n = createNet([2, h, 1], 'tanh', 1); for (let e = 0; e < 250; e++) n = trainEpoch(n, D, 0.1, 10, 0, e); return accuracy(n, D) }
  expect(run(2)).toBeLessThan(0.93); expect(run(3)).toBeGreaterThan(0.98)
})
it('momentum leaves the ripple that stops plain descent, but not the deeper valley', () => {
  const end = (id: string, k: OptimizerName) => { const s = SURFACES.find((q) => q.id === id)!; let o = initOpt(s.start); for (let i = 0; i < 300; i++) o = optStep(k, o, gradient(s.f, o.p), s.lr); return s.f(...o.p) }
  expect(end('ripples', 'sgd')).toBeCloseTo(0.584, 2); expect(end('ripples', 'momentum')).toBeLessThan(0.001); expect(end('wells', 'momentum')).toBeCloseTo(end('wells', 'sgd'), 2)
})
