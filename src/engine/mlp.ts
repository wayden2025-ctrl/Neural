import { gauss, rng } from './rng'

export type Activation = 'tanh' | 'relu' | 'sigmoid' | 'linear'
export const ACTIVATIONS: Record<Activation, { f: (z: number) => number; d: (z: number) => number; tex: string }> = {
  tanh: { f: Math.tanh, d: (z) => 1 - Math.tanh(z) ** 2, tex: '\\tanh(z)' },
  relu: { f: (z) => Math.max(0, z), d: (z) => (z > 0 ? 1 : 0), tex: '\\max(0, z)' },
  sigmoid: { f: sigmoid, d: (z) => sigmoid(z) * (1 - sigmoid(z)), tex: '\\frac{1}{1+e^{-z}}' },
  linear: { f: (z) => z, d: () => 1, tex: 'z' },
}
export function sigmoid(z: number) {
  return 1 / (1 + Math.exp(-z))
}

/** weights[l][j][i] connects neuron i in layer l to neuron j in layer l+1. */
export interface Net {
  sizes: number[]
  activation: Activation
  weights: number[][][]
  biases: number[][]
}
export interface Sample { x: number[]; y: number }
export interface Trace { z: number[][]; a: number[][] }
export interface Grads { weights: number[][][]; biases: number[][]; delta: number[][] }

export function createNet(sizes: number[], activation: Activation, seed = 1): Net {
  const r = rng(seed)
  const weights: number[][][] = [], biases: number[][] = []
  for (let l = 1; l < sizes.length; l++) {
    const s = Math.sqrt((activation === 'relu' ? 2 : 1) / sizes[l - 1])
    weights.push(Array.from({ length: sizes[l] }, () => Array.from({ length: sizes[l - 1] }, () => gauss(r) * s)))
    biases.push(Array.from({ length: sizes[l] }, () => 0))
  }
  return { sizes, activation, weights, biases }
}

/** Hidden layers use the chosen activation; the output is always a sigmoid. */
export function forward(net: Net, x: number[]): Trace {
  const z: number[][] = [x], a: number[][] = [x]
  const L = net.weights.length
  for (let l = 0; l < L; l++) {
    const f = l === L - 1 ? sigmoid : ACTIVATIONS[net.activation].f
    const zl = net.weights[l].map((row, j) => row.reduce((s, w, i) => s + w * a[l][i], net.biases[l][j]))
    z.push(zl)
    a.push(zl.map(f))
  }
  return { z, a }
}
export const predict = (net: Net, x: number[]) => forward(net, x).a.at(-1)![0]

export function bce(p: number, y: number) {
  const e = 1e-12
  return -(y * Math.log(p + e) + (1 - y) * Math.log(1 - p + e))
}

/** Exact gradients for one sample. delta[l] is dLoss/dz for layer l+1. */
export function backward(net: Net, t: Trace, y: number): Grads {
  const L = net.weights.length
  const delta: number[][] = Array(L)
  delta[L - 1] = t.a[L].map((p) => p - y)
  for (let l = L - 2; l >= 0; l--) {
    const d = ACTIVATIONS[net.activation].d
    delta[l] = t.z[l + 1].map((z, i) => net.weights[l + 1].reduce((s, row, j) => s + row[i] * delta[l + 1][j], 0) * d(z))
  }
  return { delta, biases: delta, weights: delta.map((dl, l) => dl.map((dj) => t.a[l].map((ai) => dj * ai))) }
}

export function meanLoss(net: Net, data: Sample[]) {
  return data.reduce((s, d) => s + bce(predict(net, d.x), d.y), 0) / data.length
}
export function accuracy(net: Net, data: Sample[]) {
  return data.filter((d) => predict(net, d.x) > 0.5 === d.y > 0.5).length / data.length
}

/** One pass over the data in mini-batches. Returns a new Net. */
export function trainEpoch(net: Net, data: Sample[], lr: number, batch = 10, l2 = 0, seed = 0): Net {
  const n: Net = structuredClone(net)
  const r = rng(seed)
  const order = data.map((_, i) => i)
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]]
  }
  for (let s = 0; s < order.length; s += batch) {
    const ids = order.slice(s, s + batch)
    const gs = ids.map((i) => backward(n, forward(n, data[i].x), data[i].y))
    const k = lr / ids.length
    for (let l = 0; l < n.weights.length; l++)
      for (let j = 0; j < n.weights[l].length; j++) {
        for (let i = 0; i < n.weights[l][j].length; i++) {
          let g = 0
          for (const q of gs) g += q.weights[l][j][i]
          n.weights[l][j][i] -= k * g + lr * l2 * n.weights[l][j][i]
        }
        let g = 0
        for (const q of gs) g += q.biases[l][j]
        n.biases[l][j] -= k * g
      }
  }
  return n
}

export type DatasetName = 'circles' | 'moons' | 'xor' | 'spiral' | 'linear'
export function dataset(name: DatasetName, noise = 0.1, n = 160, seed = 7): Sample[] {
  const r = rng(seed), out: Sample[] = []
  for (let i = 0; i < n; i++) {
    const y = i % 2, t = r()
    let p: number[]
    if (name === 'circles') {
      const rad = y ? 0.25 * Math.sqrt(t) + 0.08 : 0.75 + 0.12 * t, th = r() * 2 * Math.PI
      p = [rad * Math.cos(th), rad * Math.sin(th)]
    } else if (name === 'moons') {
      const th = Math.PI * t
      p = y ? [0.3 - 0.6 * Math.cos(th), 0.18 - 0.6 * Math.sin(th)] : [-0.3 + 0.6 * Math.cos(th), -0.18 + 0.6 * Math.sin(th)]
    } else if (name === 'xor') {
      const a = 0.12 + 0.7 * t, b = 0.12 + 0.7 * r(), s = r() > 0.5 ? 1 : -1
      p = y ? [a * s, b * s] : [a * s, -b * s]
    } else if (name === 'spiral') {
      const rad = 0.06 + 0.84 * t, th = 1.55 * t * 2 * Math.PI * 0.8 + (y ? Math.PI : 0)
      p = [rad * Math.cos(th), rad * Math.sin(th)]
    } else {
      const s = y ? 0.42 : -0.42
      p = [s + 0.4 * (t - 0.5) * 2, s + 0.4 * (r() - 0.5) * 2]
    }
    out.push({ x: p.map((v) => v + gauss(r) * noise * 0.5), y })
  }
  return out
}
