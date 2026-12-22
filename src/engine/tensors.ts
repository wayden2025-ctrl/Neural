export interface Packed { shape: number[]; scale: number; data: string }
export interface Tensor { shape: number[]; data: Float32Array }

/** Weights ship as int16 with one scale per tensor (see training/pack.py). */
export function unpack(p: Packed): Tensor {
  const bin = atob(p.data)
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
  const view = new DataView(bytes.buffer)
  const data = new Float32Array(bytes.length / 2)
  for (let i = 0; i < data.length; i++) data[i] = view.getInt16(i * 2, true) * p.scale
  return { shape: p.shape, data }
}
export function unpackAll(t: Record<string, Packed>): Record<string, Tensor> {
  return Object.fromEntries(Object.entries(t).map(([k, v]) => [k, unpack(v)]))
}
/** y = W x + b */
export function linear(W: Tensor, x: ArrayLike<number>, b?: Tensor): Float32Array {
  const [n, m] = W.shape, out = new Float32Array(n)
  for (let j = 0; j < n; j++) {
    let s = b ? b.data[j] : 0
    for (let i = 0; i < m; i++) s += W.data[j * m + i] * x[i]
    out[j] = s
  }
  return out
}
export function softmax(z: ArrayLike<number>, temperature = 1): number[] {
  const a = Array.from(z, (v) => v / temperature), m = Math.max(...a), e = a.map((v) => Math.exp(v - m)), s = e.reduce((p, c) => p + c, 0)
  return e.map((v) => v / s)
}
