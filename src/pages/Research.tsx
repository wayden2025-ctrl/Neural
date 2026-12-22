import { lazy, useState } from 'react'
import { Link } from 'react-router'
import { AnimatePresence, motion, useTransform, type MotionValue } from 'motion/react'
import { LESSONS } from '../content/lessons'
import { PAPERS, type Paper } from '../content/papers'
import { lm, PROMPTS } from '../engine/lm'
import { blend } from '../beads/plates'
import { smooth, Stage, type Story } from '../beads/Stage'
import { PLATES } from '../research/plates'
import { glideTo } from '../ui/glide'
import { Words } from '../ui/Rise'
import { useReduced, useTitle } from '../ui/hooks'

const Beads = lazy(() => import('../research/Beads')), N = PAPERS.length, LOOKS = [PLATES.pages, ...PAPERS.map((p) => PLATES[p.id])]
const lesson = (p: Paper) => LESSONS.find((l) => l.id === p.lesson)!.title
const SEE = (id: string) => (id === 'attention' ? `Real attention from this site\u2019s transformer reading \u201C${lm.split(PROMPTS[0].text).join(' ')}\u201D. Each strand ties a word to an earlier one it looks at, and thicker means more.` : PLATES[id].see)
const STORIES: Story[] = PAPERS.map((p) => ({ id: p.id, when: String(p.year), name: PLATES[p.id].short, see: SEE(p.id), body: (a, b) => <>
  <motion.p className="who" style={{ y: a }}><time>{p.year}</time> {p.by}</motion.p><motion.h2 style={{ y: a }}>{p.title}</motion.h2><motion.p className="lead" style={{ y: b }}>{p.why}</motion.p>
  <motion.div className="acts" style={{ y: b }}><a className="link" href={p.url} target="_blank" rel="noreferrer">Read the paper<span className="sr"> (opens in a new tab)</span></a><Link className="link" to={`/learn/${p.lesson}`}>{lesson(p)} lesson</Link></motion.div></> }))

/** The year, behind everything. Its digits roll as one paper turns into the next. */
function Year({ at }: { at: MotionValue<number> }) {
  const show = useTransform(at, [0.45, 0.85], [0, 1])
  return <motion.div className="year" style={{ opacity: show }} aria-hidden>{[0, 1, 2, 3].map((k) => <Digit key={k} at={at} k={k} />)}</motion.div>
}
function Digit({ at, k }: { at: MotionValue<number>; k: number }) {
  const y = useTransform(at, (f) => { const i = Math.max(1, Math.min(N, Math.floor(f))), j = Math.min(N, i + 1), d = (n: number) => +String(PAPERS[n - 1].year)[k], t = f < 1 ? 0 : smooth(Math.max(0, Math.min(1, blend(f - i) * 1.24 - k * 0.08))); return `${-(d(i) + (d(j) - d(i)) * t)}em` })
  return <span><motion.b style={{ y }}>{[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <i key={n}>{n}</i>)}</motion.b></span>
}
export default function Research() {
  useTitle('Research'); const calm = useReduced(), [t, setT] = useState('all')
  const items = PAPERS.filter((p) => t === 'all' || p.lesson === t)
  return <><Stage beads={Beads} plates={LOOKS} stories={STORIES} label="Papers by year" behind={(at) => <Year at={at} />} open={<><Words as="h1" now>Research</Words><p className="lead">Fourteen papers built the ideas on this site. Scroll to watch each one take shape, and drag to turn it.</p><div className="acts"><Link className="link" to="#list" onClick={() => glideTo(document.getElementById('list')!)}>See them as a list</Link></div></>} />
  <section id="list" className="wrap index"><Words>All fourteen papers</Words>
    <div className="index-by" role="group" aria-label="Show papers about">{[{ id: 'all', title: 'Everything' }, ...LESSONS.filter((l) => PAPERS.some((p) => p.lesson === l.id))].map((l) => <button key={l.id} type="button" aria-pressed={t === l.id} onClick={() => setT(l.id)}>{l.title}</button>)}</div>
    <ul><AnimatePresence initial={false} mode="popLayout">{items.map((p) => <motion.li key={p.id} layout={calm ? false : 'position'} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.12 } }} transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}><a href={p.url} target="_blank" rel="noreferrer"><time>{p.year}</time><h3>{p.title}</h3><p>{p.by}</p><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M7 17 17 7M8.5 7H17v8.500" /></svg><span className="sr"> (opens in a new tab)</span></a></motion.li>)}</AnimatePresence></ul>
  </section></>
}
