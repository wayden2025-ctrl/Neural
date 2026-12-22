import { linear, softmax, unpackAll, type Packed, type Tensor } from './tensors'

export interface ModelFile { testAccuracy: number; params: number; tensors: Record<string, Packed> }

export function pool2(x: ArrayLike<number>, size: number, mode: 'max' | 'avg'): Float32Array {
  const h = size >> 1, out = new Float32Array(h * h)
  for (let r = 0; r < h; r++) for (let c = 0; c < h; c++) {
    const i = r * 2 * size + c * 2, q = [x[i], x[i + 1], x[i + size], x[i + size + 1]]
    out[r * h + c] = mode === 'max' ? Math.max(...q) : (q[0] + q[1] + q[2] + q[3]) / 4
  }
  return out
}
const relu = (x: Float32Array) => x.map((v) => Math.max(0, v))

export interface MlpTrace { input: Float32Array; h1: Float32Array; h2: Float32Array; logits: Float32Array; probs: number[] }
export class DigitMlp {
  t: Record<string, Tensor>
  constructor(public file: ModelFile) { this.t = unpackAll(file.tensors) }
  run14(input: Float32Array): MlpTrace {
    const h1 = relu(linear(this.t['l1.weight'], input, this.t['l1.bias']))
    const h2 = relu(linear(this.t['l2.weight'], h1, this.t['l2.bias']))
    const logits = linear(this.t['l3.weight'], h2, this.t['l3.bias'])
    return { input, h1, h2, logits, probs: softmax(logits) }
  }
  run(image28: ArrayLike<number>) { return this.run14(pool2(image28, 28, 'avg')) }
}

/** Valid (unpadded) multi-channel convolution, as in the forward pass of PyTorch's Conv2d. */
export function conv(maps: Float32Array[], size: number, W: Tensor, b: Tensor): Float32Array[] {
  const [out, inp, k] = W.shape, n = size - k + 1
  return Array.from({ length: out }, (_, o) => {
    const res = new Float32Array(n * n).fill(b.data[o])
    for (let c = 0; c < inp; c++) {
      const base = (o * inp + c) * k * k, m = maps[c]
      for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) {
        let s = 0
        for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) s += W.data[base + i * k + j] * m[(r + i) * size + q + j]
        res[r * n + q] += s
      }
    }
    return res
  })
}
export interface CnnStage { id: string; name: string; size: number; maps: Float32Array[] }
export interface CnnTrace { stages: CnnStage[]; flat: Float32Array; logits: Float32Array; probs: number[] }
export class DigitCnn {
  t: Record<string, Tensor>
  constructor(public file: ModelFile) { this.t = unpackAll(file.tensors) }
  run(image: ArrayLike<number>): CnnTrace {
    const input = Float32Array.from(image)
    const c1 = conv([input], 28, this.t['c1.weight'], this.t['c1.bias']).map(relu)
    const p1 = c1.map((m) => pool2(m, 24, 'max'))
    const c2 = conv(p1, 12, this.t['c2.weight'], this.t['c2.bias']).map(relu)
    const p2 = c2.map((m) => pool2(m, 8, 'max'))
    const flat = new Float32Array(256)
    p2.forEach((m, i) => flat.set(m, i * 16))
    const logits = linear(this.t['fc.weight'], flat, this.t['fc.bias'])
    return {
      stages: [
        { id: 'input', name: 'Input', size: 28, maps: [input] },
        { id: 'c1', name: 'Convolution 1', size: 24, maps: c1 },
        { id: 'p1', name: 'Max pool 1', size: 12, maps: p1 },
        { id: 'c2', name: 'Convolution 2', size: 8, maps: c2 },
        { id: 'p2', name: 'Max pool 2', size: 4, maps: p2 },
      ], flat, logits, probs: softmax(logits),
    }
  }
}

/** MNIST-style preparation: crop the ink, fit it in a 20x20 box, and centre it by mass in 28x28. */
export function normaliseDigit(src: ArrayLike<number>, w: number, h: number): Float32Array {
  let x0 = w, x1 = -1, y0 = h, y1 = -1
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (src[y * w + x] > 0.2) {
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y
  }
  const out = new Float32Array(784)
  if (x1 < 0) return out
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1, s = Math.max(bw, bh) / 20, N = 4
  // centre of mass in source coordinates
  let m = 0, mx = 0, my = 0
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const v = src[y * w + x]; m += v; mx += v * (x + 0.5); my += v * (y + 0.5) }
  mx /= m; my /= m
  for (let r = 0; r < 28; r++) for (let c = 0; c < 28; c++) {
    let a = 0
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const sx = Math.floor(mx + (c + (j + 0.5) / N - 14) * s), sy = Math.floor(my + (r + (i + 0.5) / N - 14) * s)
      if (sx >= x0 && sx <= x1 && sy >= y0 && sy <= y1) a += src[sy * w + sx]
    }
    out[r * 28 + c] = a / (N * N)
  }
  return out
}

export const KERNELS: { id: string; name: string; note: string; k: number[] }[] = [
  { id: 'identity', name: 'Identity', note: 'Copies the center pixel. The image is unchanged.', k: [0, 0, 0, 0, 1, 0, 0, 0, 0] },
  { id: 'vertical', name: 'Vertical edges', note: 'Subtracts the left side from the right. It responds where brightness changes from left to right.', k: [-1, 0, 1, -2, 0, 2, -1, 0, 1] },
  { id: 'horizontal', name: 'Horizontal edges', note: 'Subtracts the row above from the row below.', k: [-1, -2, -1, 0, 0, 0, 1, 2, 1] },
  { id: 'outline', name: 'Outline', note: 'Compares each pixel with all eight neighbors. Flat regions cancel to zero.', k: [-1, -1, -1, -1, 8, -1, -1, -1, -1] },
  { id: 'blur', name: 'Blur', note: 'Averages the neighborhood, so fine detail is lost.', k: [1, 2, 1, 2, 4, 2, 1, 2, 1].map((v) => v / 16) },
  { id: 'sharpen', name: 'Sharpen', note: 'Boosts a pixel by how much it differs from its neighbors.', k: [0, -1, 0, -1, 5, -1, 0, -1, 0] },
]
/** Single 3x3 kernel over a grayscale image with replicated borders. */
export function filter3(src: ArrayLike<number>, w: number, h: number, k: number[]): Float32Array {
  const out = new Float32Array(w * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = 0
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const yy = Math.min(h - 1, Math.max(0, y + i)), xx = Math.min(w - 1, Math.max(0, x + j))
      s += k[(i + 1) * 3 + j + 1] * src[yy * w + xx]
    }
    out[y * w + x] = s
  }
  return out
}

/** Shift a 14x14 drawing by whole cells so its center of mass sits in the middle, without pushing ink off the grid. */
export function centered(v: Float32Array): Float32Array {
  let m = 0, mx = 0, my = 0, x0 = 14, x1 = -1, y0 = 14, y1 = -1
  v.forEach((a, i) => { if (a > 0) { const x = i % 14, y = Math.floor(i / 14); m += a; mx += a * x; my += a * y; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) } })
  if (!m) return v
  const fit = (d: number, lo: number, hi: number) => Math.max(-lo, Math.min(13 - hi, Math.round(d))), dx = fit(6.5 - mx / m, x0, x1), dy = fit(6.5 - my / m, y0, y1)
  if (!dx && !dy) return v
  const o = new Float32Array(196)
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) o[(y + dy) * 14 + x + dx] = v[y * 14 + x]
  return o
}
