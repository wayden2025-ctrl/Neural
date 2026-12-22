import type { ReactNode } from 'react'
/** One plain line drawing per lesson: ink for the parts, one colour for the idea. */
const W = 200, H = 150, r1 = (n: number) => +n.toFixed(1)
const Arrow = ({ x, y, a, c = 'hot' }: { x: number; y: number; a: number; c?: string }) => <path className={c} d="M-6-4 0 0-6 4" transform={`translate(${x} ${y}) rotate(${a})`} />

function Network() {
  const L = [[[34, 48], [34, 102]], [[100, 27], [100, 75], [100, 123]], [[166, 75]]]
  return <>{L.slice(0, 2).flatMap((l, k) => l.flatMap(([x, y], i) => L[k + 1].map(([p, q], j) => <path key={`${k}${i}${j}`} className={(k === 0 ? i === 0 && j === 1 : i === 1) ? 'hot' : 'thin'} d={`M${x} ${y}L${p} ${q}`} />)))}
    {L.flat().map(([x, y], i) => <circle key={i} className={i === 0 || i === 3 || i === 5 ? 'node-hot' : 'node-ink'} cx={x} cy={y} r="11" />)}</>
}
/** Gradient descent on f(x) = x², starting at 1.7. Each dot is one real step. */
function Downhill() {
  const X = (x: number) => 100 + x * 46, Y = (x: number) => 126 - x * x * 33, xs = [-1.7]; for (let i = 0; i < 6; i++) xs.push(xs[i] - 0.21 * 2 * xs[i])
  const curve = Array.from({ length: 49 }, (_, i) => -1.8 + i * 0.075).map((x, i) => `${i ? 'L' : 'M'}${r1(X(x))} ${r1(Y(x))}`).join('')
  return <><path className="thin" d="M16 138H184" /><path className="ink" d={curve} />
    {xs.map((x, i) => <circle key={i} className="fill-hot" cx={r1(X(x))} cy={r1(Y(x))} r="4.5" />)}</>
}
function Backward() {
  const x = [36, 100, 164]
  return <>{[0, 1].map((i) => <g key={i}><path className="ink" d={`M${x[i] + 16} 66H${x[i + 1] - 17}`} /><Arrow c="ink" x={x[i + 1] - 17} y={66} a={0} />
    <path className="back" d={`M${x[i + 1]} 90V112H${x[i]}V92`} /><Arrow c="back" x={x[i]} y={91} a={-90} /></g>)}
    {x.map((p) => <rect key={p} className="node-ink" x={p - 16} y={50} width="32" height="32" rx="4" />)}</>
}
/** A vertical-edge filter slid over a 6 by 6 picture. The small grid holds its real output. */
function Filter() {
  const P = [0, 1, 1, 0, 0, 0], img = (i: number, j: number) => (i > 0 && i < 5 ? P[j] : 0), out = (i: number, j: number) => { let s = 0; for (let a = 0; a < 3; a++) s += img(i + a, j + 2) - img(i + a, j); return s }, c = 17, d = 15
  return <>{Array.from({ length: 36 }, (_, k) => { const i = Math.floor(k / 6), j = k % 6; return <rect key={k} className={img(i, j) ? 'cell on' : 'cell'} x={12 + j * c} y={24 + i * c} width={c} height={c} /> })}
    <path className="thin" d={`M${12 + 5 * c} ${24 + c}L128 ${45 + d}M${12 + 5 * c} ${24 + 4 * c}L128 ${45 + 2 * d}`} />
    {Array.from({ length: 16 }, (_, k) => { const i = Math.floor(k / 4), j = k % 4, v = out(i, j); return <rect key={k} className="cell" style={{ fill: v ? (v > 0 ? '#3986E8' : '#EB7A3A') : '#fff', fillOpacity: v ? Math.abs(v) / 3 : 1 }} x={128 + j * d} y={45 + i * d} width={d} height={d} /> })}
    <rect className="hot" x={12 + 2 * c} y={24 + c} width={3 * c} height={3 * c} /><rect className="hot" x={128 + 2 * d} y={45 + d} width={d} height={d} /></>
}
function Attend() {
  const x = [24, 62, 100, 138, 176], w = [1.5, 5, 1.5, 3]
  return <>{w.map((s, i) => <path key={i} className="hot" style={{ strokeWidth: s }} d={`M176 92C176 ${92 - (4 - i) * 19} ${x[i]} ${92 - (4 - i) * 19} ${x[i]} 92`} />)}
    {x.map((p, i) => <rect key={p} className={i === 4 ? 'node-hot' : 'node-ink'} x={p - 14} y={98} width="28" height="20" rx="3" />)}</>
}
/** The shortest route round a wall, one move at a time. */
function Route() {
  const c = 27, x0 = 32, y0 = 21, at = (i: number, j: number) => [x0 + (j + 0.5) * c, y0 + (i + 0.5) * c], go = [[3, 0], [2, 0], [1, 0], [0, 0], [0, 1], [0, 2], [0, 3], [1, 3], [1, 4]].map(([i, j]) => at(i, j)), wall = ['1,1', '1,2', '2,2', '2,3']
  return <>{Array.from({ length: 20 }, (_, k) => { const i = Math.floor(k / 5), j = k % 5; return <rect key={k} className={wall.includes(`${i},${j}`) ? 'cell wall' : 'cell'} x={x0 + j * c} y={y0 + i * c} width={c} height={c} /> })}
    <path className="hot" d={go.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('')} /><circle className="fill-hot" cx={go[0][0]} cy={go[0][1]} r="6" /><circle className="goal" cx={go[8][0]} cy={go[8][1]} r="8" /></>
}
const ART: Record<string, () => ReactNode> = { 'neural-networks': Network, 'gradient-descent': Downhill, backpropagation: Backward, 'computer-vision': Filter, transformers: Attend, 'reinforcement-learning': Route }
export const Sketch = ({ id }: { id: string }) => { const A = ART[id]; return <svg className="sketch" viewBox={`0 0 ${W} ${H}`} aria-hidden><A /></svg> }
