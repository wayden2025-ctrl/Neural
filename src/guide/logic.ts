/** The sums behind each walkthrough scene, kept apart so they can be tested. */
export const WEIGHTS = [0.35, 0.5, 0.15], FACTS = [0.4, 1], LINE = 0.6
/** What each fact adds to the tank. `care` is the weight on friends. */
export const parts = (sun: number, care = WEIGHTS[1]) => [WEIGHTS[0] * sun, care * FACTS[0], WEIGHTS[2] * FACTS[1]]
export const score = (sun: number, care?: number) => parts(sun, care).reduce((a, b) => a + b)

export type Spot = [x: number, z: number]
/** Half the width of the landscape. */
export const LAND = 3.4, DROP: Spot = [-2.6, -2.2]
export const hill = (x: number, z: number) => 0.11 * (x - 1.2) ** 2 + 0.16 * (z - 0.6) ** 2 + 0.05 * Math.sin(1.9 * x) * Math.sin(1.7 * z)
export const tilt = (x: number, z: number): Spot => { const e = 1e-4; return [(hill(x + e, z) - hill(x - e, z)) / 2 / e, (hill(x, z + e) - hill(x, z - e)) / 2 / e] }
/** One step of gradient descent, kept on the map. */
export const step = ([x, z]: Spot, rate: number): Spot => { const [a, b] = tilt(x, z), m = LAND - 0.3, c = (v: number) => Math.max(-m, Math.min(m, v)); return [c(x - rate * a), c(z - rate * b)] }
export const FLAG: Spot = (() => { let b: Spot = [0, 0]; for (let x = -3; x <= 3; x += 0.05) for (let z = -3; z <= 3; z += 0.05) if (hill(x, z) < hill(...b)) b = [x, z]; return b })()
/** The slider covers steps from far too small to far too large. */
export const rateOf = (v: number) => 0.15 + v * v * 6.6

export const TEETH = [14, 10, 19], AIM = 1.1
/** How far the last gear turns when gear `i` turns by one. */
export const share = (i: number) => TEETH[i] / TEETH[2]
export const turnOf = (v: number) => (v - 0.5) * 6
/** One gradient step on half the squared gap, for the first gear. */
export const nudge = (turn: number, rate = 0.7) => turn + rate * (AIM - turn * share(0)) * share(0)

export const SIZE = 7, INNER = SIZE - 2
export const SEVEN = Array.from({ length: SIZE * SIZE }, (_, i) => { const x = i % SIZE, y = Math.floor(i / SIZE); return (y === 1 && x > 0 && x < 6) || (y > 1 && x === 6 - Math.min(y, 5)) ? 1 : 0 })
const scan = (f: (x: number, y: number) => number) => Array.from({ length: INNER * INNER }, (_, k) => f(k % INNER, Math.floor(k / INNER)))
/** Right column minus left column of every 3 by 3 window, from -1 to 1. */
export const edges = (p: number[]) => scan((x, y) => { let s = 0; for (let j = 0; j < 3; j++) s += p[(y + j) * SIZE + x + 2] - p[(y + j) * SIZE + x]; return s / 3 })
/** Bottom row minus top row of the same windows. */
export const levels = (p: number[]) => scan((x, y) => { let s = 0; for (let j = 0; j < 3; j++) s += p[(y + 2) * SIZE + x + j] - p[y * SIZE + x + j]; return s / 3 })
/** High only where both kinds of edge meet. */
export const corners = (p: number[]) => { const a = edges(p), b = levels(p), c = a.map((v, i) => Math.abs(v * b[i])), top = Math.max(0.05, ...c); return c.map((v) => v / top) }
/** The drawing at the size the digit reader expects. */
export const enlarge = (p: number[]) => { const out = new Float32Array(784), at = (x: number, y: number) => (x < 0 || y < 0 || x >= SIZE || y >= SIZE ? 0 : p[y * SIZE + x]); for (let i = 0; i < 784; i++) { const x = ((i % 28) - 3.5) / 3 - 0.5, y = (Math.floor(i / 28) - 3.5) / 3 - 0.5, a = Math.floor(x), b = Math.floor(y), f = x - a, g = y - b; out[i] = Math.min(1, 1.15 * ((at(a, b) * (1 - f) + at(a + 1, b) * f) * (1 - g) + (at(a, b + 1) * (1 - f) + at(a + 1, b + 1) * f) * g)) } return out }
