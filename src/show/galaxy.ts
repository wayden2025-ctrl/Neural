import file from '../models/galaxy.json'
import url from '../models/galaxy.webp'
import { digitMlp } from '../engine/models'
import { pool2 } from '../engine/digits'

/** 1,000 digits the network never trained on, laid out by training/map_digits.py from its second hidden layer. */
export const G = { n: file.label.length, pos: Float32Array.from(file.pos), label: [...file.label].map(Number), pred: [...file.pred].map(Number), sure: file.sure, url, cols: 40, rows: 25, tile: 28 }
export const RIGHT = G.label.filter((l, i) => l === G.pred[i]).length
export const GSCALE = 6.2
/** One color per digit, bright enough to glow on deep teal. */
export const TINT: [number, number, number][] = [[1, .82, .32], [1, .62, .38], [1, .45, .45], [1, .5, .72], [.86, .52, 1], [.6, .6, 1], [.42, .76, 1], [.36, .95, .96], [.42, 1, .7], [.82, 1, .46]]

export interface Atlas { img: HTMLImageElement; px: Uint8ClampedArray; h2: Float32Array[] }
/** Work in short slices: once a slice has used its time, let the page draw before going on. */
export function slices(ms = 6) { let t = performance.now(); return async () => { if (performance.now() - t < ms) return; await new Promise((r) => setTimeout(r)); t = performance.now() } }
let loading: Promise<Atlas> | null = null
export const loadAtlas = () => (loading ??= (async () => {
  const img = new Image(); img.src = url; await img.decode()
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(img, 0, 0)
  const pause = slices(), rgba = g.getImageData(0, 0, c.width, c.height).data, px = new Uint8ClampedArray(G.n * 784), h2: Float32Array[] = []
  for (let k = 0; k < G.n; k++) { if (k % 8 === 0) await pause(); const x0 = (k % G.cols) * 28, y0 = Math.floor(k / G.cols) * 28; for (let i = 0; i < 784; i++) px[k * 784 + i] = rgba[((y0 + Math.floor(i / 28)) * c.width + x0 + (i % 28)) * 4] }
  for (let k = 0; k < G.n; k++) { if (k % 8 === 0) await pause(); h2.push(digitMlp.run14(pool2(Float32Array.from(px.subarray(k * 784, k * 784 + 784), (v) => v / 255), 28, 'avg')).h2) }
  return { img, px, h2 }
})())
/** The five known digits whose hidden-layer response is closest to this one. */
export function nearest(a: Atlas, h: Float32Array, k = 5) {
  return a.h2.map((v, i) => { let d = 0; for (let j = 0; j < v.length; j++) d += (v[j] - h[j]) ** 2; return [d, i] as const }).sort((p, q) => p[0] - q[0]).slice(0, k)
}
