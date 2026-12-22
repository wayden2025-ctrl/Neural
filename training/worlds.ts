/** Works out the fixed numbers used by the 3D openings in src/worlds, with the same engine the labs use.
 *  Run: npx vite build --ssr training/worlds.ts --outDir <tmp> && node <tmp>/worlds.js > src/models/worlds.json */
import { accuracy, backward, bce, createNet, dataset, forward, trainEpoch } from '../src/engine/mlp'
import { createQ, greedyPath, parseWorld, runEpisode } from '../src/engine/gridworld'
import { rng } from '../src/engine/rng'
const r4 = (v: number) => +v.toFixed(4)
/* three neurons that separate two rings */
const rings = dataset('circles', 0.1, 220); let fold = createNet([2, 3, 1], 'tanh', 1), best = 0
for (let seed = 1; seed < 9 && best < 1; seed++) { let n = createNet([2, 3, 1], 'tanh', seed); for (let e = 0; e < 260; e++) n = trainEpoch(n, rings, 0.4, 10, 0.0004, e); const a = accuracy(n, rings); if (a > best) { best = a; fold = n } }
/* a deeper network, early in training, with one point it gets wrong */
const moons = dataset('moons', 0.15, 200); let deep = createNet([2, 12, 12, 12, 1], 'tanh', 5); for (let e = 0; e < 2; e++) deep = trainEpoch(deep, moons, 0.03, 20, 0, e)
const loss = (n: typeof deep, i: number) => bce(forward(n, moons[i].x).a.at(-1)![0], moons[i].y)
const at = moons.map((_, i) => i).sort((a, b) => loss(deep, b) - loss(deep, a))[6], x = moons[at].x, y = moons[at].y
/* Q-learning on a larger map, with the learned values kept at several moments */
const MAP = ['...........#....', '.S...x.....#..G.', '.....x..#..#....', '...###..#..x....', '.....#..#.......', '.x...#..####....', '.....#......#...', '...........x#...', '..#####.........', '................']
const W = parseWorld(MAP), q = createQ(W), rand = rng(4), marks = [0, 60, 160, 400, 1200, 6000], values: number[][] = []; let n = 0
for (const m of marks) { while (n < m) { runEpisode(W, q, { alpha: 0.35, gamma: 0.96, epsilon: n < 3000 ? 0.35 : 0.2, slip: 0 }, rand); n++ } values.push(q.map((v) => r4(Math.max(0, ...v)))) }
const path = greedyPath(W, q)
console.error('rings', best, 'deep', x, y, forward(deep, x).a.at(-1), loss(deep, at), 'route', path.reached, path.path.length - 1, values.map((v) => v.filter((z) => z > 0.02).length).join(' '))
const pack = (n: typeof deep) => ({ ...n, weights: n.weights.map((m) => m.map((r) => r.map(r4))), biases: n.biases.map((b) => b.map(r4)) })
console.log(JSON.stringify({ fold: pack(fold), deep: pack(deep), point: { x: x.map(r4), y }, map: MAP, marks, values, best: q.map((v) => (v.some((z) => z !== 0) ? v.indexOf(Math.max(...v)) : -1)), route: path.path }))
void backward
