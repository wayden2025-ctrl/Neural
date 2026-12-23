import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { createQ, envStep, greedyPath, runEpisode, type World } from '../engine/gridworld'
import { rng } from '../engine/rng'
import { Cta } from '../ui/Cta'
import { webgl } from '../ui/hooks'
import { DROP, nudge, rateOf, step as walk, turnOf, type Spot } from './logic'
import { GUIDES, type Dial } from './steps'

const Scene = lazy(() => import('../craft/Machine'))
const MAZE: World = (() => { const map = ['.....G', '.##.#.', '...#..', '#.....', 'S..#..']; return { w: 6, h: 5, cells: map.join('').split('').map((c) => (c === '#' ? 'wall' : c === 'G' ? 'goal' : c === 'S' ? 'start' : 'empty')) } as World })()
const START = MAZE.cells.indexOf('start'), GOAL = MAZE.cells.indexOf('goal'), MOVES = [['←', 3, 'Left'], ['↑', 0, 'Up'], ['↓', 2, 'Down'], ['→', 1, 'Right']] as const

/** A topic in plain words: full-screen slides over a 3D scene the reader can change. */
export default function Guide({ of, lab, lesson, back, labFirst }: { of: string; lab: string; lesson: string; back: string; /** The reader came from a lab, so that is where the last slide leads. */ labFirst: boolean }) {
  const g = GUIDES[of], k = g.kind, end = g.steps.length - 1, [[step, way], setStep] = useState<[number, number]>([0, 1]), [dial, setDial] = useState<Record<Dial, number>>({ sun: 0.25, care: 0.5, rate: 0.35, gear: 0.3, window: 0.12 })
  const [turn, setTurn] = useState(turnOf(0.3)), [at, setAt] = useState<Spot>(DROP), [trail, setTrail] = useState<Spot[]>([]), [px, setPx] = useState<number[] | null>(null), [pick, setPick] = useState(-1)
  const [pos, setPos] = useState(START), [q, setQ] = useState(() => createQ(MAZE)), [tries, setTries] = useState(0), random = useRef(rng(5)), timer = useRef(0), s = g.steps[step], rate = rateOf(dial.rate)
  const stop = () => clearInterval(timer.current)
  const to = (n: number) => { const m = Math.max(0, Math.min(end, n)); if (m === step) return; stop(); setStep([m, m > step ? 1 : -1])
    if (k === 'robot' && m === end && !tries) { const learned = createQ(MAZE); for (let i = 0; i < 80; i++) runEpisode(MAZE, learned, { alpha: 0.4, gamma: 0.95, epsilon: 0.25, slip: 0 }, random.current); setQ(learned); setTries(80) } }
  useEffect(() => () => clearInterval(timer.current), [])
  useEffect(() => { const f = (e: KeyboardEvent) => { if ((e.target as HTMLElement).closest('input, dialog, [role=dialog]') || e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === 'ArrowRight') to(step + 1); if (e.key === 'ArrowLeft') to(step - 1) }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) })
  const slide = (d: Dial, v: number) => { setDial({ ...dial, [d]: v }); if (d === 'gear') setTurn(turnOf(v)) }
  // Every step is worked out from the last spot, so the path below is the real path of the method.
  const spot = useRef(at), go = () => { const p = spot.current, n = walk(p, rate); spot.current = n; setAt(n); setTrail((t) => [...t.slice(-39), p]); return Math.hypot(n[0] - p[0], n[1] - p[1]) }
  const again = () => { stop(); spot.current = DROP; setAt(DROP); setTrail([]) }
  const alone = () => { stop(); let n = 0; timer.current = window.setInterval(() => { if (go() < 0.012 || ++n > 45) stop() }, 260) }
  const drive = (a: number) => { stop(); setPos((p) => (p === GOAL ? START : envStep(MAZE, p, a, 0, random.current).next)) }
  const practice = () => { stop(); setPos(START); const next = q.map((r) => [...r]) as typeof q; for (let i = 0; i < 20; i++) runEpisode(MAZE, next, { alpha: 0.4, gamma: 0.95, epsilon: 0.25, slip: 0 }, random.current); setQ(next); setTries(tries + 20) }
  const show = () => { stop(); let ask = q; if (!tries) { ask = q.map((r) => [...r]) as typeof q; for (let i = 0; i < 60; i++) runEpisode(MAZE, ask, { alpha: 0.4, gamma: 0.95, epsilon: 0.25, slip: 0 }, random.current); setQ(ask); setTries(60) } const path = greedyPath(MAZE, ask).path; let i = 0; setPos(path[0]); timer.current = window.setInterval(() => { if (++i >= path.length) stop(); else setPos(path[i]) }, 330) }
  const [open, setOpen] = useState(!webgl)
  return <section className="slides" aria-label={g.title}>
    {webgl ? <Suspense fallback={null}><Later onReady={() => setOpen(true)}><Scene kind={k} step={step} dial={dial} turn={turn} at={at} trail={trail} rate={rate} px={px} paint={setPx} pick={pick} choose={setPick} wind={(by) => slide('gear', Math.max(0, Math.min(1, (turn / 6 + 0.5) + by)))} place={(p) => { stop(); spot.current = p; setAt(p); setTrail([]) }} world={MAZE} q={q} pos={pos} /></Later></Suspense> : null}
    <div className="wrap slides-in" data-open={open}>
      <div className="slide-say" aria-live="polite"><AnimatePresence mode="wait" initial={false} custom={way}><motion.div key={step} custom={way} variants={{ in: (w: number) => ({ opacity: 0, x: 44 * w }), on: { opacity: 1, x: 0 }, out: (w: number) => ({ opacity: 0, x: -34 * w }) }} initial="in" animate="on" exit="out" transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}>
        <h1>{s.h}</h1><p className="slide-p">{s.p}</p>{s.word && <p className="slide-word"><b>{s.word[0]}</b> {s.word[1]}</p>}{s.try && <p className="slide-try">{s.try}</p>}
      </motion.div></AnimatePresence></div>
      <div className="slide-do">
        {s.slide && <label>{s.slide[1]}<input type="range" min={0} max={1} step={0.01} value={dial[s.slide[0]]} onChange={(e) => slide(s.slide![0], +e.target.value)} style={{ '--p': `${dial[s.slide[0]] * 100}%` } as React.CSSProperties} /></label>}
        {k === 'descent' && step >= 2 && step <= 4 && <div className="slide-row">{step === 4 ? <button type="button" onClick={alone}>Let it walk</button> : <button type="button" onClick={go}>Take a step</button>}<button type="button" onClick={again}>Start over</button></div>}
        {k === 'gears' && step === 4 && <div className="slide-row"><button type="button" onClick={() => setTurn(nudge(turn))}>Fix it a little</button><button type="button" onClick={() => setTurn(turnOf(0.22))}>Break it again</button></div>}
        {k === 'vision' && (step === 1 || step === 3 || step === 5) && <div className="slide-row"><button type="button" onClick={() => setPx(Array(49).fill(0))}>Clear</button><button type="button" onClick={() => setPx(null)}>Back to 7</button></div>}
        {k === 'robot' && step === 1 && <div className="slide-row">{MOVES.map(([t, a, n]) => <button key={n} type="button" aria-label={n} onClick={() => drive(a)}>{t}</button>)}</div>}
        {k === 'robot' && (step === 3 || step === 4) && <div className="slide-row">{step === 3 ? <button type="button" onClick={practice}>Practice 20 times</button> : <button type="button" onClick={show}>Show me</button>}<span>{tries} tries so far</span></div>}
      </div>
      <nav className="slide-nav" aria-label="Slides">
        {step ? <button type="button" className="slide-back" onClick={() => to(step - 1)}>Back</button> : <Link className="slide-back" to={back}>Back</Link>}
        <div className="slide-dots">{g.steps.map((t, i) => <button key={t.h} type="button" aria-label={`Slide ${i + 1}: ${t.h}`} aria-current={i === step ? 'step' : undefined} className={i <= step ? 'on' : ''} onClick={() => to(i)} />)}</div>
        {step < end ? <button type="button" className="slide-next" onClick={() => to(step + 1)}>Next</button> : <><Cta kind="sun" to={labFirst ? `/labs/${lab}/play` : `/learn/${lesson}`}>{labFirst ? 'Start the lab' : 'Read the lesson'}</Cta><Link className="link" to={labFirst ? `/learn/${lesson}` : `/labs/${lab}/play`}>{labFirst ? 'Read the lesson' : 'Go to the lab'}</Link></>}
      </nav>
    </div>
  </section>
}
/** Waits for the page change to finish, so building the scene never interrupts it. */
function Later({ children, onReady }: { children: React.ReactNode; onReady: () => void }) {
  const [go, setGo] = useState(false)
  useEffect(() => { const t = setInterval(() => { if (!document.documentElement.dataset.go) { clearInterval(t); setGo(true); onReady() } }, 60); return () => clearInterval(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return go ? children : null
}
