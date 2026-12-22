// The loss of the site's own digit reader around its trained weights, along two random directions scaled weight row by weight row
// as in "Visualizing the loss landscape of neural nets". Writes src/models/loss.json.
// Run: npx vite build --ssr training/loss_surface.ts --outDir /tmp/loss && node /tmp/loss/loss_surface.js
import { writeFileSync } from 'node:fs'
import { digitMlp, SAMPLES } from '../src/engine/models'
import { pool2 } from '../src/engine/digits'
import { gauss, rng } from '../src/engine/rng'
import type { Tensor } from '../src/engine/tensors'
const T = digitMlp.t, names = Object.keys(T), base = Object.fromEntries(names.map((n) => [n, Float32Array.from(T[n].data)])), r = rng(5)
const data = SAMPLES.flatMap((l, y) => l.map((x) => ({ x: pool2(x, 28, 'avg'), y })))
const direction = () => Object.fromEntries(names.map((n) => {
  const t: Tensor = T[n], d = Float32Array.from(t.data, () => gauss(r)); if (t.shape.length < 2) return [n, d.fill(0)]
  const w = t.shape[1]; for (let i = 0; i < t.shape[0]; i++) { const a = d.subarray(i * w, i * w + w), b = base[n].subarray(i * w, i * w + w), k = Math.hypot(...b) / Math.hypot(...a); for (let j = 0; j < w; j++) a[j] *= k } return [n, d]
}))
const A = direction(), B = direction(), size = 61, span = 1.5, z: number[] = []
const loss = () => data.reduce((s, d) => s - Math.log(Math.max(1e-9, digitMlp.run14(d.x).probs[d.y])), 0) / data.length
for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const a = (i / (size - 1) * 2 - 1) * span, b = (j / (size - 1) * 2 - 1) * span; for (const n of names) { const w = T[n].data; for (let k = 0; k < w.length; k++) w[k] = base[n][k] + a * A[n][k] + b * B[n][k] } z.push(+loss().toFixed(3)) }
writeFileSync('src/models/loss.json', JSON.stringify({ size, span, digits: data.length, z }))
console.log(data.length, 'digits, loss', Math.min(...z), 'to', Math.max(...z), 'at the trained weights', z[(size * size - 1) / 2])
