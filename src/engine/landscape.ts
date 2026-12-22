import { gradient, initOpt, optStep, type Vec2 } from './optim'
/** An error surface with one deepest valley and three shallower ones. x runs from -3 to 3, y from -2 to 2. */
export const LAND = { rx: 3, ry: 2, best: [1.2, -0.33] as Vec2, steps: 90 }
const BUMPS: [number, number, number, number][] = [[1.25, -0.35, -1.15, 0.62], [-1.5, 0.55, -0.72, 0.56], [-0.45, -1.15, -0.55, 0.45], [2.25, 1.15, -0.42, 0.42], [-0.15, 0.4, 0.5, 0.5], [-2.35, -0.85, 0.42, 0.55], [1.15, 1.15, 0.3, 0.42], [0.45, -1.7, 0.22, 0.4], [2.6, -1.1, 0.24, 0.45]]
export const height = (x: number, y: number) => BUMPS.reduce((s, [a, b, h, w]) => s + h * Math.exp(-((x - a) ** 2 + (y - b) ** 2) / (w * w)), 0.045 * (x * x + 1.5 * y * y))
/** Height and both slopes from one pass over the bumps, for building the mesh quickly. */
export function lay(x: number, y: number, out: [number, number, number]) {
  let h = 0.045 * (x * x + 1.5 * y * y), a = 0.09 * x, b = 0.135 * y
  for (const q of BUMPS) { const dx = x - q[0], dy = y - q[1], w = q[3] * q[3], e = q[2] * Math.exp(-(dx * dx + dy * dy) / w); h += e; a -= (2 * dx * e) / w; b -= (2 * dy * e) / w }
  out[0] = h; out[1] = a; out[2] = b
}
export const slope = (p: Vec2) => gradient(height, p)
export type End = 'best' | 'stuck' | 'short' | 'lost'
export const STEPS = { small: 0.008, good: 0.1, large: 0.5 }
/** Plain gradient descent from one starting point, keeping every step. */
export function descend(from: Vec2, lr: number): { path: Vec2[]; end: End } {
  let s = initOpt(from); const path: Vec2[] = [from]
  for (let i = 0; i < LAND.steps; i++) {
    const g = slope(s.p); if (Math.hypot(...g) < 0.012) break
    s = optStep('sgd', s, g, lr); path.push(s.p); if (Math.abs(s.p[0]) > LAND.rx || Math.abs(s.p[1]) > LAND.ry) return { path, end: 'lost' }
  }
  if (Math.hypot(...slope(s.p)) >= 0.012) return { path, end: 'short' }
  return { path, end: Math.hypot(s.p[0] - LAND.best[0], s.p[1] - LAND.best[1]) < 0.3 ? 'best' : 'stuck' }
}
