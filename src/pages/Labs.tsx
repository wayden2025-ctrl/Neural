import { lazy } from 'react'
import { Link } from 'react-router'
import { motion } from 'motion/react'
import { LABS } from '../content/labs'
import { LOOKS } from '../beads/looks'
import { Stage, Words3, type Story } from '../beads/Stage'
import { LabShot } from '../ui/LabShot'
import { glideTo } from '../ui/glide'
import { Words } from '../ui/Rise'
import { useTitle } from '../ui/hooks'

const Beads = lazy(() => import('../beads/Shared')), GROUPS = [['Learning', 'How weights get better', 'tiles'], ['Seeing', 'From pixels to digits', 'wall'], ['Language', 'Inside a small transformer', 'sheets'], ['Acting', 'Learning from reward', 'maze']] as const
const IDS = ['wave', ...GROUPS.map((g) => g[2])], LOOK = IDS.map((id) => LOOKS[id]), BIG = ['', ...GROUPS.map((g) => g[0])]
const STORIES: Story[] = GROUPS.map(([g, line, shape]) => ({ id: g.toLowerCase(), name: g, see: LOOKS[shape].see, body: (a, b) => <><motion.h2 style={{ y: a }}>{line}</motion.h2>
  <motion.ul className="asks" style={{ y: b }}>{LABS.filter((l) => l.group === g).map((l) => <li key={l.id}><Link to={`/labs/${l.id}`}><b>{l.ask}</b><span>{l.name}</span></Link></li>)}</motion.ul></> }))
export default function Labs() {
  useTitle('Labs')
  return <><Stage beads={Beads} ids={IDS} plates={LOOK} stories={STORIES} label="Kinds of lab" behind={(at) => <Words3 at={at} words={BIG} />} open={<><Words as="h1" now>Labs</Words><p className="lead">Nine experiments that run the real algorithm in your browser. Each one starts with a question.</p><div className="acts"><Link className="link" to="#all" onClick={() => glideTo(document.getElementById('all')!)}>See all nine</Link></div></>} />
    <section id="all" className="wrap after"><Words>All nine labs</Words><ul className="shots">{LABS.map((l) => <li key={l.id}><Link to={`/labs/${l.id}`}><LabShot id={l.id} /><h3>{l.ask}</h3><p><b>{l.name}.</b> {l.line}</p></Link></li>)}</ul></section></>
}
