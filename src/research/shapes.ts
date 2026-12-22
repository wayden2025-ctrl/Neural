import W from '../models/worlds.json'
import L from '../models/loss.json'
import { digitCnn, SAMPLES } from '../engine/models'
import { backward, forward, type Net } from '../engine/mlp'
import { gradient, initOpt, optStep, SURFACES, type OptimizerName } from '../engine/optim'
import { trainBpe } from '../engine/bpe'
import { lm, PROMPTS } from '../engine/lm'
import { rng } from '../engine/rng'
import { PAPERS } from '../content/papers'
import { along, Bag, BLUE, GOLD, lerp, NAVY, pack, RED, WHITE, type Shape, type V } from '../beads/bag'
export { COUNT } from '../beads/bag'

/** The printed pages in a turning column, one per paper. */
function pages(b: Bag) {
  const s = 0.0365, w = 36, h = 47, r = rng(4), tint: Record<string, string> = { transformers: RED, 'computer-vision': '#0E8C7F', 'gradient-descent': BLUE, backpropagation: '#F08A1D', 'neural-networks': '#D83A6A', 'reinforcement-learning': '#2E9E4F' }
  PAPERS.forEach((p, k) => {
    const a = (k / PAPERS.length) * 6.283 * 1.6 + 0.5, y0 = lerp(-2.15, 2.15, k / (PAPERS.length - 1)), rad = 2.25, tilt = 0.28 * Math.sin(k * 2.1), fig = 14 + Math.floor(r() * 14), ends = Array.from({ length: 12 }, () => 0.55 + r() * 0.4), gaps = Array.from({ length: 12 }, () => [r(), r(), r()])
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const u = (i - (w - 1) / 2) * s, v = ((h - 1) / 2 - j) * s, m = i > 3 && i < w - 4, row = Math.floor((j - 10) / 3), x = (i - 4) / (w - 8), inFig = m && j >= fig && j < fig + 10
      let c = WHITE; if (m && (j === 4 || j === 5) && x < 0.84) c = NAVY; else if (m && j === 7 && x < 0.4) c = tint[p.lesson]; else if (inFig) { const f = 9 - (j - fig); c = f <= 8 * Math.abs(Math.sin(x * 5 + k)) ? tint[p.lesson] : '#E9EDF2' } else if (m && j > 9 && j < h - 4 && (j - 10) % 3 === 0 && (j < fig - 1 || j > fig + 10) && x < (row % 4 === 3 ? ends[row % 12] * 0.7 : 1) && !gaps[row % 12].some((g) => Math.abs(g - x) < 0.02)) c = '#5C6B80'
      const bend = 0.16 * (u / 0.66) ** 2 + 0.05 * Math.sin(v * 3 + k), cu = Math.cos(tilt) * u - Math.sin(tilt) * v, cv = Math.sin(tilt) * u + Math.cos(tilt) * v, R = rad + bend
      b.dot(Math.cos(a) * R + Math.sin(a) * cu, y0 + cv, Math.sin(a) * R - Math.cos(a) * cu, s * 0.66, c)
    }
  })
}
/** A network from this site, early in training. Each connection is coloured by which way its share of the error points. */
function backprop(b: Bag) {
  const N = W.deep as unknown as Net, t = forward(N, W.point.x as number[]), g = backward(N, t, W.point.y), n = N.sizes, dx = 7.6 / (n.length - 1)
  const at = n.map((m, l) => Array.from({ length: m }, (_, i): V => { const a = (i / m) * 6.283 + l * 0.4 + 0.5, R = m === 1 ? 0 : m < 4 ? 1.1 : 0.75 + m * 0.125; return [-3.8 + l * dx, R * Math.sin(a), R * Math.cos(a)] }))
  at.flat().forEach((c, i) => b.ball(c, i === at.flat().length - 1 ? 0.46 : 0.25, 0.068, i === at.flat().length - 1 ? RED : WHITE))
  g.weights.forEach((m, l) => { const top = Math.max(...m.flat().map(Math.abs)); m.forEach((row, j) => row.forEach((v, i) => { const q = Math.abs(v) / top; if (q < 0.02) return; const A = at[l][i], B = at[l + 1][j]; b.strand((s) => [lerp(A[0], B[0], s), lerp(A[1], B[1], s), lerp(A[2], B[2], s)], Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]), 0.014 + 0.045 * Math.sqrt(q), 0.075, v > 0 ? '#F2701D' : BLUE) })) })
}
/** Least-squares fit of a curve with k sigmoid neurons spread evenly over the interval. */
export const TARGET = (x: number) => 0.62 * Math.sin(3.1 * x + 0.4) + 0.42 * Math.sin(7.3 * x) * (1 - 0.3 * x)
export function fitSigmoids(k: number) {
  const slope = 3 + 2.2 * k, mid = Array.from({ length: k }, (_, i) => -1 + (2 * (i + 0.5)) / k), phi = (x: number) => [1, ...mid.map((m) => 1 / (1 + Math.exp(-slope * (x - m))))], n = k + 1, A = Array.from({ length: n }, () => new Float64Array(n + 1))
  for (let q = 0; q <= 160; q++) { const x = -1 + q / 80, f = phi(x), y = TARGET(x); for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) A[i][j] += f[i] * f[j]; A[i][n] += f[i] * y } }
  for (let i = 0; i < n; i++) A[i][i] += 1e-6
  for (let i = 0; i < n; i++) { for (let r = i + 1; r < n; r++) { const m = A[r][i] / A[i][i]; for (let c = i; c <= n; c++) A[r][c] -= m * A[i][c] } }
  const w = new Float64Array(n); for (let i = n - 1; i >= 0; i--) { let s = A[i][n]; for (let c = i + 1; c < n; c++) s -= A[i][c] * w[c]; w[i] = s / A[i][i] }
  return (x: number) => phi(x).reduce((s, f, i) => s + f * w[i], 0)
}
/** One row per network, from a single neuron at the front to 40 at the back. */
function universal(b: Bag) {
  for (let k = 1; k <= 40; k++) { const f = fitSigmoids(k), z = 3.3 - (k - 1) * 0.169, n = 640; for (let i = 0; i < n; i++) { const x = -1 + (2 * i) / (n - 1), y = f(x), e = Math.abs(y - TARGET(x)); b.dot(x * 3.7, y * 1.55, z, 0.034, along([NAVY, '#1B4F9C', '#F2701D', RED], Math.min(1, e / 0.45))) } }
}
function qlearning(b: Bag) {
  const w = 16, V = W.values.at(-1)!, c = 0.44, s = 0.0885, road = new Set(W.route)
  W.map.forEach((row, y) => [...row].forEach((ch, x) => {
    const i = y * w + x, X = (x - 7.5) * c, Z = (y - 4.5) * c, k = 4; if (ch === '#') return
    const v = ch === 'G' ? 1.08 : ch === 'x' ? 0 : Math.max(0, V[i]), H = Math.round((v * 2.5) / s)
    for (let i2 = 0; i2 <= k; i2++) for (let k2 = 0; k2 <= k; k2++) { const edge = !i2 || !k2 || i2 === k || k2 === k; for (let j = H; j >= 0; j--) { if (!edge && j < H) break; b.dot(X + (i2 / k - 0.5) * c * 0.84, -1.5 + j * s, Z + (k2 / k - 0.5) * c * 0.84, s * 0.55, ch === 'x' ? RED : ch === 'G' ? GOLD : j === H && road.has(i) ? GOLD : along(['#0B5B4C', '#17967A', '#7FE0B8', WHITE], (j * s) / 2.6)) } }
  }))
}
function lenet(b: Bag) {
  const t = digitCnn.run(SAMPLES[7][0]), D = t.stages[0].maps[0], pane = (m: Float32Array, n: number, up: number, cx: number, cy: number, cz: number, s: number, top: number, hot: string) => { for (let j = 0; j < n * up; j++) for (let i = 0; i < n * up; i++) { const v = Math.min(1, m[Math.floor(j / up) * n + Math.floor(i / up)] / top), x = cx + (i - (n * up - 1) / 2) * s, y = cy - (j - (n * up - 1) / 2) * s; if (v < 0.08) { b.dot(x, y, cz, s * 0.3, '#FFF3EE'); continue } for (let q = 0; q <= Math.round(v * 3); q++) b.dot(x, y, cz + q * s, s * 0.56, along(['#FFF3EE', hot, NAVY], v)) } }
  pane(D, 28, 2, -2.9, 0, 1.5, 0.052, 1, NAVY)
  const c1 = t.stages[1].maps, c2 = t.stages[3].maps, m1 = Math.max(...c1.map((m) => Math.max(...m))), m2 = Math.max(...c2.map((m) => Math.max(...m)))
  c1.forEach((m, k) => pane(m, 24, 1, -0.1 + ((k % 2) - 0.5) * 1.12, 1.68 - Math.floor(k / 2) * 1.12, 0, 0.044, m1, '#D2281C'))
  c2.forEach((m, k) => pane(m, 8, 1, 2.35 + ((k % 4) - 1.5) * 0.62, 0.93 - Math.floor(k / 4) * 0.62, -1.2, 0.069, m2, '#D2281C'))
  t.probs.forEach((p, k) => b.block([4.15, 1.8 - k * 0.4, -2], [0.26, 0.26, 0.26 + p * 2.6], 0.065, p > 0.5 ? GOLD : WHITE))
}
/** The sizes printed in the paper: width by width by channels for five convolution layers, then three flat layers. */
export const ALEX: [number, number][] = [[55, 96], [27, 256], [13, 384], [13, 384], [13, 256]], ALEX_FLAT = [4096, 4096, 1000]
function alexnet(b: Bag) {
  let x = -4.1
  ALEX.forEach(([n, ch], i) => { const h = n * 0.058, d = ch * 0.0037, c = along([NAVY, '#1D6FE0', '#5FB8FF'], i / 4); b.block([x + d / 2, 0, 0], [d, h, h], i ? 0.063 : 0.072, c); x += d + 0.34 })
  ALEX_FLAT.forEach((n, i) => { b.block([x + 0.1, 0, 0], [0.2, n * 0.00082, 0.2], 0.05, i === 2 ? RED : '#F2701D'); x += 0.48 })
}
/** What the game-playing network is given: the last four frames, 84 by 84 pixels each. The ball moves a little in every one. */
function dqn(b: Bag) {
  const n = 84, s = 0.0535, rows = ['#E5482D', '#F2701D', GOLD, '#2EA35A', '#1D6FE0', '#8FC4FF']
  for (let q = 0; q < 4; q++) { const bx = 34 + q * 7, by = 60 - q * 7, z = (q - 1.5) * 1.15; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const row = Math.floor((j - 14) / 4), col = Math.floor((i - 2) / 8), brick = row >= 0 && row < 6 && i > 1 && i < 82 && (j - 14) % 4 < 3 && (i - 2) % 8 < 7 && !(row > 2 && col > 5 - (row - 3) && col < 8) && !(row === 5 && col === 2), wall = j < 3 || i < 2 || i > 81, bat = j > 76 && j < 80 && i > 40 && i < 56, ball = Math.hypot(i - bx, j - by) < 2.3
    const c = wall ? '#C9D3E0' : brick ? rows[row] : bat ? WHITE : ball ? WHITE : ''; if (!c) { if (q === 0 && i % 2 && j % 2) b.dot((i - 41.5) * s, (41.5 - j) * s, z, 0.011, '#6D86A8'); continue }
    b.dot((i - 41.5) * s, (41.5 - j) * s, z, s * 0.56, c); if (ball || bat || q === 3) b.dot((i - 41.5) * s, (41.5 - j) * s, z - s, s * 0.56, c) } }
}
/** The eight 5 by 5 filters our digit reader learned by itself. Blue adds, orange subtracts, height is strength. */
function zeiler(b: Bag) {
  const T = digitCnn.t['c1.weight'], top = Math.max(...T.data.map(Math.abs)), c = 0.33, s = 0.0665
  for (let f = 0; f < 8; f++) for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const v = T.data[f * 25 + j * 5 + i] / top, h = 0.07 + Math.abs(v) * 1.15; b.block([((f % 4) - 1.5) * 2 + (i - 2) * c, h / 2 - 0.4, (Math.floor(f / 4) - 0.5) * 2.1 + (j - 2) * c], [c * 0.8, h, c * 0.8], s, v > 0 ? along(['#CFE2FF', BLUE, '#0D3F94'], Math.abs(v) * 1.2) : along(['#FFE2C9', '#F2701D', '#A83A05'], Math.abs(v) * 1.2)) }
}
export function race(kind: OptimizerName, lr: number, n: number) { const S = SURFACES[1]; let s = initOpt([-1.85, 1.25]); const out = [s.p]; for (let i = 0; i < n; i++) { s = optStep(kind, s, gradient(S.f, s.p), lr); out.push(s.p) } return out }
function adam(b: Bag) {
  const S = SURFACES[1], n = 172, m = 128, H = (x: number, y: number) => S.f(x, y) * 1.75 - 1.1, k = 1.95
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const x = (i / (n - 1) - 0.5) * 4.2, y = (j / (m - 1) - 0.5) * 3; b.dot(x * k, H(x, y), y * k, 0.029, along(['#0F4FB8', '#4C8DF2', '#B9D6FF', WHITE], (H(x, y) + 1.1) / 2.2)) }
  for (const [kind, lr, col, R] of [['sgd', 1.86, '#F2701D', 0.045], ['adam', 0.13, GOLD, 0.085]] as const) { const p = race(kind, lr, 46); for (let i = 0; i + 1 < p.length; i++) { const A = p[i], B = p[i + 1], l = Math.hypot(A[0] - B[0], A[1] - B[1]) * k; if (l > 0.01) b.strand((t) => { const x = lerp(A[0], B[0], t), y = lerp(A[1], B[1], t); return [x * k, H(x, y) + 0.11, y * k] }, l, R, 0.05, col) } b.ball([p[0][0] * k, H(...p[0]) + 0.16, p[0][1] * k], 0.17, 0.05, col); const e = p.at(-1)!; b.ball([e[0] * k, H(...e) + 0.16, e[1] * k], 0.17, 0.05, col) }
}
/** The example in the paper: four words, and the pieces ten merges leave them in. */
export const BPE = () => { const words = ['low', 'lower', 'newest', 'widest'], run = trainBpe([5, 2, 6, 3].map((n, i) => (words[i] + ' ').repeat(n)).join(''), 10), at = [0, 5, 7, 13]; return at.map((i) => run.words[i].map((t) => t.replace('_', '')).filter(Boolean)) }
function bpe(b: Bag) {
  if (typeof document === 'undefined') return
  const cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true })!, E = 100, F = `800 ${E}px "Bricolage Grotesque Variable", sans-serif`, s = 0.047, em = 1.95, tone = new Map<string, string>(), tones = [NAVY, '#F2701D', '#C2242C', GOLD, '#1D6FE0', '#0A5F55', '#6B2A1B', '#FFFFFF']
  BPE().forEach((word, row) => {
    g.font = F; const ws = word.map((t) => g.measureText(t).width), gap = 24, total = ws.reduce((a, v) => a + v, 0) + gap * (word.length - 1); let x0 = -total / 2
    word.forEach((t, k) => {
      if (!tone.has(t)) tone.set(t, tones[tone.size % tones.length]); cv.width = Math.ceil(ws[k]) + 8; cv.height = E * 1.4; g.font = F; g.fillText(t, 4, E); const d = g.getImageData(0, 0, cv.width, cv.height).data, step = (s / em) * E
      for (let y = 0; y < cv.height; y += step) for (let x = 0; x < cv.width; x += step) if (d[(Math.floor(y) * cv.width + Math.floor(x)) * 4 + 3] > 120) for (let q = 0; q < 4; q++) b.dot(((x0 + x) / E) * em, 2.55 - row * 1.5 - (y / E - 0.68) * em * 0.98 - 0.35, 0.09 - q * s * 1.15, s * 0.56, tone.get(t)!)
      x0 += ws[k] + gap
    })
  })
}
/** The 34-layer network from the paper: one plate per layer, one arch per skip connection. */
export const RES = [3, 4, 6, 3]
function resnet(b: Bag) {
  const size = [2.7, 2, 1.45, 1.05], all: { x: number; h: number; k: number }[] = []; let x = -4.3; all.push({ x, h: size[0], k: 0 }); x += 0.3
  RES.forEach((n, k) => { for (let i = 0; i < n * 2; i++) { all.push({ x, h: size[k], k }); x += i % 2 ? 0.3 : 0.22 } x += 0.08 }); all.push({ x: x + 0.12, h: 0.5, k: 3 })
  const mid = (all[0].x + all.at(-1)!.x) / 2
  all.forEach(({ x, h, k }) => { const n = Math.round(h / 0.078), c = along([NAVY, '#11624A', '#1F9A5E', WHITE], k / 3); for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) b.dot(x - mid, (i / n - 0.5) * h, (j / n - 0.5) * h, 0.04, c) })
  for (let i = 0; i < 16; i++) { const A = all[i * 2], B = all[i * 2 + 2], r = (B.x - A.x) / 2, y = Math.max(A.h, B.h) / 2 + 0.06; b.strand((t) => [A.x - mid + r - Math.cos(t * Math.PI) * r, y + Math.sin(t * Math.PI) * 0.62, 0], 1.7, 0.055, 0.045, '#F2701D') }
}
/** Real attention in this site's transformer. Words stand in a ring, and thicker strands carry more. */
function attention(b: Bag) {
  const t = lm.run(lm.split(PROMPTS[0].text)), n = t.tokens.length, R = 3.05, at = (i: number): V => { const a = (i / n) * 6.283 + 1.2; return [Math.cos(a) * R, -1.35, Math.sin(a) * R] }, tone = [NAVY, WHITE, GOLD, '#B3261E', '#0E5FA8', '#FFE3C2', '#6B1D12', '#10806F']
  for (let i = 0; i < n; i++) b.ball(at(i), 0.3, 0.06, i === n - 1 ? NAVY : WHITE)
  t.layers.forEach((l, L) => l.heads.forEach((h, H) => { for (let i = 1; i < n; i++) for (let j = 0; j < i; j++) { const w = h.weights[i][j]; if (w < 0.2) continue; const A = at(i), B = at(j), d = Math.hypot(A[0] - B[0], A[2] - B[2]), up = 0.7 + d * 0.52 + (L * 4 + H) * 0.05; b.strand((s) => { const e = 4 * s * (1 - s); return [lerp(A[0], B[0], s) * (1 - 0.12 * e), -1.2 + up * e, lerp(A[2], B[2], s) * (1 - 0.12 * e)] }, d + up * 1.3, 0.022 + 0.08 * w * w, 0.064, tone[L * 4 + H]) } }))
}
/** The error of this site's digit reader around its trained weights, measured on 30 digits. */
function landscape(b: Bag) {
  const n = 170, m = L.size, z = (x: number, y: number) => { const i = Math.min(m - 2, Math.floor(x)), j = Math.min(m - 2, Math.floor(y)), a = x - i, c = y - j; return lerp(lerp(L.z[j * m + i], L.z[j * m + i + 1], a), lerp(L.z[(j + 1) * m + i], L.z[(j + 1) * m + i + 1], a), c) }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = z((i / (n - 1)) * (m - 1), (j / (n - 1)) * (m - 1)) / 17.86, line = Math.abs(((v * 12) % 1) - 0.5) > 0.42; b.dot((i / (n - 1) - 0.5) * 7, v * 3.5 - 2, (j / (n - 1) - 0.5) * 7, 0.029, along(line ? [WHITE, WHITE] : [GOLD, '#F2701D', '#0E8C8C', '#0B5568', '#0A3550'], v)) }
}
/** The paper's law on log axes: more parameters to the right, more data to the back, and the error falls both ways. */
export const law = (N: number, D: number) => ((6.4e13 / N) ** (0.076 / 0.103) + 1.8e13 / D) ** 0.103
function scaling(b: Bag) {
  const n = 21, c = 0.33, s = 0.094, top = law(1e5, 2e7), low = law(1e9, 2e10)
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = (law(10 ** (5 + (i / (n - 1)) * 4), 10 ** (7.3 + ((n - 1 - j) / (n - 1)) * 3)) - low) / (top - low), H = Math.round((0.12 + v * 3.6) / s); for (let q = 0; q <= H; q++) for (const [a, d] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.dot((i - 10) * c + a * s * 0.52, -1.8 + q * s, (j - 10) * c + d * s * 0.52, s * 0.55, along([NAVY, '#154B93', '#E5482D', '#FF8A3D', WHITE], (q * s) / 3.75)) }
}
/** The same seven words three times round. Each word looks back to the one that followed it last time. */
function induction(b: Bag) {
  const n = 7, turns = 3, R = 2.7, at = (i: number, r = R): V => { const a = (i / n) * 6.283; return [Math.cos(a) * r, -2 + (i / n) * 1.65, Math.sin(a) * r] }, tone = [RED, GOLD, WHITE, '#1D6FE0', '#0E8C7F', '#F2701D', NAVY], N = n * turns
  b.strand((t) => at(t * (N - 1)), 17 * 3, 0.03, 0.06, '#8C3B2E'); for (let i = 0; i < N; i++) b.ball(at(i), 0.4, 0.066, tone[i % n])
  for (let i = n; i < N; i++) { const A = at(i), B = at(i - n + 1); b.strand((t) => { const e = Math.sin(t * Math.PI), k = 1 - 0.55 * e; return [lerp(A[0], B[0], t) * k, lerp(A[1], B[1], t), lerp(A[2], B[2], t) * k] }, 3.4, 0.05, 0.05, tone[(i + 1) % n]) }
}
const MAKE: [string, (b: Bag) => void][] = [['pages', pages], ['backprop', backprop], ['universal', universal], ['qlearning', qlearning], ['lenet', lenet], ['alexnet', alexnet], ['dqn', dqn], ['zeiler', zeiler], ['adam', adam], ['bpe', bpe], ['resnet', resnet], ['attention', attention], ['landscape', landscape], ['scaling', scaling], ['induction', induction]]
export const ORDER = MAKE.map(([id]) => id)
export const build = (i: number): Shape => { const b = new Bag(); MAKE[i][1](b); return pack(b, i + 1) }
