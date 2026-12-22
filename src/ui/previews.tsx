import { useEffect, useRef } from 'react'
import { createNet, dataset, predict, trainEpoch } from '../engine/mlp'
import { gradient, initOpt, optStep, SURFACES } from '../engine/optim'
import { lm, PROMPTS } from '../engine/lm'
import { digitCnn, SAMPLES } from '../engine/models'
import { filter3, KERNELS } from '../engine/digits'
import { createQ, greedyPath, runEpisode, WORLDS } from '../engine/gridworld'
import { rng } from '../engine/rng'
import { compute } from '../labs/BackpropLab'
import { sampleScene } from '../labs/FilterLab'
import { C, contours, inkRgb, paint, seq, seqRgb, setup, signed, signedRgb } from './draw'

type G = CanvasRenderingContext2D
const tile = (w: number, h: number, f: (i: number) => [number, number, number]) => { const c = document.createElement('canvas'); paint(c, w, h, f); return c }
const dot = (g: G, x: number, y: number, r: number, fill: string, stroke = '#fff') => { g.fillStyle = fill; g.strokeStyle = stroke; g.lineWidth = 1.4; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke() }
/** Each thumbnail is a small real run of the lab it links to. */
const DRAW: Record<string, (g: G, w: number, h: number) => void> = {
  'neural-network'(g, w, h) {
    const d = dataset('moons', 0.12, 150); let n = createNet([2, 7, 5, 1], 'tanh', 4); for (let e = 0; e < 110; e++) n = trainEpoch(n, d, 0.35, 10, 0, e)
    const k = 90, r = Math.round((k * h) / w), sx = w / 2.6, X = (v: number) => w / 2 + v * sx * 0.92, Y = (v: number) => h / 2 - v * sx * 0.62
    g.imageSmoothingEnabled = true; g.drawImage(tile(k, r, (i) => signedRgb((predict(n, [(((i % k) + 0.5) / k * w - w / 2) / (sx * 0.92), (h / 2 - ((Math.floor(i / k) + 0.5) / r) * h) / (sx * 0.62)]) * 2 - 1) * 0.42)), 0, 0, w, h)
    d.forEach((s) => dot(g, X(s.x[0]), Y(s.x[1]), 3.2, s.y ? C.blue : C.orange))
  },
  'gradient-descent'(g, w, h) {
    const S = SURFACES[4], k = w / 4.2, X = (v: number) => w / 2 + v * k, Y = (v: number) => h / 2 + v * k * 0.8, c = 96, r = Math.round((c * h) / w)
    g.imageSmoothingQuality = 'high'; g.drawImage(tile(c, r, (i) => seqRgb(0.42 - 0.26 * Math.min(1.6, S.f((((i % c) + 0.5) / c * w - w / 2) / k, ((Math.floor(i / c) + 0.5) / r * h - h / 2) / (k * 0.8))))), 0, 0, w, h)
    contours(S.f, 3.2, Array.from({ length: 14 }, (_, i) => 0.03 + i * 0.15), 90).forEach((l, i) => { g.strokeStyle = `rgb(99 91 219 / ${0.6 - i * 0.035})`; g.beginPath(); l.forEach(([a, b, c, d]) => { g.moveTo(X(a), Y(b)); g.lineTo(X(c), Y(d)) }); g.stroke() })
    for (const [kind, lr, col] of [['momentum', 0.02, C.blue], ['sgd', 0.05, C.accent]] as const) { let s = initOpt([1.75, -1.3]); g.strokeStyle = col; g.lineWidth = w > 480 ? 3.4 : 2.4; g.beginPath(); for (let i = 0; i < 140; i++) { g.lineTo(X(s.p[0]), Y(s.p[1])); s = optStep(kind, s, gradient(S.f, s.p), lr) } g.stroke(); dot(g, X(s.p[0]), Y(s.p[1]), 5.5, col) }
  },
  backpropagation(g, w, h) {
    const c = compute({ x1: 0.8, x2: 0.3, y: 1, w: [0.5, -0.6, 0.9, 0.4, -1.1, 0.7], b: [0.1, -0.2, 0] }), P = [[0.16, 0.27], [0.16, 0.73], [0.5, 0.27], [0.5, 0.73], [0.84, 0.5]].map(([a, b]) => [a * w, b * h]), V = [0.8, 0.3, c.h1, c.h2, c.o]
    ;[[0, 2], [1, 2], [0, 3], [1, 3], [2, 4], [3, 4]].forEach(([a, b]) => { const [x1, y1] = P[a], [x2, y2] = P[b], n = Math.hypot(x2 - x1, y2 - y1), ox = (-(y2 - y1) / n) * 3.5, oy = ((x2 - x1) / n) * 3.5; for (const [s, col] of [[1, C.orange], [-1, C.blue]] as const) { g.strokeStyle = col; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x1 + ox * s, y1 + oy * s); g.lineTo(x2 + ox * s, y2 + oy * s); g.stroke() } })
    P.forEach(([x, y], i) => { dot(g, x, y, 22, '#fff', C.line2); g.fillStyle = C.text; g.font = '12.5px "Geist Mono Variable", monospace'; g.textAlign = 'center'; g.fillText(V[i].toFixed(2), x, y + 4) })
  },
  attention(g, w, h) {
    const t = lm.run(lm.split(PROMPTS[0].text)), A = t.layers[0].heads[3].weights, n = A.length, wide = w > 480, s = Math.min((h - 24) / n, w / (n + 7)), x0 = wide ? w * 0.42 : (w - s * n + 60) / 2, y0 = (h - s * n) / 2
    A.forEach((r, i) => { r.forEach((v, j) => { if (j <= i) { g.fillStyle = seq(v); g.fillRect(x0 + j * s, y0 + i * s, s - 1, s - 1); g.strokeStyle = C.line; g.strokeRect(x0 + j * s, y0 + i * s, s - 1, s - 1) } }); g.fillStyle = '#626873'; g.font = `${Math.min(13, s * 0.82)}px "Onest Variable", sans-serif`; g.textAlign = 'right'; g.fillText(t.tokens[i], x0 - 8, y0 + i * s + s * 0.75) })
  },
  transformer(g, w, h) {
    const t = lm.run(lm.split(PROMPTS[0].text)), T = t.tokens.length, L = [tile(64, T, (i) => signedRgb(t.layers[0].input[Math.floor(i / 64)][i % 64] / 0.7)), tile(T * 4, T, (i) => seqRgb(t.layers[0].heads[Math.floor((i % (T * 4)) / T)].weights[Math.floor(i / (T * 4))][i % T])), tile(128, T, (i) => signedRgb(t.layers[0].mlpHidden[Math.floor(i / 128)][i % 128] / 2)), tile(T * 4, T, (i) => seqRgb(t.layers[1].heads[Math.floor((i % (T * 4)) / T)].weights[Math.floor(i / (T * 4))][i % T])), tile(64, T, (i) => signedRgb(t.layers[1].output[Math.floor(i / 64)][i % 64] / 4))]
    const W = Math.min(w * 0.62, 300), D = 62, gap = (h - 78) / 5
    L.forEach((im, i) => { g.save(); g.transform(1, 0, -0.75, 0.55, w / 2 - W / 2 + D * 0.4, h - 52 - i * gap); g.imageSmoothingEnabled = false; g.globalAlpha = 0.94; g.fillStyle = '#fff'; g.fillRect(0, 0, W, D); g.drawImage(im, 0, 0, W, D); g.strokeStyle = '#A9AFBB'; g.strokeRect(0, 0, W, D); g.restore() })
  },
  filters(g, w, h) { const s = sampleScene(), o = filter3(s.data, s.w, s.h, KERNELS[1].k), a = tile(s.w, s.h, (i) => { const v = s.data[i] * 255; return [v, v, v] }), b = tile(s.w, s.h, (i) => signedRgb(o[i] * 1.1)), k = Math.max(w / s.w, h / s.h), x = (w - s.w * k) / 2, y = (h - s.h * k) / 2; g.drawImage(a, x, y, s.w * k, s.h * k); g.save(); g.beginPath(); g.rect(w / 2, 0, w, h); g.clip(); g.drawImage(b, x, y, s.w * k, s.h * k); g.restore(); g.fillStyle = C.accent; g.fillRect(w / 2 - 1, 0, 2, h) },
  cnn(g, w, h) { const t = digitCnn.run(SAMPLES[3][0]), m = t.stages[1].maps, M = Math.max(...m.map((a) => a.reduce((p, c) => Math.max(p, c), 0))), s = Math.min((h - 44) / 2, (w - 40) / 5.6), W = s * 1.5 + s * 4 + 32, x0 = (w - W) / 2; g.imageSmoothingEnabled = false; g.drawImage(tile(28, 28, (i) => inkRgb(SAMPLES[3][0][i])), x0, h / 2 - s * 0.65, s * 1.3, s * 1.3); m.forEach((a, i) => { const x = x0 + s * 1.5 + (i % 4) * (s + 8), y = h / 2 - s - 4 + Math.floor(i / 4) * (s + 8); g.drawImage(tile(24, 24, (j) => seqRgb(a[j] / M)), x, y, s, s); g.strokeStyle = C.line2; g.strokeRect(x, y, s, s) }) },
  'reinforcement-learning'(g, w, h) {
    const W = WORLDS[0].world, q = createQ(W), r = rng(5); for (let i = 0; i < 500; i++) runEpisode(W, q, { alpha: 0.3, gamma: 0.95, epsilon: 0.25, slip: 0 }, r)
    const s = Math.min((w - 28) / W.w, (h - 28) / W.h), x0 = (w - s * W.w) / 2, y0 = (h - s * W.h) / 2, at = (i: number) => [x0 + (i % W.w) * s + s / 2, y0 + Math.floor(i / W.w) * s + s / 2]
    W.cells.forEach((c, i) => { const [x, y] = at(i); g.fillStyle = c === 'pit' ? '#F6DCCB' : c === 'goal' ? '#DCEAFB' : signed(Math.max(...q[i]) * 0.6); g.fillRect(x - s / 2, y - s / 2, s, s); g.strokeStyle = C.line2; g.lineWidth = 1; g.strokeRect(x - s / 2, y - s / 2, s, s) })
    g.strokeStyle = C.accent; g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath(); const p = greedyPath(W, q).path; p.forEach((i) => { const [x, y] = at(i); g.lineTo(x, y) }); g.stroke(); const [x, y] = at(p[0]); dot(g, x, y, s * 0.2, C.accent)
  },
  surfaces(g, w, h) {
    const f = (x: number, y: number) => Math.sin(x) * Math.cos(y), n = 30, k = w / 9.4, P = (i: number, j: number) => { const x = -3 + (6 * i) / n, y = -3 + (6 * j) / n; return [w / 2 + (x - y) * k * 0.72, h / 2 + (x + y) * k * 0.3 - f(x, y) * k * 0.95] }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1); g.fillStyle = seq(0.08 + 0.24 * (f(-3 + (6 * i) / n, -3 + (6 * j) / n) + 1)); g.strokeStyle = 'rgb(99 91 219 / .4)'; g.lineWidth = 0.7; g.beginPath(); for (const q of [a, b, c, d]) g.lineTo(q[0], q[1]); g.closePath(); g.fill(); g.stroke() }
  },
}
export function Preview({ id }: { id: string }) {
  const cv = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = cv.current!; let done = 0
    const run = () => { const w = c.clientWidth, h = c.clientHeight; if (w && w !== done) { done = w; document.fonts.ready.then(() => DRAW[id](setup(c, w, h), w, h)) } }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); run(); ro.observe(c) } }, { rootMargin: '200px' }), ro = new ResizeObserver(run)
    io.observe(c); return () => { io.disconnect(); ro.disconnect() }
  }, [id])
  return <canvas ref={cv} aria-hidden />
}
