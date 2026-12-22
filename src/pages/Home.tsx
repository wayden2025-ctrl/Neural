import { lazy, useState } from 'react'
import { Link } from 'react-router'
import { motion } from 'motion/react'
import { LOOKS } from '../beads/looks'
import { Stage, Words3, type Story } from '../beads/Stage'
import Opening from '../home/Opening'
import Glide from '../home/Glide'
import NeuronSum from '../home/NeuronSum'
import Descent from '../home/Descent'
import TrainStrip from '../home/TrainStrip'
import FourWays from '../home/FourWays'
import ConceptLookup from '../home/ConceptLookup'
import { Backdrop } from '../ui/Backdrop'
import { Shout } from '../ui/Cta'
import { Rise, Words } from '../ui/Rise'
import { PaperList } from '../ui/bits'
import { LessonMap, nextLesson } from '../ui/LessonMap'
import { hueVars } from '../ui/topics'
import { lesson, PATHS } from '../content/lessons'
import { paper } from '../content/papers'
import { getDone, useTitle } from '../ui/hooks'

const Beads = lazy(() => import('../beads/Shared')), IDS = ['tiles', 'wall', 'words', 'maze'], LOOK = IDS.map((id) => LOOKS[id])
const DOES: [string, string, string, string, string][] = [['See', 'It can read your handwriting', 'Draw a digit and follow it through the network that reads it.', 'cnn', 'wall'], ['Read', 'It can finish a sentence', 'Type a few words and see which ones it looks at before it answers.', 'attention', 'words'], ['Act', 'It can solve a maze', 'Paint the walls and watch it learn the way by trying.', 'reinforcement-learning', 'maze']]
const STORIES: Story[] = DOES.map(([w, h, line, id, shape]) => ({ id: `can-${w.toLowerCase()}`, name: h, see: LOOKS[shape].see, body: (a, b) => <><motion.h2 style={{ y: a }}>{h}</motion.h2><motion.p className="lead" style={{ y: b }}>{line}</motion.p><motion.div className="acts" style={{ y: b }}><Shout to={`/labs/${id}`}>{w === 'Read' ? 'Try a sentence' : w === 'See' ? 'Draw a digit' : 'Build a maze'}</Shout><Link className="link" to="/labs">All nine labs</Link></motion.div></> }))
export default function Home() {
  useTitle('NEURAL')
  const [digit, setDigit] = useState<Float32Array>(() => new Float32Array(196)), next = nextLesson(), begun = getDone().length > 0
  return <>
    <Opening onInput={setDigit} />

    <section className="ground over" data-ground="mint"><Backdrop art="dots" /><div className="wrap"><div className="split"><Words>Each ball adds up small votes</Words><p>Here is the same digit, seen by one ball in the first group. Every pixel is multiplied by a learned number, and the results are added together. The whole network is this step, repeated.</p></div><Rise><NeuronSum input={digit} /></Rise></div></section>

    <Descent />

    <section className="sec train"><div className="wrap split"><Words>Training finds the numbers</Words><p>This smaller network starts with random numbers and has to separate two groups of points. Dark rings mark its mistakes. Drag the line to move through its training.</p></div><TrainStrip /></section>

    <section className="ground" data-ground="sky"><Backdrop art="graph" /><div className="wrap"><div className="sec-h"><Words>See one idea four ways</Words><p>Lessons move from a picture to the formula and then the code. All four of these read the same number, so you can match them up.</p></div><Rise><FourWays /></Rise><Link className="link" to="/learn/gradient-descent">Continue in the gradient descent lesson</Link></div></section>

    <Glide />

    <section className="ground" data-ground="peach"><Backdrop art="arcs" /><div className="wrap"><div className="sec-h"><Words>Pick a learning path</Words></div>
      <ul className="paths">{PATHS.map((p) => <li key={p.name}><div><h3>{p.name}</h3><p>{p.line}</p></div><Rise by={60}><ol>{p.steps.map((s) => <li key={s.id} style={hueVars(s.id)}><Link to={`/learn/${s.id}`}><b>{lesson(s.id)!.title}</b><span>{s.why}</span></Link></li>)}</ol></Rise></li>)}</ul></div></section>

    <Stage mid beads={Beads} ids={IDS} plates={LOOK} stories={STORIES} label="What it can do" behind={(at) => <Words3 at={at} words={['', ...DOES.map((d) => d[0])]} />} open={<><h2>What can all this do?</h2><p className="lead">Every tile here is one neuron. Put enough of them together and they can see, read and act. Scroll to watch, or drag to turn it.</p></>} />

    <section className="ground sun" data-ground="sunny"><Backdrop art="rays" glow /><h2 className="sr">Popular concepts</h2><ConceptLookup /><div className="wrap"><Link className="link" to="/explore">See how all the concepts connect</Link></div></section>

    <section className="wrap sec papers-home"><div className="sec-h"><Words>Read the original papers</Words><Link className="link" to="/research">Full reading list</Link></div><Rise><PaperList items={['backprop', 'attention', 'induction'].map(paper)} /></Rise></section>

    <section className="ground last" data-ground="aqua"><Backdrop art="waves" /><div className="wrap"><div className="sec-h"><Words>{next ? (begun ? 'Your next lesson is ready' : 'Know what to learn first') : 'You have finished every lesson'}</Words><p>Each lesson names the one it builds on.</p></div><Rise><LessonMap /></Rise>
      <Shout to={next ? `/learn/${next.id}` : '/labs'}>{next ? `${begun ? 'Continue with' : 'Start with'} ${next.title.toLowerCase()}` : 'Go to the labs'}</Shout></div></section>
  </>
}
