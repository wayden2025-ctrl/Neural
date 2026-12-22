/** The look and the one-line explanation of a shape. `turn` is the side it first shows, as [around, up]. */
export type Tones = [string, string, string]
export interface Plate { bg: Tones; fog: string; ink: string; see: string; turn: [number, number]; size: number; short: string }
/** The page behind the beads: two corner colors and the light behind the shape. */
export const wash = ([a, b, c]: Tones) => `radial-gradient(70% 90% at 70% 38%, ${c}, transparent 76%), linear-gradient(155deg, ${a}, ${b})`
/** The same colors along the very top of the page, so the edge above a scene matches it. */
export const brow = (bg: Tones) => { const [a, b, c] = bg.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))), at = (x: number) => { const d = Math.max(0, Math.min(1, ((x - 0.5) * 0.42 - 0.455) * 0.85 + 0.5)), q = [(x - 0.7) / 0.72, (1 - 0.67) / 0.95], l = 0.94 * Math.exp(-(q[0] ** 2 + q[1] ** 2) * 3.1); return `rgb(${[0, 1, 2].map((k) => { const m = a[k] + (b[k] - a[k]) * d; return Math.round(m + (c[k] - m) * l) }).join(' ')})` }; return `linear-gradient(90deg, ${[0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1].map((x) => `${at(x)} ${x * 100}%`).join(', ')})` }
/** Extra scroll at the end, so the last words can be read before the next section slides over. */
export const TAIL = 0.45
/** Section heights in screens, and how far through the shapes a scroll distance is. Shape i is fully formed at i. */
export const OPEN = 1.35, EACH = 1.55
export const place = (screens: number) => (screens < OPEN ? screens / OPEN : 1 + (screens - OPEN) / EACH)
/** How far shape i has turned into the next one. It holds still while its text is being read. */
export const blend = (f: number) => { const x = Math.max(0, Math.min(1, (f - 0.34) / 0.56)); return x }
