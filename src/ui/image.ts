/** Decode an uploaded file locally into grayscale 0..1. Nothing leaves the browser. */
export async function fileToGray(file: File, max: number): Promise<{ data: Float32Array; w: number; h: number }> {
  if (!file.type.startsWith('image/')) throw new Error('That file is not an image. Choose a PNG, JPEG, or WebP.')
  const bm = await createImageBitmap(file).catch(() => { throw new Error('This image could not be read. Try a PNG or JPEG.') })
  const k = Math.min(1, max / Math.max(bm.width, bm.height)), w = Math.max(3, Math.round(bm.width * k)), h = Math.max(3, Math.round(bm.height * k))
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h
  const g = cv.getContext('2d', { willReadFrequently: true })!
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(bm, 0, 0, w, h); bm.close()
  return { data: toGray(g.getImageData(0, 0, w, h).data), w, h }
}
export function toGray(d: Uint8ClampedArray) {
  const o = new Float32Array(d.length / 4)
  for (let i = 0; i < o.length; i++) o[i] = (0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]) / 255
  return o
}
/** Photo of a digit to white-on-black ink: invert if the border is bright, then stretch contrast. */
export function inkFromPhoto(src: Float32Array, w: number, h: number) {
  let edge = 0, n = 0
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (x < 2 || y < 2 || x >= w - 2 || y >= h - 2) { edge += src[y * w + x]; n++ }
  const bg = edge / n, d = src.map((v) => Math.abs(v - bg)), m = d.reduce((a, b) => Math.max(a, b), 0) || 1
  return d.map((v) => { const t = v / m; return t < 0.35 ? 0 : Math.min(1, (t - 0.35) / 0.35) })
}
