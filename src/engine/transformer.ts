import { linear, softmax, unpackAll, type Packed, type Tensor } from './tensors'

export interface TransformerFile {
  vocab: string[]; dim: number; heads: number; layers: number; context: number; params: number
  accuracy: Record<string, number>; tensors: Record<string, Packed>
}
export interface HeadTrace { q: Float32Array[]; k: Float32Array[]; v: Float32Array[]; scores: number[][]; weights: number[][] }
export interface LayerTrace { input: Float32Array[]; normed: Float32Array[]; heads: HeadTrace[]; attnOut: Float32Array[]; afterAttn: Float32Array[]; mlpHidden: Float32Array[]; output: Float32Array[] }
export interface TfTrace {
  ids: number[]; tokens: string[]; known: boolean[]
  tokenEmb: Float32Array[]; posEmb: Float32Array[]; layers: LayerTrace[]; final: Float32Array[]; logits: Float32Array[]
}
const add = (a: Float32Array, b: ArrayLike<number>) => a.map((v, i) => v + b[i])
function layerNorm(x: Float32Array, w: Tensor, b: Tensor) {
  const n = x.length, m = x.reduce((s, v) => s + v, 0) / n, sd = Math.sqrt(x.reduce((s, v) => s + (v - m) ** 2, 0) / n + 1e-5)
  return x.map((v, i) => ((v - m) / sd) * w.data[i] + b.data[i])
}

export class Transformer {
  t: Record<string, Tensor>
  index: Map<string, number>
  constructor(public file: TransformerFile) {
    this.t = unpackAll(file.tensors)
    this.index = new Map(file.vocab.map((w, i) => [w, i]))
  }
  /** Word-level split. Unknown words map to <unk>. Keeps the most recent words that fit the context. */
  split(text: string) {
    return (text.toLowerCase().match(/[a-z]+|[.,]/g) ?? []).slice(-(this.file.context - 1))
  }
  row(name: string, i: number) {
    const T = this.t[name], d = T.shape[1]
    return T.data.slice(i * d, (i + 1) * d)
  }
  run(words: string[]): TfTrace {
    const { dim, heads, layers } = this.file, dh = dim / heads
    const tokens = ['<start>', ...words]
    const known = tokens.map((w) => this.index.has(w))
    const ids = tokens.map((w) => this.index.get(w) ?? this.index.get('<unk>')!)
    const tokenEmb = ids.map((i) => this.row('tok.weight', i)), posEmb = ids.map((_, i) => this.row('pos.weight', i))
    let x = tokenEmb.map((e, i) => add(e, posEmb[i]))
    const trace: LayerTrace[] = []
    for (let l = 0; l < layers; l++) {
      const P = (n: string) => this.t[`b${l}.${n}`]
      const normed = x.map((v) => layerNorm(v, P('ln1.weight'), P('ln1.bias')))
      const [Q, K, V] = ['q', 'k', 'v'].map((n) => normed.map((v) => linear(P(`${n}.weight`), v, P(`${n}.bias`))))
      const hs: HeadTrace[] = Array.from({ length: heads }, (_, h) => {
        const cut = (m: Float32Array[]) => m.map((v) => v.slice(h * dh, (h + 1) * dh))
        const q = cut(Q), k = cut(K), v = cut(V)
        const scores = q.map((qi, i) => k.map((kj, j) => (j > i ? -Infinity : qi.reduce((s, a, d) => s + a * kj[d], 0) / Math.sqrt(dh))))
        const weights = scores.map((row, i) => { const p = softmax(row.slice(0, i + 1)); return row.map((_, j) => p[j] ?? 0) })
        return { q, k, v, scores, weights }
      })
      const attnOut = x.map((_, i) => {
        const c = new Float32Array(dim)
        hs.forEach((h, hi) => { for (let j = 0; j <= i; j++) for (let d = 0; d < dh; d++) c[hi * dh + d] += h.weights[i][j] * h.v[j][d] })
        return linear(P('o.weight'), c, P('o.bias'))
      })
      const afterAttn = x.map((v, i) => add(v, attnOut[i]))
      const mlpHidden = afterAttn.map((v) => linear(P('up.weight'), layerNorm(v, P('ln2.weight'), P('ln2.bias')), P('up.bias')).map((a) => Math.max(0, a)))
      const output = afterAttn.map((v, i) => add(v, linear(P('down.weight'), mlpHidden[i], P('down.bias'))))
      trace.push({ input: x, normed, heads: hs, attnOut, afterAttn, mlpHidden, output })
      x = output
    }
    const final = x.map((v) => layerNorm(v, this.t['ln.weight'], this.t['ln.bias']))
    return { ids, tokens, known, tokenEmb, posEmb, layers: trace, final, logits: final.map((v) => linear(this.t['head.weight'], v)) }
  }
  next(tr: TfTrace, temperature = 1) {
    // <pad>, <start> and <unk> are bookkeeping tokens, so they are excluded before the softmax.
    const z = Array.from(tr.logits.at(-1)!); z[0] = z[1] = z[2] = -Infinity
    return softmax(z, temperature).map((p, i) => ({ word: this.file.vocab[i], p })).sort((a, b) => b.p - a.p)
  }
}
