import { rng } from '../engine/rng'

/** Every shape is made of the same beads, so one can flow into the next. */
export const COUNT = 40000, MAX_R = 0.16
export interface Tag { t: string; p: V }
export interface Shape { pos: Float32Array; look: Uint8Array; used: number; tags: Tag[] }
export type V = [number, number, number]
export const NAVY = '#13294B', WHITE = '#FFFFFF', BLUE = '#1D6FE0', RED = '#E5482D', GOLD = '#FFC22E'
const hex = (h: string): V => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as V
const cache = new Map<string, V>(), rgb = (c: string | V) => { if (typeof c !== 'string') return c; let v = cache.get(c); if (!v) cache.set(c, (v = hex(c))); return v }
/** A colour along a list of stops. */
export const along = (stops: string[], t: number): V => { const x = Math.max(0, Math.min(0.9999, t)) * (stops.length - 1), i = Math.floor(x), a = rgb(stops[i]), b = rgb(stops[i + 1]); return [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * (x - i)) as V }
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t

export class Bag {
  p: number[] = []; c: number[] = []; tags: Tag[] = []
  /** A short name that floats at a point of the shape. */
  tag(t: string, p: V) { this.tags.push({ t, p }) }
  dot(x: number, y: number, z: number, r: number, col: string | V) { const k = rgb(col); this.p.push(x, y, z); this.c.push(k[0], k[1], k[2], Math.min(255, (r / MAX_R) * 255)) }
  ball([x, y, z]: V, R: number, s: number, col: string | V) { const n = Math.max(1, Math.round((12.6 * R * R) / (s * s) * 1.15)); for (let i = 0; i < n; i++) { const h = 1 - (2 * (i + 0.5)) / n, q = Math.sqrt(1 - h * h), a = i * 2.39996; this.dot(x + R * q * Math.cos(a), y + R * h, z + R * q * Math.sin(a), s * 0.56, col) } }
  /** A round strand along a curve. Thin ones are a single row of beads. */
  strand(at: (t: number) => V, len: number, R: number, s: number, col: string | V) {
    const n = Math.max(2, Math.round(len / s)), m = R < s * 0.75 ? 1 : Math.max(4, Math.round((6.28 * R) / s))
    for (let i = 0; i <= n; i++) { const t = i / n, c = at(t); if (m === 1) { this.dot(...c, Math.max(R, s * 0.3), col); continue }
      const a = at(Math.max(0, t - 0.01)), b = at(Math.min(1, t + 0.01)), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, r = Math.abs(d[1]) / l > 0.9 ? [1, 0, 0] : [0, 1, 0]
      let u = [d[1] * r[2] - d[2] * r[1], d[2] * r[0] - d[0] * r[2], d[0] * r[1] - d[1] * r[0]]; const q = Math.hypot(...u) || 1; u = u.map((v) => v / q); const w = [(d[1] * u[2] - d[2] * u[1]) / l, (d[2] * u[0] - d[0] * u[2]) / l, (d[0] * u[1] - d[1] * u[0]) / l]
      for (let k = 0; k < m; k++) { const g = ((k + (i % 2) / 2) / m) * 6.283, e = Math.cos(g) * R, f = Math.sin(g) * R; this.dot(c[0] + u[0] * e + w[0] * f, c[1] + u[1] * e + w[1] * f, c[2] + u[2] * e + w[2] * f, s * 0.56, col) } }
  }
  /** The outside of a block, as a neat grid. */
  block([x, y, z]: V, [w, h, d]: V, s: number, col: string | V | ((x: number, y: number, z: number) => string | V)) {
    const a = Math.max(1, Math.round(w / s)), b = Math.max(1, Math.round(h / s)), c = Math.max(1, Math.round(d / s))
    for (let i = 0; i <= a; i++) for (let j = 0; j <= b; j++) for (let k = 0; k <= c; k++) { if (i && i < a && j && j < b && k && k < c) continue; const X = x + (i / a - 0.5) * w, Y = y + (j / b - 0.5) * h, Z = z + (k / c - 0.5) * d; this.dot(X, Y, Z, s * 0.56, typeof col === 'function' ? col(X, Y, Z) : col) }
  }
}

/** Words cut out of beads. `x0` is the left edge, `y` the baseline, `em` the letter size. Returns the width. */
export function write(b: Bag, text: string, [x0, y, z]: V, em: number, s: number, deep: number, col: string | V, center = false) {
  if (typeof document === 'undefined') return 0
  const E = 100, F = `800 ${E}px "Bricolage Grotesque Variable", sans-serif`, cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true })!; g.font = F
  const w = g.measureText(text).width, left = x0 - (center ? (w / E) * em * 0.5 : 0), step = (s / em) * E; cv.width = Math.ceil(w) + 8; cv.height = E * 1.4; g.font = F; g.fillText(text, 4, E); const d = g.getImageData(0, 0, cv.width, cv.height).data
  for (let v = 0; v < cv.height; v += step) for (let u = 0; u < cv.width; u += step) if (d[(Math.floor(v) * cv.width + Math.floor(u)) * 4 + 3] > 120) for (let q = 0; q < deep; q++) b.dot(left + ((u - 4) / E) * em, y + (1 - v / E) * em, z - q * s * 1.1, s * 0.56, col)
  return (w / E) * em
}
/** Orders beads left to right, so a change sweeps across. Spare beads wait, unseen, on top of used ones. */
export function pack(b: Bag, seed: number): Shape {
  const used = b.p.length / 3, r = rng(seed), n = Math.max(1, used), src = new Uint32Array(COUNT), key = new Float32Array(COUNT)
  for (let k = 0; k < COUNT; k++) { src[k] = k < used ? k : Math.floor(r() * n); key[k] = (b.p[src[k] * 3] ?? 0) + (r() - 0.5) * 1.3 }
  const order = Array.from({ length: COUNT }, (_, k) => k).sort((p, q) => key[p] - key[q]), pos = new Float32Array(COUNT * 3), look = new Uint8Array(COUNT * 4)
  order.forEach((o, k) => { const s = src[o]; for (let j = 0; j < 3; j++) { pos[k * 3 + j] = b.p[s * 3 + j] ?? 0; look[k * 4 + j] = b.c[s * 4 + j] ?? 0 } look[k * 4 + 3] = o < used ? b.c[s * 4 + 3] : 0 })
  return { pos, look, used, tags: b.tags }
}
