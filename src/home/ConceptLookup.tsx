import { useRef, useState } from 'react'
import { Shout } from '../ui/Cta'
import { motion, useScroll, useTransform } from 'motion/react'
import { concept } from '../content/concepts'
import { useReduced } from '../ui/hooks'

const ROWS = [['attention', 'gradient', 'softmax'], ['backprop', 'embedding'], ['rate', 'kernel'], ['activation', 'explore']]
/** Rows of large words that slide past each other as the page scrolls. Any word can be opened. */
export default function ConceptLookup() {
  const [id, set] = useState('attention'), c = concept(id), ref = useRef<HTMLDivElement>(null), reduced = useReduced(), { scrollYProgress: p } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const l = useTransform(p, [0, 1], ['7%', '-13%']), r = useTransform(p, [0, 1], ['-13%', '7%'])
  return <div className="cl" ref={ref}>
    <div className="cl-words" role="group" aria-label="Concepts">{ROWS.map((row, k) => <motion.div key={k} style={reduced ? undefined : { x: k % 2 ? r : l }}>{row.map((i) => <button key={i} type="button" aria-pressed={i === id} onClick={() => set(i)}>{concept(i).name}</button>)}</motion.div>)}</div>
    <div className="wrap"><div className="cl-def" aria-live="polite"><h3>{c.name}</h3><div><p>{c.def}</p>
      {c.needs.length > 0 && <p className="cl-needs">Builds on {c.needs.map((n, i) => <span key={n}>{i > 0 && (i === c.needs.length - 1 ? ' and ' : ', ')}<button type="button" onClick={() => set(n)}>{concept(n).name.toLowerCase()}</button></span>)}.</p>}</div>
      <Shout to={c.to}>{c.to.startsWith('/labs') ? 'Try it in a lab' : 'Read the lesson'}</Shout></div></div>
  </div>
}
