export const C = { text: '#17191D', text2: '#737984', line: '#E9EBEF', line2: '#D5D9E0', accent: '#635BDB', blue: '#3986E8', orange: '#D96A2B', bg2: '#F7F8FA' }
type RGB = [number, number, number]
const BLUE: RGB = [57, 134, 232], ORANGE: RGB = [217, 106, 43], ACCENT: RGB = [99, 91, 219], INK: RGB = [23, 25, 29]
const mixW = (c: RGB, t: number): RGB => [0, 1, 2].map((i) => Math.round(255 + (c[i] - 255) * t)) as RGB
const clamp = (t: number) => Math.min(1, Math.max(0, t))
/** Signed values: blue is positive, orange is negative, white is zero. t in [-1, 1]. */
export const signedRgb = (t: number): RGB => mixW(t >= 0 ? BLUE : ORANGE, clamp(Math.abs(t)))
export const seqRgb = (t: number): RGB => mixW(ACCENT, clamp(t))
export const inkRgb = (t: number): RGB => mixW(INK, clamp(t))
export const css = (c: RGB) => `rgb(${c.join(' ')})`
export const signed = (t: number) => css(signedRgb(t))
export const seq = (t: number) => css(seqRgb(t))

export function setup(cv: HTMLCanvasElement, w: number, h: number) {
  const d = Math.min(2, devicePixelRatio || 1)
  if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d) }
  const g = cv.getContext('2d')!
  g.setTransform(d, 0, 0, d, 0, 0)
  g.clearRect(0, 0, w, h)
  return g
}
/** Paint a w x h field of colours into a canvas, one pixel per cell; CSS scales it. */
export function paint(cv: HTMLCanvasElement, w: number, h: number, f: (i: number) => RGB) {
  cv.width = w; cv.height = h
  const g = cv.getContext('2d')!, im = g.createImageData(w, h)
  for (let i = 0; i < w * h; i++) { const c = f(i); im.data[i * 4] = c[0]; im.data[i * 4 + 1] = c[1]; im.data[i * 4 + 2] = c[2]; im.data[i * 4 + 3] = 255 }
  g.putImageData(im, 0, 0)
}
/** Marching-squares contour segments for f on [-r, r]^2, in data coordinates. */
export function contours(f: (x: number, y: number) => number, r: number, levels: number[], n = 64) {
  const v: number[][] = Array.from({ length: n + 1 }, (_, j) => Array.from({ length: n + 1 }, (_, i) => f(-r + (2 * r * i) / n, -r + (2 * r * j) / n)))
  const s = (2 * r) / n
  return levels.map((L) => {
    const seg: [number, number, number, number][] = []
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], p: [number, number][] = []
      for (let e = 0; e < 4; e++) {
        const [ai, aj] = c[e], [bi, bj] = c[(e + 1) % 4], a = v[aj][ai], b = v[bj][bi]
        if (a < L !== b < L) { const t = (L - a) / (b - a); p.push([-r + s * (ai + t * (bi - ai)), -r + s * (aj + t * (bj - aj))]) }
      }
      for (let k = 0; k + 1 < p.length; k += 2) seg.push([...p[k], ...p[k + 1]])
    }
    return seg
  })
}
