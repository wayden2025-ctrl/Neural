import { digitMlp } from '../engine/models'
import type { MlpTrace } from '../engine/digits'
import type { V3, Wire } from './kit'

/** Where every part of the digit network sits in the opening scene: squares, two groups of balls, ten answers. */
export const CELL = 0.31, GX = -4, TURN = 0.16, OUT = 5.1
export const pixel = (i: number): V3 => { const x = ((i % 14) - 6.5) * CELL, y = (6.5 - Math.floor(i / 14)) * CELL; return [GX + x * Math.cos(TURN), y, -x * Math.sin(TURN)] }
const node = (X: number) => (j: number): V3 => { const c = j % 2; return [X + c * 0.6, (3.5 - Math.floor(j / 2)) * 0.6 + (c ? -0.15 : 0.15), c * 0.3] }
export const n1 = node(-0.35), n2 = node(2.35), out = (i: number): V3 => [OUT, (4.5 - i) * 0.5, 0]

/** The `top` largest contributions, weight times activation, into neuron j. */
function strongest(W: Float32Array, x: Float32Array, j: number, top: number) {
  const m = x.length; return Array.from(x, (v, i) => ({ i, v: W[j * m + i] * v })).filter((e) => e.v).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, top)
}
/** Only the lines that did most to decide the answer, followed back from the winner to the squares. The full network has 3,552. */
export function routeFor(t: MlpTrace) {
  const w = digitMlp.t, win = t.probs.indexOf(Math.max(...t.probs)), wires: Wire[] = [], on1 = new Set<number>(), on2 = new Set<number>()
  const put = (r: { i: number; v: number }[], layer: number, A: (i: number) => V3, b: V3, seen?: Set<number>) => { const M = Math.max(1e-6, ...r.map((e) => Math.abs(e.v))); for (const e of r) { wires.push({ a: A(e.i), b, v: e.v / M, layer }); seen?.add(e.i) } }
  put(strongest(w['l3.weight'].data, t.h2, win, 4), 2, n2, out(win), on2)
  for (const j of on2) put(strongest(w['l2.weight'].data, t.h1, j, 2), 1, n1, n2(j), on1)
  for (const j of on1) put(strongest(w['l1.weight'].data, t.input, j, 3), 0, pixel, n1(j))
  return { wires, on1, on2, win }
}
