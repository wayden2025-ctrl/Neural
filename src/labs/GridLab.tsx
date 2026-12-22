import { lazy, Suspense, useMemo, useRef, useState } from 'react'
import { createQ, greedyPath, MAX_STEPS, qStep, runEpisode, solvable, startOf, WORLDS, type Cell, type Q, type StepInfo, type World } from '../engine/gridworld'
import { rng } from '../engine/rng'
import { PlayControls, Segmented, Select, Slider, fmt } from '../ui/controls'
import { useReduced, useTicker, webgl } from '../ui/hooks'
import { C, setup, signed } from '../ui/draw'
import { Tex } from '../ui/Tex'
import { useEffect } from 'react'

const Grid3D = lazy(() => import('../three/Grid3D'))
type Tool = 'wall' | 'pit' | 'goal' | 'start' | 'empty'
const NONE: number[] = [], U = 80, TRI = ['0,0 80,0 40,40', '80,0 80,80 40,40', '0,80 80,80 40,40', '0,0 0,80 40,40'], TXT = [[40, 17], [63, 44], [40, 72], [17, 44]], ANG = [-90, 0, 90, 180]
export default function GridLab() {
  const [wid, setWid] = useState('cliff'), [world, setWorld] = useState<World>(WORLDS[0].world), [tool, setTool] = useState<Tool>('wall'), [show, setShow] = useState<'q' | 'policy'>('q'), [view, setView] = useState<'2d' | '3d'>(webgl ? '3d' : '2d')
  const [par, setPar] = useState({ alpha: 0.3, gamma: 0.95, epsilon: 0.2, slip: 0 }), [playing, setPlaying] = useState(false), [speed, setSpeed] = useState<'watch' | 'fast'>('watch')
  const q = useRef<Q>(createQ(world)), rand = useRef(rng(11)), pos = useRef(startOf(world)), ep = useRef({ total: 0, steps: 0 }), hist = useRef<{ total: number; steps: number; reached: boolean }[]>([]), painting = useRef(false), box = useRef<HTMLDivElement>(null)
  const [info, setInfo] = useState<StepInfo | null>(null), [ver, tick] = useState(0), reduced = useReduced()
  const reset = (w = world) => { q.current = createQ(w); pos.current = startOf(w); ep.current = { total: 0, steps: 0 }; hist.current = []; setInfo(null); tick((n) => n + 1) }
  const one = () => {
    const i = qStep(world, q.current, pos.current, par, rand.current); ep.current.total += i.reward; ep.current.steps++; pos.current = i.next
    if (i.done || ep.current.steps >= MAX_STEPS) { hist.current.push({ ...ep.current, reached: world.cells[i.next] === 'goal' }); ep.current = { total: 0, steps: 0 }; pos.current = startOf(world) }
    setInfo(i); tick((n) => n + 1)
  }
  const many = (n: number) => { for (let k = 0; k < n; k++) hist.current.push(runEpisode(world, q.current, par, rand.current)); pos.current = startOf(world); ep.current = { total: 0, steps: 0 }; setInfo(null); tick((v) => v + 1) }
  useTicker(() => (speed === 'watch' ? one() : many(2)), playing, speed === 'watch' ? (reduced ? 2 : 9) : 24, box)
  const edit = (i: number) => {
    const c = world.cells[i]
    if (c === tool || ((c === 'start' || c === 'goal') && tool !== 'start' && tool !== 'goal')) return
    if ((tool === 'start' && c === 'goal') || (tool === 'goal' && c === 'start')) return
    const cells = world.cells.map((v): Cell => ((tool === 'start' || tool === 'goal') && v === tool ? 'empty' : v)); cells[i] = tool
    const w = { ...world, cells }; setWorld(w); setWid('custom'); setPlaying(false); reset(w)
  }
  const path = useMemo(() => greedyPath(world, q.current), [world, ver]), ok = useMemo(() => solvable(world), [world]), rec = hist.current.slice(-50), rate = rec.length ? rec.filter((r) => r.reached).length / rec.length : 0
  const c = (s: number) => [(s % world.w) * U + U / 2, Math.floor(s / world.w) * U + U / 2]
  return (
    <div className="lab" ref={box}>
      <div className="lab-bar">
        <PlayControls playing={playing} playLabel="Train" onPlay={() => setPlaying(!playing)} onStep={() => { setPlaying(false); one() }} onReset={() => { setPlaying(false); reset() }} />
        <Segmented label="Speed" value={speed} onChange={setSpeed} options={[{ value: 'watch', label: 'Watch each move' }, { value: 'fast', label: 'Fast' }]} />
        <button className="btn" onClick={() => many(100)}>Run 100 episodes</button>
        <div className="push"><Segmented label="View" value={view} options={[{ value: '2d', label: '2D' }, { value: '3d', label: '3D' }]} onChange={setView} /></div>
      </div>
      <div className="lab-stage">
        {view === '3d' ? <div><Suspense fallback={<div className="scene" />}><Grid3D world={world} q={q.current} ver={ver} pos={pos.current} path={!playing && path.path.length > 1 && path.reached ? path.path : NONE} onPick={edit} /></Suspense><p className="small" style={{ marginTop: 10 }}>Taller, brighter columns promise more reward. Click a square to place the chosen tile. The 2D view shows the value of all four moves.</p></div> : <svg viewBox={`-1 -1 ${world.w * U + 2} ${world.h * U + 2}`} width="100%" style={{ touchAction: 'pan-y' }} role="group" aria-label="Grid world. Select a square to place the chosen tile." onPointerUp={() => { painting.current = false }} onPointerLeave={() => { painting.current = false }}>
          {world.cells.map((cell, s) => {
            const x = (s % world.w) * U, y = Math.floor(s / world.w) * U, Qs = q.current[s], m = Math.max(...Qs), seen = Qs.some((v) => v !== 0), plain = cell === 'empty' || cell === 'start'
            return <g key={s} transform={`translate(${x} ${y})`} className="hit" tabIndex={0} role="button" aria-label={`Row ${Math.floor(s / world.w) + 1}, column ${(s % world.w) + 1}: ${cell}${plain && seen ? `, best value ${fmt(m)}` : ''}`}
              onPointerDown={() => { painting.current = tool === 'wall' || tool === 'pit' || tool === 'empty'; edit(s) }} onPointerEnter={() => painting.current && edit(s)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); edit(s) } }}>
              <rect className="ring" width={U} height={U} fill={cell === 'wall' ? '#8D94A1' : cell === 'pit' ? '#F6DCCB' : cell === 'goal' ? '#DCEAFB' : show === 'policy' && seen ? signed(m * 0.7) : '#fff'} stroke={C.line2} />
              {plain && show === 'q' && <>{TRI.map((t, a) => <polygon key={a} points={t} fill={signed(Qs[a] * 0.75)} stroke={C.line} strokeWidth=".8" />)}{seen && TXT.map(([tx, ty], a) => <text key={a} className="m" x={tx} y={ty} fontSize="12" textAnchor="middle" fontWeight={Qs[a] === m ? 600 : 400} fill={Qs[a] === m ? C.text : '#626873'}>{Qs[a] === 0 ? '0' : fmt(Qs[a]).replace('0.', '.')}</text>)}</>}
              {plain && show === 'policy' && seen && <path d="M-15 0H13M5 -8L13 0L5 8" transform={`translate(40 40) rotate(${ANG[Qs.indexOf(m)]})`} fill="none" stroke={C.text} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />}
              {cell === 'goal' && <text x="40" y="46" textAnchor="middle" fontSize="17" fontWeight="600" fill="#1F67C4">Goal</text>}{cell === 'pit' && <text x="40" y="46" textAnchor="middle" fontSize="17" fontWeight="600" fill="#B4521A">Pit</text>}{cell === 'start' && <text x="6" y="16" fontSize="12" fontWeight="600" fill="#4F47C4">Start</text>}
            </g>
          })}
          {path.path.length > 1 && !playing && <polyline points={path.path.map((s) => c(s).join(',')).join(' ')} fill="none" stroke={C.accent} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" opacity=".75" pointerEvents="none" />}
          <circle r="15" cx={c(pos.current)[0]} cy={c(pos.current)[1]} fill={C.accent} stroke="#fff" strokeWidth="3" pointerEvents="none" style={{ transition: speed === 'watch' && !reduced ? 'cx .1s, cy .1s' : undefined }} />
        </svg>}
        <div className="cols">
          <div><div className="pane-title">Last move</div>{info ? <><div style={{ marginBottom: 12 }}><Tex block>{`\\w{Q}\\leftarrow ${fmt(info.before, 3)}+${par.alpha}\\,(\\underbrace{${fmt(info.target, 3)}}_{\\text{target}}-${fmt(info.before, 3).startsWith('\u2212') ? `(${fmt(info.before, 3)})` : fmt(info.before, 3)})=\\w{${fmt(info.after, 3)}}`.replaceAll('\u2212', '-')}</Tex></div><p className="small">Moved {['up', 'right', 'down', 'left'][info.a]} {info.explored ? 'at random, to explore' : 'by choosing its best known action'}. Reward {fmt(info.reward)}.</p></> : <p className="small">Press Step to see one update with its actual numbers.</p>}</div>
          <div><div className="pane-title">Total reward per episode</div><Rewards hist={hist.current} ver={ver} /></div>
        </div>
      </div>
      <div className="lab-side"><div className="stack two">
        <Select label="Environment" value={wid} options={[...WORLDS.map((w) => ({ value: w.id, label: w.name })), ...(wid === 'custom' ? [{ value: 'custom', label: 'Your own' }] : [])]} onChange={(v) => { const w = WORLDS.find((w) => w.id === v)?.world; if (w) { setWid(v); setWorld(w); setPlaying(false); reset(w) } }} />
        <div className="field"><span className="field-label">Build: choose a tile, then paint the grid</span><div className="chips">{(['wall', 'pit', 'empty', 'start', 'goal'] as Tool[]).map((t) => <button key={t} className="chip" aria-pressed={tool === t} style={tool === t ? { borderColor: C.accent, color: '#4F47C4', background: '#F2F1FC' } : undefined} onClick={() => setTool(t)}>{t[0].toUpperCase() + t.slice(1)}</button>)}</div>{!ok && <p className="err" role="alert">The goal cannot be reached without crossing a pit. Open a route.</p>}</div>
        {view === '2d' && <Segmented showLabel label="Show" value={show} onChange={setShow} options={[{ value: 'q', label: 'Action values' }, { value: 'policy', label: 'Best action' }]} />}
        <Slider label="Exploration" min={0} max={1} step={0.05} value={par.epsilon} onChange={(epsilon) => setPar({ ...par, epsilon })} tip="Chance of trying a random action instead of the best known one." />
        <Slider label="Discount" min={0.5} max={0.99} value={par.gamma} onChange={(gamma) => setPar({ ...par, gamma })} tip="How much a reward one step later is worth now." />
        <Slider label="Learning rate" min={0.05} max={1} step={0.05} value={par.alpha} onChange={(alpha) => setPar({ ...par, alpha: +alpha.toFixed(2) })} />
        <Slider label="Slipperiness" min={0} max={0.5} step={0.05} value={par.slip} onChange={(slip) => setPar({ ...par, slip })} tip="Chance that the ground moves the agent in a random direction." />
        <div className="stat"><div><b>{hist.current.length}</b>{hist.current.length === 1 ? 'episode' : 'episodes'}</div><div><b>{(rate * 100).toFixed(0)}%</b>reach goal, last 50</div></div>
        <p className="note">{path.reached ? `Learned route: ${path.path.length - 1} moves, ${view === '3d' ? 'lit in green' : 'drawn in purple'}.` : 'No complete route learned yet.'}</p>
      </div></div>
    </div>
  )
}
function Rewards({ hist, ver }: { hist: { total: number }[]; ver: number }) {
  const cv = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const h = 130, w = cv.current!.clientWidth, g = setup(cv.current!, w, h), Y = (v: number) => 10 + ((1 - Math.max(-2.5, v)) / 3.5) * (h - 20)
    g.font = '12px "Geist Mono Variable"'; g.fillStyle = C.text2; g.strokeStyle = C.line
    for (const v of [1, 0, -1, -2]) { g.beginPath(); g.moveTo(28, Y(v)); g.lineTo(w, Y(v)); g.stroke(); g.fillText(String(v), 4, Y(v) + 4) }
    if (!hist.length) return
    const s = Math.max(1, Math.ceil(hist.length / 160)), X = (i: number) => 32 + (i / Math.max(1, hist.length - 1)) * (w - 38)
    g.strokeStyle = C.accent; g.lineWidth = 1.8; g.beginPath()
    for (let i = 0; i < hist.length; i += s) { const win = hist.slice(Math.max(0, i - 9), i + 1); g.lineTo(X(i), Y(win.reduce((a, b) => a + b.total, 0) / win.length)) }
    g.stroke()
  }, [ver, hist])
  return <><canvas ref={cv} style={{ width: '100%', height: 130 }} role="img" aria-label="Average reward over training" /><p className="small">Average over the last 10 episodes.</p></>
}
