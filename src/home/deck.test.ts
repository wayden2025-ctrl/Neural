import { describe, expect, it } from 'vitest'
import { pose, step } from './deck'

const T = { w: 1280, h: 600 }
describe('the lesson deck', () => {
  it('rests on each card', () => { expect(step(0.1)).toBe(0); expect(step(2.9)).toBe(3); expect(step(5)).toBe(5) })
  it('moves every card without a jump', () => {
    for (let d = -5; d < 5; d += 0.01) {
      const a = pose(d, 6, T), b = pose(d + 0.01, 6, T)
      for (const k of ['x', 'y', 's', 'r'] as const) expect(Math.abs(a[k] - b[k]), `${k} at ${d}`).toBeLessThan(k === 's' ? 0.02 : 16)
    }
  })
  it('opens only the front card', () => { expect(pose(0, 6, T)).toMatchObject({ s: 1, tucked: 0 }); expect(pose(2, 6, T).tucked).toBe(1); expect(pose(-2, 6, T).tucked).toBe(1) })
})
