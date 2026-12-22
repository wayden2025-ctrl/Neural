import { lazy } from 'react'
import { Link } from 'react-router'
import { motion } from 'motion/react'
import { Shout } from '../ui/Cta'
import { LOOKS } from './looks'
import { Stage, Words3 } from './Stage'
const Beads = lazy(() => import('./Shared'))
interface End { from: string; to: string; word: string; said: string; line: string; next: { kind: string; title: string; line?: string; act: string; href: string }; also?: { label: string; href: string } }
/** The end of a lesson or lab: its shape turns into the shape of what comes next. */
export function Onward({ from, to, word, said, line, next, also }: End) {
  const ids = [from, to]
  return <Stage mid beads={Beads} ids={ids} plates={ids.map((i) => LOOKS[i])} label="Next" behind={(at) => <Words3 at={at} words={['', word]} />} open={<><h2>{said}</h2><p className="lead">{line}</p></>}
    stories={[{ id: 'next', name: next.title, see: LOOKS[to].see, body: (a, b) => <><motion.p className="who" style={{ y: a }}>{next.kind}</motion.p><motion.h2 style={{ y: a }}>{next.title}</motion.h2>{next.line && <motion.p className="lead" style={{ y: b }}>{next.line}</motion.p>}<motion.div className="acts" style={{ y: b }}><Shout to={next.href}>{next.act}</Shout>{also && <Link className="link" to={also.href}>{also.label}</Link>}</motion.div></> }]} />
}
