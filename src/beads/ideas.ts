import W from '../models/worlds.json'
import SP from '../models/spiral.json'
import { LAYOUT } from '../content/layout'
import { CONCEPTS, GROUPS, type Group } from '../content/concepts'
import { AFTER, LESSONS } from '../content/order'
import { digitCnn, SAMPLES } from '../engine/models'
import { backward, dataset, forward, type Net } from '../engine/mlp'
import { ACTIONS } from '../engine/gridworld'
import { lm, PROMPTS } from '../engine/lm'
import { rng } from '../engine/rng'
import { along, Bag, BLUE, GOLD, lerp, NAVY, RED, WHITE, write, type V } from './bag'

const ORANGE = '#F2701D', GREEN = '#0E8C7F'
/** Blue for numbers above zero, orange for those below. Deeper means further from it. */
const sign = (v: number) => (v >= 0 ? along(['#E3EEFF', '#5C9BF5', BLUE, '#0B3C94'], v) : along(['#FFEBD9', '#FFA25C', ORANGE, '#A83A05'], -v))
const line = (A: V, B: V) => (t: number): V => [lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)]
const dist = (A: V, B: V) => Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2])

/** What a trained three-neuron network answers for every possible input, as height, with the points it was asked about. */
export const RING = W.fold as unknown as Net, RINGS = dataset('circles', 0.1, 220)
export function ring(b: Bag) {
  const n = 162, k = 2.75, R = 1.28, f = (x: number, y: number) => forward(RING, [x, y]).a.at(-1)![0], H = (v: number) => (v - 0.5) * 2.5
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i / (n - 1) - 0.5) * 2 * R, y = (j / (n - 1) - 0.5) * 2 * R, v = f(x, y); b.dot(x * k, H(v), y * k, 0.029, Math.abs(v - 0.5) < 0.045 ? WHITE : along([NAVY, '#1B55B5', '#4C9AF5', '#FFB23E', GOLD], v)) }
  for (const s of RINGS) b.ball([s.x[0] * k, H(f(s.x[0], s.x[1])) + 0.12, s.x[1] * k], 0.082, 0.052, s.y > 0.5 ? '#C2242C' : WHITE)
}
/** Plain gradient descent from many places on the rippled bowl used in the lesson. */
export const BOWL = (x: number, y: number) => 0.2 * (x * x + y * y) - 0.2 * (Math.cos(5 * x) + Math.cos(5 * y))
export function trails(count = 44) { const r = rng(12); return Array.from({ length: count }, () => { let x = (r() * 2 - 1) * 1.9, y = (r() * 2 - 1) * 1.9; const p: [number, number][] = [[x, y]]; for (let s = 0; s < 64; s++) { x -= 0.05 * (0.4 * x + Math.sin(5 * x)); y -= 0.05 * (0.4 * y + Math.sin(5 * y)); p.push([x, y]) } return { p, home: Math.hypot(x, y) < 0.25 } }) }
export function bowl(b: Bag) {
  const n = 158, k = 1.85, H = (x: number, y: number) => BOWL(x, y) * 1.75 - 0.75
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i / (n - 1) - 0.5) * 3.9, y = (j / (n - 1) - 0.5) * 3.9, h = H(x, y); b.dot(x * k, h, y * k, 0.029, along(['#0B2F7A', '#1D6FE0', '#7FBBFF', '#E4F1FF', WHITE], (h + 1.4) / 3.2)) }
  for (const { p, home } of trails()) {
    // Evenly spaced along the ground covered, since early steps are long and late ones are tiny.
    const c = home ? GOLD : ORANGE, far = [0]; for (let i = 1; i < p.length; i++) far.push(far[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]))
    const all = far[far.length - 1], at = (t: number): V => { const d = t * all; let i = 0; while (i < p.length - 2 && far[i + 1] < d) i++; const q = Math.min(1, (d - far[i]) / (far[i + 1] - far[i] || 1)), x = lerp(p[i][0], p[i + 1][0], q), y = lerp(p[i][1], p[i + 1][1], q); return [x * k, H(x, y) + 0.09, y * k] }
    b.strand(at, all * k * 1.8, 0.05, 0.056, c); b.ball(at(1), 0.13, 0.05, c); b.ball(at(0), 0.08, 0.045, WHITE)
  }
}
/** The nine-number network from the backpropagation lab, after one backward pass. */
export const NINE: { net: Net; x: number[]; y: number } = { net: { sizes: [2, 2, 1], activation: 'sigmoid', weights: [[[0.5, -0.6], [0.9, 0.4]], [[-1.1, 0.7]]], biases: [[0.1, -0.2], [0]] } as unknown as Net, x: [0.8, 0.3], y: 1 }
/** The lab measures the error as half the squared distance, so its gradients carry one more factor than the network code's. */
export function blames() { const { net, x, y } = NINE, t = forward(net, x), g = backward(net, t, y), o = t.a[2][0], k = o * (1 - o); return { o, w: g.weights.map((m) => m.map((r) => r.map((v) => v * k))) } }
export function blame(b: Bag) {
  const { w } = blames(), at: V[][] = [[[-3.6, 1.7, 0.7], [-3.6, -1.7, -0.7]], [[0, 1.7, -0.7], [0, -1.7, 0.7]], [[3.6, 0, 0]]], top = Math.max(...w.flat(2).map(Math.abs)); let q = 0
  at.flat().forEach((c, i) => b.ball(c, i === 4 ? 0.98 : 0.78, 0.082, i === 4 ? RED : i < 2 ? NAVY : WHITE))
  w.forEach((m, l) => m.forEach((row, j) => row.forEach((v, i) => { q++; const A = at[l][i], B = at[l + 1][j], d = dist(A, B), p = line(A, B), s = Math.abs(v) / top; b.strand((t) => p(lerp(0.16, 0.84, t)), d * 0.7, 0.05 + 0.24 * s, 0.075, v < 0 ? BLUE : ORANGE); const m = p(l || j === i ? 0.5 : 0.36), out = l ? (i ? -1 : 1) : j ? -1 : 1; b.tag(`w${q}  ${v < 0 ? '\u2212' : ''}${Math.abs(v).toFixed(3)}`, [m[0] + (l || j === i ? 0 : 0.95), m[1] + (l || j === i ? (0.42 + 0.3 * s) * out : 0.1 * out), m[2]]) })))
}
/** One 3 by 3 filter over a handwritten digit: right column minus left. */
export function edges(img: Float32Array) { const n = 28, o = new Float32Array(26 * 26); for (let y = 0; y < 26; y++) for (let x = 0; x < 26; x++) for (let k = 0; k < 3; k++) o[y * 26 + x] += img[(y + k) * n + x + 2] - img[(y + k) * n + x]; return o }
export function slide(b: Bag) {
  const D = SAMPLES[2][0], E = edges(D), s = 0.128, cy = 0.1; let best = 0; E.forEach((v, i) => { if (v > E[best]) best = i }); const wx = best % 26, wy = Math.floor(best / 26)
  const pane = (m: Float32Array, n: number, cx: number, cz: number, color: (v: number) => V | string, top: number) => { for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = m[j * n + i] / top, d = Math.round(Math.abs(v) * 7); for (let q = 0; q <= d; q++) for (const [u, w] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { if (q < d && q % 2) continue; b.dot(cx + (i - (n - 1) / 2) * s + u * s * 0.25, cy - (j - (n - 1) / 2) * s + w * s * 0.25, cz + q * s * 0.55, d ? s * 0.29 : s * 0.13, d ? color(v) : WHITE) } } }
  pane(D, 28, -2.35, 0.6, (v) => along(['#8FD9BE', GREEN, NAVY], v), 1); pane(E, 26, 2.45, -0.9, sign, Math.max(...E.map(Math.abs)))
  const at = (i: number, j: number): V => [-2.35 + (i - 13.5) * s, cy - (j - 13.5) * s, 1.55], to: V = [2.45 + (wx - 12.5) * s, cy - (wy - 12.5) * s, -0.35]
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) b.block(at(wx + i, wy + j), [s * 0.86, s * 0.86, 0.2], 0.05, i === 0 ? ORANGE : i === 2 ? BLUE : WHITE)
  for (const [i, j] of [[0, 0], [2, 0], [0, 2], [2, 2]]) { const A = at(wx + i, wy + j); b.strand(line(A, to), dist(A, to), 0.03, 0.05, GOLD) } b.ball(to, 0.12, 0.05, GOLD)
}
/** Every earlier word the network looks at while it finishes a sentence, and the word it picks. */
export const ASK = PROMPTS[4].text
export function words(b: Bag) {
  const t = lm.run(lm.split(ASK)), list = t.tokens.slice(1), em = 0.94, gap = 0.24, s = 0.041, y = -1.75, answer = lm.next(t)[0].word, tone = [NAVY, GOLD, GREEN, RED, BLUE, WHITE, '#6B2A8C', ORANGE]
  const probe = new Bag(), ws = list.map((w) => write(probe, w, [0, 0, 0], em, 0.4, 1, WHITE) || w.length * 0.5 * em), total = ws.reduce((a, v) => a + v, 0) + gap * (ws.length - 1); let x = -total / 2
  const mid = list.map((w, i) => { write(b, w, [x, y, 0.4], em, s, 4, w === 'japan' ? GOLD : WHITE); const m = x + ws[i] / 2; x += ws[i] + gap; return m })
  write(b, answer, [0, 1.75, 0.5], 1.75, 0.056, 4, GOLD, true)
  t.layers.forEach((l, L) => l.heads.forEach((h, H) => h.weights.forEach((r, i) => r.forEach((w, j) => { if (!i || !j || i === j || w < 0.14) return; const A = mid[i - 1], B = mid[j - 1], d = Math.abs(A - B); b.strand((q) => { const e = Math.sin(q * Math.PI); return [lerp(A, B, q), y + 0.95 + e * (0.42 + d * 0.3), 0.2 - e * (0.5 + (L * 4 + H) * 0.24)] }, d * 1.35 + 0.6, 0.02 + 0.09 * w * w, 0.056, tone[L * 4 + H]) }))))
}
const cell = 0.42, floor = (V: number[], y0: number, b: Bag, high: number) => W.map.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '#') return; const v = ch === 'G' ? 1 : ch === 'x' ? 0 : Math.max(0, V[y * 16 + x]), s = 0.092, H = Math.round((v * high) / s), X = (x - 7.5) * cell, Z = (y - 4.5) * cell; for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) for (let j = H; j >= Math.max(0, i % 3 && k % 3 ? H : 0); j--) b.dot(X + (i / 3 - 0.5) * cell * 0.82, y0 + j * s, Z + (k / 3 - 0.5) * cell * 0.82, 0.05, ch === 'x' ? RED : ch === 'G' ? GOLD : along(['#4B2A63', '#B0457A', '#FF8A4C', GOLD, WHITE], v)) }))
/** The same maze after more and more tries. Height is the reward the agent expects from each square. */
export const FLOORS = [2, 3, 5]
export function floors(b: Bag) { FLOORS.forEach((k, i) => { const y = -2.5 + i * 2.05; floor(W.values[k], y, b, 0.95); b.tag(`${W.marks[k].toLocaleString('en-US')} tries`, [-3.9, y + 0.3, 2.2]) }) }
/** The formula the surfaces lab opens with, one point on it, the plane that touches it there and the steepest way up. */
export const POINT: [number, number] = [0.55, 0.85], SLOPE = (x: number, y: number): [number, number] => [Math.cos(x) * Math.cos(y), -Math.sin(x) * Math.sin(y)]
export function wave(b: Bag) {
  const n = 178, k = 1.12, H = (x: number, y: number) => Math.sin(x) * Math.cos(y), up = 1.25, [px, py] = POINT, [gx, gy] = SLOPE(px, py), P: V = [px * k, H(px, py) * up, py * k]
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i / (n - 1) - 0.5) * 7.4, y = (j / (n - 1) - 0.5) * 7.4, h = H(x, y), l = Math.abs(((h * 4 + 8) % 1) - 0.5) > 0.44; b.dot(x * k, h * up, y * k, 0.029, l ? WHITE : along(['#0C2C66', '#1766C9', '#35B3C9', '#B9E86B', GOLD], (h + 1) / 2)) }
  for (let j = 0; j < 27; j++) for (let i = 0; i < 27; i++) { const u = (i - 13) * 0.07, v = (j - 13) * 0.07; b.dot(P[0] + u, P[1] + 0.05 + ((gx * u + gy * v) / k) * up, P[2] + v, 0.036, '#FF8A4C') }
  const g = Math.hypot(gx, gy), L = 1.5, tip: V = [P[0] + (gx / g) * L, P[1] + 0.12 + ((g * L) / k) * up, P[2] + (gy / g) * L], from: V = [P[0], P[1] + 0.12, P[2]]; b.ball(from, 0.17, 0.05, WHITE); b.strand(line(from, tip), dist(from, tip), 0.055, 0.045, RED); b.ball(tip, 0.13, 0.045, RED)
}
/** Every neuron of a trained network, drawn as what it answers for each place on the input plane. */
export const DEEP = SP as unknown as Net
export function tiles(b: Bag) {
  const n = 25, R = 1, runs = Array.from({ length: n * n }, (_, q) => forward(DEEP, [((q % n) / (n - 1) - 0.5) * 2 * R, (0.5 - Math.floor(q / n) / (n - 1)) * 2 * R]).a), s = 0.0355, xs = [-4.05, -2.3, 0, 2.3, 4]
  const at = DEEP.sizes.map((m, l) => Array.from({ length: m }, (_, i): V => (m === 12 ? [xs[l] + ((i % 2) - 0.5) * 0.98, 2.4 - Math.floor(i / 2) * 0.98, ((i % 2) - 0.5) * 0.5] : [xs[l], m === 2 ? 0.7 - i * 1.4 : 0, 0])))
  DEEP.weights.forEach((m, l) => { const all = m.flatMap((r, j) => r.map((v, i) => ({ v, i, j }))).sort((p, q) => Math.abs(q.v) - Math.abs(p.v)).slice(0, l === 3 ? 12 : 15), top = Math.abs(all[0].v); for (const { v, i, j } of all) { const A = at[l][i], B = at[l + 1][j], a: V = [A[0], A[1], A[2] - 0.12], z: V = [B[0], B[1], B[2] - 0.12]; b.strand(line(a, z), dist(a, z), 0.012 + (0.034 * Math.abs(v)) / top, 0.062, v > 0 ? BLUE : ORANGE) } })
  at.forEach((layer, l) => layer.forEach(([x, y, z], k) => { const big = l === 4 ? 1.5 : 1; runs.forEach((a, q) => { const v = l === 4 ? a[l][k] * 2 - 1 : l ? a[l][k] : a[0][k] / R; b.dot(x + ((q % n) - (n - 1) / 2) * s * big, y - (Math.floor(q / n) - (n - 1) / 2) * s * big, z + Math.abs(v) * 0.09, s * 0.6 * big, sign(v)) }) }))
}
/** Thirty handwritten digits, kept back from training, on a curved wall. */
export function readAll() { return SAMPLES.flatMap((l, y) => l.map((x) => { const p = digitCnn.run(x).probs; return p.indexOf(Math.max(...p)) === y })) }
export function wall(b: Bag) {
  const ok = readAll(), s = 0.0535, R = 3.55, tone = [NAVY, RED, GOLD, BLUE, WHITE, GREEN, ORANGE, '#7B2D8E', '#0B5568', '#D83A6A']
  for (let d = 0; d < 10; d++) for (let r = 0; r < 3; r++) { const D = SAMPLES[(d * 3 + r * 4) % 10][r], k = ((d * 3 + r * 4) % 10) * 3 + r, a0 = (d / 10) * 6.283 + r * 0.21, cy = 1.75 - r * 1.75; for (let j = 2; j < 26; j++) for (let i = 2; i < 26; i++) { const v = D[j * 28 + i]; if (v < 0.25) continue; const a = a0 - ((i - 13.5) * s) / R * 1.1, y = cy - (j - 13.5) * s * 1.1, deep = Math.round(1 + v * 4); for (let q = 0; q < deep; q++) b.dot(Math.sin(a) * (R + q * s), y, Math.cos(a) * (R + q * s), s * 0.6, ok[k] ? tone[(d * 3 + r * 4) % 10] : '#888888') } }
}
/** The numbers a small transformer carries for each word: as they enter, and after each of its two layers. */
export function sheets(b: Bag) {
  const t = lm.run(lm.split(ASK)), rows = [t.layers[0].input, t.layers[0].output, t.layers[1].output], c = 0.122, n = t.tokens.length, d = t.layers[0].input[0].length, zs = 0.62
  rows.forEach((m, k) => { const y = -2 + k * 2, top = Math.max(...m.flatMap((r) => [...r].map(Math.abs))); m.forEach((r, i) => r.forEach((v, j) => { const q = v / top, h = Math.round(Math.abs(q) * 7), X = (j - (d - 1) / 2) * c, Z = (i - (n - 1) / 2) * zs; for (let e = 0; e <= h; e++) for (const u of [-1, 0, 1]) for (const w of [-0.5, 0.5]) b.dot(X + w * 0.056, y + e * 0.075, Z + u * 0.15, 0.034, sign(Math.max(-1, Math.min(1, q * 1.7)))) }))
    if (k === 2) return; const L = t.layers[k]; L.heads.forEach((h, H) => h.weights.forEach((r, i) => r.forEach((w, j) => { if (w < 0.3) return; const X = (H - 1.5) * 1.9, A: V = [X, y + 0.1, (j - (n - 1) / 2) * zs], B: V = [X, y + 2, (i - (n - 1) / 2) * zs]; b.strand(line(A, B), 2.4, 0.018 + 0.05 * w, 0.06, [NAVY, GOLD, RED, GREEN][H]) }))) ; b.tag(`Layer ${k + 1}`, [-4.25, y + 1, 1.6]) })
}
/** The maze as a small city. Arrows are the best move the agent knows, and gold is the way it takes. */
export function maze(b: Bag) {
  const c = 0.55, y0 = -1.1, at = (i: number, up = 0): V => [((i % 16) - 7.5) * c, y0 + up, (Math.floor(i / 16) - 4.5) * c], road = new Set(W.route)
  W.map.forEach((row, y) => [...row].forEach((ch, x) => { const i = y * 16 + x, p = at(i); if (ch === '#') { b.block([p[0], y0 + 0.42, p[2]], [c * 0.86, 0.95, c * 0.86], 0.092, (_, Y) => along([NAVY, '#1D5FC4', '#A9D2FF'], (Y - y0) / 0.95)); return }
    for (let j = 0; j < 7; j++) for (let k = 0; k < 7; k++) b.dot(p[0] + (j / 6 - 0.5) * c * 0.9, y0 - 0.07, p[2] + (k / 6 - 0.5) * c * 0.9, 0.044, ch === 'x' ? RED : ch === 'G' ? GOLD : WHITE)
    if (ch === 'x' || ch === 'G' || road.has(i)) return; const a = ACTIONS[W.best[i]]; for (let k = -3; k <= 3; k++) b.dot(p[0] + a.dx * k * 0.045, y0 + 0.03, p[2] + a.dy * k * 0.045, 0.028, GREEN); for (const w of [-1, 1]) for (let k = 1; k < 4; k++) b.dot(p[0] + a.dx * (0.135 - k * 0.036) + a.dy * w * k * 0.036, y0 + 0.03, p[2] + a.dy * (0.135 - k * 0.036) + a.dx * w * k * 0.036, 0.028, GREEN) }))
  for (let q = 0; q + 1 < W.route.length; q++) { const A = at(W.route[q], 0.12), B = at(W.route[q + 1], 0.12); b.strand(line(A, B), c, 0.085, 0.05, GOLD) }
  b.ball(at(W.route[0], 0.34), 0.3, 0.06, RED); const g = at(W.route.at(-1)!); b.block([g[0], y0 + 0.85, g[2]], [0.13, 1.7, 0.13], 0.06, WHITE); b.block([g[0] + 0.36, y0 + 1.45, g[2]], [0.6, 0.42, 0.07], 0.055, GOLD); b.tag('Start', at(W.route[0], 1.05)); b.tag('Goal', at(W.route.at(-1)!, 2.1))
}
export const TONE: Record<Group, string> = { Foundations: GOLD, Learning: BLUE, Vision: GREEN, Language: '#D83A6A', Decisions: ORANGE }
/** All the ideas on the site and what each one needs. A chosen group is drawn large and named. */
export function map(only?: Group) {
  return (b: Bag) => { const at = (id: string): V => { const [x, y, z] = LAYOUT.get(id)!; return [x * 0.64, y * 0.86, z * 1.5] }
    for (const c of CONCEPTS) { const on = !only || c.group === only; b.ball(at(c.id), on ? (only ? 0.36 : 0.27) : 0.15, on ? 0.058 : 0.052, on ? TONE[c.group] : WHITE); for (const n of c.needs) { const A = at(n), B = at(c.id), d = dist(A, B); b.strand((t) => { const p = line(A, B)(t); p[2] += Math.sin(t * Math.PI) * 0.35; return p }, d, only && on ? 0.05 : 0.026, 0.06, on ? TONE[c.group] : WHITE) } if (only && on) { const p = at(c.id); b.tag(c.name, [p[0], p[1] + 0.56, p[2]]) } } }
}
/** The sentence above without its letters, for the small model. */
function arcs(b: Bag) { const t = lm.run(lm.split(ASK)), n = t.tokens.length - 1, at = (i: number) => (i - (n - 1) / 2) * 1.05, tone = [NAVY, GOLD, GREEN, RED, BLUE, WHITE, '#6B2A8C', ORANGE]; for (let i = 0; i < n; i++) b.ball([at(i), 0, 0], 0.34, 0.06, i === 3 ? GOLD : WHITE); t.layers.forEach((l, L) => l.heads.forEach((h, H) => h.weights.forEach((r, i) => r.forEach((w, j) => { if (!i || !j || i === j || w < 0.2) return; const A = at(i - 1), B = at(j - 1), d = Math.abs(A - B); b.strand((q) => [lerp(A, B, q), 0.2 + Math.sin(q * Math.PI) * (0.5 + d * 0.5), ((L * 4 + H) - 3.5) * 0.12 * Math.sin(q * Math.PI)], d * 1.7 + 0.6, 0.05 + 0.08 * w, 0.056, tone[L * 4 + H]) })))) }
/** The six lessons as models on one winding path, in the order that they build on each other. */
export function path(b: Bag) {
  const make: Record<string, (b: Bag) => void> = { 'neural-networks': ring, 'gradient-descent': bowl, backpropagation: blame, 'computer-vision': slide, transformers: arcs, 'reinforcement-learning': floors }, spot = new Map<string, V>()
  LESSONS.forEach((id, i) => {
    const c: V = [i % 2 ? -1.75 : 1.75, -2.9 + i * 0.92, 1.9 - i * 0.76], m = new Bag(), turn = i % 2 ? 0.3 : -0.3; spot.set(id, c); make[id](m); const n = m.p.length / 3; let wide = 0, low = 9; for (let q = 0; q < n; q++) { wide = Math.max(wide, Math.hypot(m.p[q * 3], m.p[q * 3 + 2])); low = Math.min(low, m.p[q * 3 + 1]) }
    // Thinned by keeping one bead in each small cube, so the smaller model is still evenly covered.
    const k = 1.32 / wide; let s = 0.05, keep: number[] = []; for (;;) { const seen = new Set<number>(), g = k / s; keep = []; for (let q = 0; q < n; q++) { if (m.c[q * 4 + 3] < 30) continue; const h = Math.round(m.p[q * 3] * g) * 40000 + Math.round(m.p[q * 3 + 1] * g) * 200 + Math.round(m.p[q * 3 + 2] * g); if (!seen.has(h)) { seen.add(h); keep.push(q) } } if (keep.length < 5300) break; s *= 1.06 }
    for (const e of keep) { const g = k / s, x = Math.round(m.p[e * 3] * g) * s, y = Math.round((m.p[e * 3 + 1] - low) * g) * s, z = Math.round(m.p[e * 3 + 2] * g) * s; b.dot(c[0] + x * Math.cos(turn) + z * Math.sin(turn), c[1] + 0.1 + y, c[2] - x * Math.sin(turn) + z * Math.cos(turn), s * 0.6, [m.c[e * 4], m.c[e * 4 + 1], m.c[e * 4 + 2]]) }
    for (let r = 0; r < 18; r++) { const R = 1.42 - r * 0.082, q = Math.max(1, Math.round((6.283 * R) / 0.08)); for (let j = 0; j < q; j++) b.dot(c[0] + Math.cos((j / q) * 6.283) * R, c[1] - 0.04, c[2] + Math.sin((j / q) * 6.283) * R, 0.044, r < 2 ? GOLD : WHITE) }
  })
  for (const [to, from] of Object.entries(AFTER)) { const A = spot.get(from!)!, B = spot.get(to)!; b.strand((t) => { const p = line(A, B)(t); p[1] += -0.12 - Math.sin(t * Math.PI) * 0.35; return p }, dist(A, B) * 1.1, 0.055, 0.05, GOLD) }
}
export const MAPS = [undefined, ...GROUPS]
