import { useState } from 'react'
import { Link } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { lesson, PATHS } from '../content/lessons'
import { useReduced } from '../ui/hooks'

/** Where each stop sits, as parts of the road's 1000 by 600 drawing. */
const ROAD: Record<number, string> = {
  2: 'M-20 520 C 110 520, 110 250, 250 250 S 390 470, 500 430 S 620 180, 750 180 S 900 330, 1020 290',
  3: 'M-20 470 C 70 470, 80 230, 167 230 S 370 500, 500 500 S 750 170, 833 170 S 960 320, 1020 330',
}

/** Three routes through the lessons, each drawn as a road with a real picture of every stop along it. */
export default function Paths() {
  const [on, set] = useState(0), p = PATHS[on], reduced = useReduced(), n = p.steps.length
  return <div className="routes">
    <div className="route-pick" role="group" aria-label="Learning paths">{PATHS.map((q, i) => <button key={q.name} type="button" aria-pressed={on === i} onClick={() => set(i)}>
      <b>{q.name}</b><span>{q.steps.length} lessons</span>{on === i && <motion.i layoutId="route-line" />}</button>)}</div>
    <div className={`route route-${on}`}>
      <AnimatePresence mode="wait" initial={false}><motion.div key={p.name} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
        <p className="route-line">{p.line}</p>
        <div className="route-map">
          <svg viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden>
            <motion.path className="road-bed" d={ROAD[n]} initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 1.6, ease: [0.77, 0, 0.175, 1] }} />
            <path id={`road-${on}`} className="road-dash" d={ROAD[n]} />
            {!reduced && [0, 1, 2].map((k) => <circle key={k} className="road-car" r="5"><animateMotion dur="7s" begin={`${k * -2.33}s`} repeatCount="indefinite"><mpath href={`#road-${on}`} /></animateMotion></circle>)}
          </svg>
          <ol style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>{p.steps.map((s, i) => { const l = lesson(s.id)!
            return <motion.li key={s.id} initial={{ opacity: 0, y: 70, rotate: i % 2 ? 5 : -5 }} whileInView={{ opacity: 1, y: 0, rotate: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ type: 'spring', duration: 0.8, bounce: 0.22, delay: 0.25 + i * 0.22 }}>
              <Link to={`/learn/${l.id}`}><div className="stop-shot"><img src={`/labs/${l.labId}.webp`} alt="" loading="lazy" decoding="async" /></div>
                <em>{i + 1}</em><h3>{l.title}</h3><p>{s.why}</p></Link></motion.li> })}</ol>
        </div>
        <Link className="route-start" to={`/learn/${p.steps[0].id}`}>Start this path</Link>
      </motion.div></AnimatePresence>
    </div>
  </div>
}
