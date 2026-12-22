export type Vec2 = [number, number]
export interface Surface {
  id: string; name: string; tex: string; note: string
  f: (x: number, y: number) => number
  range: number
  start: Vec2
  minima: Vec2[]
  lr: number
}
/** Coordinates are scaled so every surface lives in [-range, range]^2 with heights of order 1. */
export const SURFACES: Surface[] = [
  { id: 'bowl', name: 'Simple bowl', tex: 'f(x,y)=\\tfrac14(x^2+y^2)', note: 'One minimum, and the gradient always points straight away from it.', f: (x, y) => 0.25 * (x * x + y * y), range: 2, start: [1.6, 1.3], minima: [[0, 0]], lr: 0.2 },
  { id: 'ravine', name: 'Narrow ravine', tex: 'f(x,y)=\\tfrac{1}{20}x^2+\\tfrac12y^2', note: 'Ten times steeper in one direction than the other. Plain descent zigzags or crawls.', f: (x, y) => 0.05 * x * x + 0.5 * y * y, range: 2, start: [-1.8, 0.9], minima: [[0, 0]], lr: 0.9 },
  { id: 'saddle', name: 'Saddle', tex: 'f(x,y)=\\tfrac14x^4-\\tfrac12x^2+\\tfrac12y^2+\\tfrac14', note: 'Flat at the origin, yet not a minimum. Start with x near 0 to see progress stall.', f: (x, y) => 0.25 * x ** 4 - 0.5 * x * x + 0.5 * y * y + 0.25, range: 1.6, start: [0.02, 1.3], minima: [[-1, 0], [1, 0]], lr: 0.2 },
  { id: 'wells', name: 'Two valleys', tex: 'f(x,y)=1-0.7e^{-3\\lVert p-a\\rVert^2}-e^{-3\\lVert p-b\\rVert^2}+0.05\\lVert p\\rVert^2', note: 'A shallow valley and a deep one. Where you start decides where you finish.', f: (x, y) => 1 - 0.7 * Math.exp(-3 * ((x + 0.8) ** 2 + (y - 0.4) ** 2)) - Math.exp(-3 * ((x - 0.8) ** 2 + (y + 0.4) ** 2)) + 0.05 * (x * x + y * y), range: 1.7, start: [-1.3, 1.1], minima: [[0.79, -0.39], [-0.77, 0.39]], lr: 0.15 },
  { id: 'ripples', name: 'Rippled bowl', tex: 'f(x,y)=\\tfrac15(x^2+y^2)-\\tfrac15(\\cos 5x+\\cos 5y)+\\tfrac25', note: 'Many local minima. Momentum can carry the point across small ridges.', f: (x, y) => 0.2 * (x * x + y * y) - 0.2 * (Math.cos(5 * x) + Math.cos(5 * y)) + 0.4, range: 2, start: [1.75, -1.6], minima: [[0, 0]], lr: 0.05 },
]
export function gradient(f: (x: number, y: number) => number, [x, y]: Vec2, h = 1e-4): Vec2 {
  return [(f(x + h, y) - f(x - h, y)) / (2 * h), (f(x, y + h) - f(x, y - h)) / (2 * h)]
}

export type OptimizerName = 'sgd' | 'momentum' | 'rmsprop' | 'adam'
export const OPTIMIZERS: Record<OptimizerName, { name: string; tex: string; note: string }> = {
  sgd: { name: 'Gradient descent', tex: '\\theta\\leftarrow\\theta-\\eta\\,g', note: 'Step directly downhill, in proportion to the slope.' },
  momentum: { name: 'Momentum', tex: 'v\\leftarrow\\beta v+g,\\quad\\theta\\leftarrow\\theta-\\eta\\,v', note: 'Keep some of the previous velocity, so consistent directions build up speed.' },
  rmsprop: { name: 'RMSProp', tex: 's\\leftarrow\\rho s+(1-\\rho)g^2,\\quad\\theta\\leftarrow\\theta-\\eta\\,\\frac{g}{\\sqrt{s}+\\epsilon}', note: 'Divide each coordinate by its recent gradient size, evening out steep and flat directions.' },
  adam: { name: 'Adam', tex: '\\theta\\leftarrow\\theta-\\eta\\,\\frac{\\hat m}{\\sqrt{\\hat v}+\\epsilon}', note: 'Momentum and per-coordinate scaling together, with a correction for the first few steps.' },
}
export interface OptState { p: Vec2; m: Vec2; v: Vec2; t: number }
export const initOpt = (p: Vec2): OptState => ({ p, m: [0, 0], v: [0, 0], t: 0 })

export function optStep(kind: OptimizerName, s: OptState, g: Vec2, lr: number, beta = 0.9): OptState {
  const t = s.t + 1, p: Vec2 = [...s.p], m: Vec2 = [...s.m], v: Vec2 = [...s.v], eps = 1e-8
  for (const i of [0, 1] as const) {
    if (kind === 'sgd') p[i] -= lr * g[i]
    else if (kind === 'momentum') { m[i] = beta * m[i] + g[i]; p[i] -= lr * m[i] }
    else if (kind === 'rmsprop') { v[i] = beta * v[i] + (1 - beta) * g[i] ** 2; p[i] -= (lr * g[i]) / (Math.sqrt(v[i]) + eps) }
    else {
      m[i] = beta * m[i] + (1 - beta) * g[i]
      v[i] = 0.999 * v[i] + 0.001 * g[i] ** 2
      p[i] -= (lr * (m[i] / (1 - beta ** t))) / (Math.sqrt(v[i] / (1 - 0.999 ** t)) + eps)
    }
  }
  return { p, m, v, t }
}
