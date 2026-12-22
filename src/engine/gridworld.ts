import type { Rng } from './rng'

export type Cell = 'empty' | 'wall' | 'pit' | 'goal' | 'start'
export interface World { w: number; h: number; cells: Cell[] }
export const ACTIONS = [{ dx: 0, dy: -1, name: 'up' }, { dx: 1, dy: 0, name: 'right' }, { dx: 0, dy: 1, name: 'down' }, { dx: -1, dy: 0, name: 'left' }]
export const STEP_REWARD = -0.02, MAX_STEPS = 120

export function parseWorld(rows: string[]): World {
  const m: Record<string, Cell> = { '.': 'empty', '#': 'wall', x: 'pit', G: 'goal', S: 'start' }
  return { w: rows[0].length, h: rows.length, cells: rows.flatMap((r) => [...r].map((c) => m[c])) }
}
export const WORLDS: { id: string; name: string; world: World }[] = [
  { id: 'cliff', name: 'Cliff walk', world: parseWorld(['........', '........', '........', '........', '........', 'SxxxxxxG']) },
  { id: 'rooms', name: 'Two rooms', world: parseWorld(['S...#...', '....#...', '........', '....#.x.', '....#...', '....#..G']) },
  { id: 'maze', name: 'Maze', world: parseWorld(['S.#.....', '..#.##..', '.##.#G#.', '....#.#.', '.##...x.', '...x....']) },
  { id: 'open', name: 'Empty field', world: parseWorld(['........', '.S......', '........', '........', '......G.', '........']) },
]
export const startOf = (w: World) => w.cells.indexOf('start')

/** The environment. The agent only ever sees what this returns. */
export function envStep(w: World, s: number, a: number, slip: number, r: Rng): { next: number; reward: number; done: boolean } {
  const act = ACTIONS[r() < slip ? Math.floor(r() * 4) : a]
  const x = (s % w.w) + act.dx, y = Math.floor(s / w.w) + act.dy
  let next = s
  if (x >= 0 && x < w.w && y >= 0 && y < w.h && w.cells[y * w.w + x] !== 'wall') next = y * w.w + x
  const c = w.cells[next]
  return { next, reward: c === 'goal' ? 1 : c === 'pit' ? -1 : STEP_REWARD, done: c === 'goal' || c === 'pit' }
}
export type Q = number[][]
export const createQ = (w: World): Q => w.cells.map(() => [0, 0, 0, 0])
export function greedy(q: number[], r: Rng) {
  const m = Math.max(...q), best = q.flatMap((v, i) => (v === m ? [i] : []))
  return best[Math.floor(r() * best.length)]
}
export interface Params { alpha: number; gamma: number; epsilon: number; slip: number }
export interface StepInfo { s: number; a: number; next: number; reward: number; done: boolean; explored: boolean; before: number; target: number; after: number }

/** One Q-learning step. Mutates q and returns the arithmetic it used. */
export function qStep(w: World, q: Q, s: number, p: Params, r: Rng): StepInfo {
  const explored = r() < p.epsilon
  const a = explored ? Math.floor(r() * 4) : greedy(q[s], r)
  const { next, reward, done } = envStep(w, s, a, p.slip, r)
  const before = q[s][a], target = reward + (done ? 0 : p.gamma * Math.max(...q[next]))
  q[s][a] = before + p.alpha * (target - before)
  return { s, a, next, reward, done, explored, before, target, after: q[s][a] }
}
export function runEpisode(w: World, q: Q, p: Params, r: Rng) {
  let s = startOf(w), total = 0, steps = 0, reached = false
  while (steps < MAX_STEPS) {
    const i = qStep(w, q, s, p, r)
    total += i.reward; steps++; s = i.next
    if (i.done) { reached = w.cells[s] === 'goal'; break }
  }
  return { total, steps, reached }
}
/** Follow the best known action from the start with no exploration and no slipping. */
export function greedyPath(w: World, q: Q): { path: number[]; reached: boolean } {
  let s = startOf(w)
  const path = [s], seen = new Set([s])
  while (path.length < MAX_STEPS) {
    if (Math.max(...q[s]) === 0 && Math.min(...q[s]) === 0) break
    const { next, done } = envStep(w, s, q[s].indexOf(Math.max(...q[s])), 0, () => 1)
    path.push(next)
    if (done) return { path, reached: w.cells[next] === 'goal' }
    if (seen.has(next)) break
    seen.add(next); s = next
  }
  return { path, reached: false }
}
/** Is the goal reachable at all without touching a pit? */
export function solvable(w: World) {
  const st = startOf(w), seen = new Set([st]), todo = [st]
  while (todo.length) {
    const s = todo.pop()!
    for (let a = 0; a < 4; a++) {
      const { next } = envStep(w, s, a, 0, () => 1)
      if (w.cells[next] === 'goal') return true
      if (w.cells[next] !== 'pit' && !seen.has(next)) { seen.add(next); todo.push(next) }
    }
  }
  return false
}
