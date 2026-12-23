import { lazy, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { LABS, type LabInfo } from '../content/labs'
import { Shout } from '../ui/Cta'
import { Needs } from '../ui/Needs'
import { LAB_SHAPE, LOOKS, WORD } from './looks'
import { Stage, Words3, type Story } from './Stage'
const Beads = lazy(() => import('./Shared'))

const story = (l: LabInfo): Story => ({ id: `lab-${l.id}`, name: l.name, see: LOOKS[LAB_SHAPE[l.id]].see, body: (a, b) => <><motion.p className="who" style={{ y: a }}>Lab {LABS.indexOf(l) + 1} of {LABS.length}</motion.p><motion.h2 style={{ y: a }}>{l.name}</motion.h2>
  <motion.p className="lead" style={{ y: b }}>{l.lead}</motion.p><motion.div style={{ y: b }}><Needs l={l} /><div className="acts"><Shout to={`/labs/${l.id}`}>Open this lab</Shout></div></motion.div></> })
/** Every lab in one scroll, each shape turning into the next. After a lab it carries on from that lab and comes round to the ones before it. */
export function LabReel({ from, open }: { from?: LabInfo; open: ReactNode }) {
  const k = from ? LABS.indexOf(from) + 1 : 0, list = [...LABS.slice(k), ...LABS.slice(0, Math.max(0, k - 1))], ids = [from ? LAB_SHAPE[from.id] : 'ring', ...list.map((l) => LAB_SHAPE[l.id])]
  return <Stage mid={!!from} beads={Beads} ids={ids} plates={ids.map((i) => LOOKS[i])} stories={list.map(story)} label="Labs" behind={(at) => <Words3 at={at} words={['', ...list.map((l) => WORD[l.id])]} />} open={open} />
}
