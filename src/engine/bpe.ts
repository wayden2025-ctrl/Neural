/** Byte-pair encoding learned from scratch on the text you give it. "_" marks the start of a word. */
export interface Merge { a: string; b: string; count: number }
export function trainBpe(text: string, steps: number): { merges: Merge[]; words: string[][] } {
  const words = (text.toLowerCase().match(/[\p{L}\p{N}']+|[^\s\p{L}\p{N}]/gu) ?? []).map((w) => ['_', ...w])
  const merges: Merge[] = []
  for (let s = 0; s < steps; s++) {
    const counts = new Map<string, number>()
    for (const w of words) for (let i = 0; i + 1 < w.length; i++) { const k = w[i] + '\u0000' + w[i + 1]; counts.set(k, (counts.get(k) ?? 0) + 1) }
    let best = '', n = 1
    for (const [k, c] of counts) if (c > n) { best = k; n = c }
    if (!best) break
    const [a, b] = best.split('\u0000')
    merges.push({ a, b, count: n })
    for (const w of words) for (let i = 0; i + 1 < w.length; i++) if (w[i] === a && w[i + 1] === b) w.splice(i, 2, a + b)
  }
  return { merges, words }
}
