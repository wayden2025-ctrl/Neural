import { digitMlp } from '../engine/models'
import type { MlpTrace } from '../engine/digits'
import type { V3, Wire } from './kit'

/** Where every part of the digit network sits in the opening scene. */
export const CELL = 0.31, GX = -4.7, TURN = 0.62, OUT = 4.75
const LAT = 1.02, L1 = -0.75, L2 = 2.15
export const pixel = (i: number): V3 => { const x = ((i % 14) - 6.5) * CELL, y = (6.5 - Math.floor(i / 14)) * CELL; return [GX + x * Math.cos(TURN), y, -x * Math.sin(TURN)] }
const node = (X: number) => (j: number): V3 => { const u = ((j % 4) - 1.5) * LAT, y = (1.5 - Math.floor(j / 4)) * LAT; return [X + u * Math.cos(1.05), y, -u * Math.sin(1.05)] }
export const n1 = node(L1), n2 = node(L2), out = (i: number): V3 => [OUT, (4.5 - i) * 0.5, 0]

/** The largest contributions, weight times activation, into every neuron of one layer. */
function strongest(W: Float32Array, x: Float32Array, n: number, top: number, layer: number, A: (i: number) => V3, B: (j: number) => V3) {
  const m = x.length, all: Wire[] = []
  for (let j = 0; j < n; j++) { const r: Wire[] = []; for (let i = 0; i < m; i++) { const v = W[j * m + i] * x[i]; if (v) r.push({ a: A(i), b: B(j), v, layer }) } r.sort((p, q) => Math.abs(q.v) - Math.abs(p.v)); all.push(...r.slice(0, top)) }
  const M = Math.max(1e-6, ...all.map((e) => Math.abs(e.v))); return all.map((e) => ({ ...e, v: e.v / M }))
}
export const wiresFor = (t: MlpTrace) => [...strongest(digitMlp.t['l1.weight'].data, t.input, 16, 8, 0, pixel, n1), ...strongest(digitMlp.t['l2.weight'].data, t.h1, 16, 7, 1, n1, n2), ...strongest(digitMlp.t['l3.weight'].data, t.h2, 10, 7, 2, n2, out)]
