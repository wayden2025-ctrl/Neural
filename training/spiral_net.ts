// Trains the 39-neuron network drawn on the Labs and Home pages. It takes about 30 seconds. Call make('src/models/spiral.json') from a test file to run it again.
import { writeFileSync } from 'node:fs'
import { accuracy, createNet, dataset, meanLoss, trainEpoch } from '../src/engine/mlp'
export function make(out: string) {
  const data = dataset('spiral', 0.02, 300), fresh = dataset('spiral', 0.02, 300, 99); let best = null as ReturnType<typeof createNet> | null, top = 0
  for (const seed of [1, 2, 3]) { let n = createNet([2, 12, 12, 12, 1], 'tanh', seed); for (let e = 0; e < 1500; e++) n = trainEpoch(n, data, e < 900 ? 0.08 : 0.03, 10, 0.0001, e); const a = accuracy(n, data) + accuracy(n, fresh); console.log(seed, accuracy(n, data), accuracy(n, fresh), meanLoss(n, data)); if (a > top) { top = a; best = n } }
  const r = (v: number) => Math.round(v * 1e4) / 1e4; writeFileSync(out, JSON.stringify({ ...best!, weights: best!.weights.map((m) => m.map((q) => q.map(r))), biases: best!.biases.map((b) => b.map(r)) }))
}
