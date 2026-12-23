import { expect, test } from 'vitest'
import W from '../models/worlds.json'
import { CONCEPTS, GROUPS } from '../content/concepts'
import { LABS } from '../content/labs'
import { LESSONS } from '../content/lessons'
import * as order from '../content/order'
import { dataset, forward } from '../engine/mlp'
import { lm } from '../engine/lm'
import { Bag, COUNT } from './bag'
import { ASK, blames, BOWL, DEEP, FLOORS, POINT, readAll, RING, RINGS, SLOPE, trails } from './ideas'
import { MAKE } from './Shared'
import { LAB_SHAPE, LESSON_SHAPE, LOOKS, WORD } from './looks'

test('every shape fits in the bead field and on the stage', () => { for (const id in LOOKS) { const b = new Bag(); MAKE[id](b); const n = b.p.length / 3; expect(n, id).toBeGreaterThan(id === 'words' ? 1500 : 7000); expect(n, id).toBeLessThanOrEqual(COUNT); expect(Math.max(...b.p.reduce((m, v, i) => { m[i % 3] = Math.max(m[i % 3], Math.abs(v)); return m }, [0, 0, 0])), id).toBeLessThan(5.2) } })
test('a lab always comes after the labs it needs', () => { LABS.forEach((l, i) => l.needs?.forEach((n) => { const k = LABS.findIndex((o) => o.id === n.id); expect(k, l.id).toBeGreaterThanOrEqual(0); expect(k, l.id).toBeLessThan(i) })) })
test('every lesson and lab has a shape and a word', () => { for (const l of LABS) { expect(LOOKS[LAB_SHAPE[l.id]]).toBeDefined(); expect(WORD[l.id]).toBeDefined() } expect(LESSONS.map((l) => l.id)).toEqual(order.LESSONS); for (const l of LESSONS) { expect(LOOKS[LESSON_SHAPE[l.id]]).toBeDefined(); expect(WORD[l.id]).toBeDefined() } })
test('ring', () => { expect(RINGS.length).toBe(220); expect(RING.sizes[1]).toBe(3); expect(RINGS.every((s) => (forward(RING, s.x).a.at(-1)![0] > 0.5) === (s.y > 0.5))).toBe(true) })
test('bowl', () => { const t = trails(); expect(t.length).toBe(44); expect(LOOKS.bowl.see).toContain('44'); const home = t.filter((q) => q.home).length; expect(home).toBeGreaterThan(2); expect(home).toBeLessThan(40); for (const { p } of t) for (let i = 1; i < p.length; i++) expect(BOWL(...p[i])).toBeLessThanOrEqual(BOWL(...p[i - 1]) + 1e-9) })
test('blame matches the backpropagation lab', () => { const { w } = blames(); expect(w[1][0][1]).toBeCloseTo(-0.088, 3); expect(Math.max(...w.flat(2).map(Math.abs))).toBe(Math.abs(w[1][0][1])); expect(w[0].every((r) => r.every((v) => v !== 0))).toBe(true); const l = LABS.find((q) => q.id === 'backpropagation')!; expect(l.answer).toContain('0.088') })
test('words', () => { const t = lm.run(lm.split(ASK)); expect(ASK).toBe('the capital of japan is'); expect(lm.next(t)[0].word).toBe('tokyo'); expect(Math.round(t.layers[0].heads[3].weights.at(-1)![4] * 100)).toBe(92) })
test('floors, maze', () => { const known = FLOORS.map((k) => W.values[k].filter((v) => v > 0.05).length); expect(known).toEqual([...known].sort((a, b) => a - b)); expect(W.marks.at(-1)).toBe(6000); expect(W.route.length - 1).toBe(21) })
test('wave, tiles, wall, sheets', () => { const h = 1e-5, [x, y] = POINT, f = (a: number, b: number) => Math.sin(a) * Math.cos(b), g = SLOPE(x, y); expect(g[0]).toBeCloseTo((f(x + h, y) - f(x - h, y)) / 2 / h, 4); expect(g[1]).toBeCloseTo((f(x, y + h) - f(x, y - h)) / 2 / h, 4); expect(DEEP.sizes.reduce((a, b) => a + b)).toBe(39); for (const seed of [7, 41]) expect(dataset('spiral', 0.02, 300, seed).every((q) => (forward(DEEP, q.x).a.at(-1)![0] > 0.5) === (q.y > 0.5))).toBe(true); expect(readAll()).toEqual(Array(30).fill(true)); const t = lm.run(lm.split(ASK)); expect(t.layers.length).toBe(2); expect(t.layers[0].input[0].length).toBe(64) })
test('the numbers of ideas in each group', () => { const n = Object.fromEntries(GROUPS.map((g) => [g, CONCEPTS.filter((c) => c.group === g)])), W2: Record<string, string> = { Foundations: 'Six', Learning: 'Ten', Vision: 'Four', Language: 'Six', Decisions: 'Four' }, V: Record<string, number> = { Four: 4, Six: 6, Ten: 10 }; for (const g of GROUPS) { expect(n[g].length, g).toBe(V[W2[g]]); expect(LOOKS[g].see).toMatch(new RegExp(W2[g], 'i')) } const own = new Set(n.Decisions.map((c) => c.id)); expect(n.Decisions.every((c) => c.needs.every((q) => own.has(q)))).toBe(true) })
