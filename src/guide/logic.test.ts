import { describe, expect, it } from 'vitest'
import { LESSONS } from '../content/lessons'
import { LABS } from '../content/labs'
import { digitCnn } from '../engine/models'
import { AIM, corners, DROP, edges, enlarge, FLAG, hill, LINE, nudge, rateOf, score, SEVEN, share, step, type Spot } from './logic'
import { GUIDES, LAB_GUIDE } from './steps'

const walk = (rate: number, n: number) => { let s: Spot = DROP; for (let i = 0; i < n; i++) s = step(s, rate); return s }
const off = (s: Spot) => Math.hypot(s[0] - FLAG[0], s[1] - FLAG[1])
describe('walkthroughs', () => {
  it('every lesson and lab has one', () => {
    for (const l of LESSONS) expect(GUIDES[l.id].steps.length, l.id).toBe(6)
    for (const l of LABS) expect(GUIDES[LAB_GUIDE[l.id].of], l.id).toBeTruthy()
  })
  it('slides stay short', () => { for (const g of Object.values(GUIDES)) for (const s of g.steps) expect(s.p.split(' ').length, s.h).toBeLessThanOrEqual(20) })
  it('the lamp switches with the sun, and with the friends pipe on a dull day', () => { expect(score(0)).toBeLessThan(LINE); expect(score(1)).toBeGreaterThan(LINE); expect(score(0.25, 0)).toBeLessThan(LINE); expect(score(0.25, 1)).toBeGreaterThan(LINE) })
  it('middle steps reach the flag, tiny ones do not, giant ones overshoot', () => { expect(off(walk(rateOf(0.5), 40))).toBeLessThan(0.3); expect(off(walk(rateOf(0), 40))).toBeGreaterThan(0.5); expect(hill(...walk(rateOf(1), 41))).toBeGreaterThan(hill(...FLAG) + 0.3) })
  it('nudging the first gear closes the gap', () => { let t = 0; for (let i = 0; i < 14; i++) t = nudge(t); expect(Math.abs(t * share(0) - AIM)).toBeLessThan(0.03) })
  it('the window finds edges and ignores blank space', () => { expect(edges(Array(49).fill(0)).every((v) => v === 0)).toBe(true); expect(edges(SEVEN).some((v) => v > 0.2)).toBe(true); expect(edges(SEVEN).some((v) => v < -0.2)).toBe(true); expect(Math.max(...corners(SEVEN))).toBe(1) })
  it('the digit reader really reads the starting picture as a 7', () => { const p = digitCnn.run(enlarge(SEVEN)).probs; expect(p.indexOf(Math.max(...p))).toBe(7); expect(p[7]).toBeGreaterThan(0.8) })
})
