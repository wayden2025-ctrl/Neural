import { lazy, Suspense, useRef, useState } from 'react'
import { Link } from 'react-router'
import { motion, useMotionValueEvent, useScroll, useSpring, useTransform, type MotionValue } from 'motion/react'
import { LESSONS, type Lesson } from '../content/lessons'
import { lab } from '../content/labs'
import { glideTo } from '../ui/glide'
import { useReduced, useSize } from '../ui/hooks'
import { Words } from '../ui/Rise'
import { hue, hueVars } from '../ui/topics'
import { webgl } from '../ui/hooks'
import { Backdrop } from '../ui/Backdrop'
import { pose, step, type Table } from './deck'

const Deck3D = lazy(() => import('../show/Deck3D')), N = LESSONS.length, IDS = LESSONS.map((l) => l.labId)

/** All six lessons as a deck. Scrolling pulls the next card out to full size and tucks the last one under the rest. */
export default function Glide() {
  const sec = useRef<HTMLElement>(null), reduced = useReduced(), [box, size] = useSize<HTMLDivElement>(), [front, setFront] = useState(0)
  const { scrollYProgress } = useScroll({ target: sec, offset: ['start start', 'end end'] })
  const raw = useTransform(scrollYProgress, (p) => step(p * (N - 1))), at = useSpring(raw, { stiffness: 170, damping: 28, mass: 0.6 })
  useMotionValueEvent(at, 'change', (f) => setFront(Math.round(f)))
  // The model fades as its card leaves, changes unseen, and grows out of the next card.
  const rest = useTransform(at, (f) => Math.max(0, 1 - Math.abs(f - Math.round(f)) * 5)), grow = useTransform(rest, (v) => 0.82 + 0.18 * v)
  const table = size.w ? size : { w: innerWidth, h: innerHeight - 180 }, c = pose(0, N, table), wide = table.w >= 900
  const go = (i: number) => glideTo(sec.current!.getBoundingClientRect().top + scrollY + (i / (N - 1)) * (sec.current!.offsetHeight - innerHeight))
  return <section ref={sec} data-ground="lilac" className={'glide' + (reduced ? ' still' : '')} style={reduced ? undefined : { height: `${100 + (N - 1) * 85}svh` }}><div className="glide-pin">
    <div className="wrap sec-h"><Words>Six lessons, six machines to take apart</Words></div>
    <div className="deck-room" ref={box}><ul className="deck">{LESSONS.map((l, i) => <Card key={l.id} l={l} i={i} at={at} table={table} flat={reduced} front={reduced || front === i} go={go} />)}</ul>
      {!reduced && webgl && <motion.div className="deck-3d" style={{ opacity: rest, scale: grow, left: table.w / 2 + c.x - c.w / 2 + (wide ? c.w * 0.5 : 0), top: table.h / 2 + c.y - c.h / 2, width: wide ? c.w * 0.5 : c.w, height: wide ? c.h : c.h * 0.52 }}><Suspense fallback={null}><Deck3D ids={IDS} front={Math.max(0, Math.min(N - 1, front))} /></Suspense></motion.div>}</div>
  </div></section>
}

function Card({ l, i, at, table, flat, front, go }: { l: Lesson; i: number; at: MotionValue<number>; table: Table; flat: boolean; front: boolean; go: (i: number) => void }) {
  const p = useTransform(at, (f) => pose(i - f, N, table))
  const x = useTransform(p, (v) => v.x), y = useTransform(p, (v) => v.y), scale = useTransform(p, (v) => v.s), rotate = useTransform(p, (v) => v.r), zIndex = useTransform(p, (v) => v.z)
  const tucked = useTransform(p, (v) => v.tucked), open = useTransform(tucked, (v) => Math.max(0, 1 - v * 2.2))
  const c = pose(0, N, table)
  return <motion.li id={`card-${l.id}`} style={flat ? hueVars(l.id) : { ...hueVars(l.id), x, y, scale, rotate, zIndex, width: c.w, height: c.h, marginLeft: -c.w / 2, marginTop: -c.h / 2 }}>
    <div className="card"><Backdrop art={hue(l.id).art} />
      <span className="card-no" aria-hidden>{i + 1}</span>
      {!flat && <motion.p className="card-tab" style={{ opacity: tucked }} aria-hidden>{l.title}</motion.p>}
      <motion.div className="card-face" style={flat ? undefined : { opacity: open }} inert={!front}>
        <div className="card-words"><h3>{l.title}</h3><p className="card-ask">{lab(l.labId)!.ask}</p><p className="card-lead">{l.lead}</p>
          <div className="card-acts"><Link className="card-go" to={`/learn/${l.id}`}>Open the lesson</Link><Link className="link" to={`/labs/${l.labId}`}>{lab(l.labId)!.name}</Link></div></div>
        <div className="card-model">{(flat || !webgl) && <img src={`/labs/${l.labId}.webp`} alt="" loading="lazy" />}</div>
      </motion.div>
      {!front && <button type="button" className="card-pick" onClick={() => go(i)}><span className="sr">Bring {l.title} to the front</span></button>}
    </div>
  </motion.li>
}
