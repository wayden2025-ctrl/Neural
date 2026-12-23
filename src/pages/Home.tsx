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
import Paths from '../home/Paths'
import { paper } from '../content/papers'
import { getDone, useTitle } from '../ui/hooks'

const Beads = lazy(() => import('../beads/Shared')), IDS = ['tiles', 'wall', 'words', 'maze'], LOOK = IDS.map((id) => LOOKS[id])
const DOES: [string, string, string, string, string][] = [['See', 'It can read your handwriting', 'Draw a digit. Watch it get read.', 'cnn', 'wall'], ['Read', 'It can finish a sentence', 'Type a few words. See where it looks.', 'attention', 'words'], ['Act', 'It can solve a maze', 'Paint the walls. Watch it learn the way.', 'reinforcement-learning', 'maze']]
const STORIES: Story[] = DOES.map(([w, h, line, id, shape]) => ({ id: `can-${w.toLowerCase()}`, name: h, see: LOOKS[shape].see, body: (a, b) => <><motion.h2 style={{ y: a }}>{h}</motion.h2><motion.p className="lead" style={{ y: b }}>{line}</motion.p><motion.div className="acts" style={{ y: b }}><Shout to={`/labs/${id}`}>{w === 'Read' ? 'Try a sentence' : w === 'See' ? 'Draw a digit' : 'Build a maze'}</Shout><Link className="link" to="/labs">All nine labs</Link></motion.div></> }))
export default function Home() {
  useTitle('NEURAL')
  const [digit, setDigit] = useState<Float32Array>(() => new Float32Array(196)), next = nextLesson(), begun = getDone().length > 0
  return <>
    <Opening onInput={setDigit} />

    <section className="ground over" data-ground="mint"><Backdrop art="dots" /><div className="wrap"><div className="split"><Words>Each ball adds up small votes</Words><div><p className="plain">Think of a class vote. Every square says yes or no, and some votes count for more.</p><p>This is one ball, adding up all 196 votes. Point at a square to see its vote.</p></div></div><Rise><NeuronSum input={digit} /></Rise></div></section>

    <Descent />

    <section className="sec train"><div className="wrap split"><Words>Training finds the numbers</Words><div><p className="plain">Think of learning free throws. You shoot, see how far off you were, and adjust.</p><p>This AI starts with random numbers and does that 200 times. Its goal: high under blue, low under orange.</p></div></div><TrainStrip /></section>

    <section className="ground" data-ground="sky"><Backdrop art="graph" /><div className="wrap"><div className="sec-h"><Words>See one idea four ways</Words><p><span className="plain">This is one step down the hill, up close.</span> Move the slider, and all four change together.</p></div><Rise><FourWays /></Rise><Link className="link" to="/learn/gradient-descent">Continue in the gradient descent lesson</Link></div></section>

    <Glide />

    <section className="ground" data-ground="peach"><Backdrop art="arcs" /><div className="wrap"><div className="sec-h"><Words>Pick a learning path</Words></div>
      <Paths /></div></section>

    <Stage mid beads={Beads} ids={IDS} plates={LOOK} stories={STORIES} label="What it can do" behind={(at) => <Words3 at={at} words={['', ...DOES.map((d) => d[0])]} />} open={<><h2>What can all this do?</h2><p className="lead">Every tile is one neuron. Together they can see, read and act.</p></>} />

    <section className="ground sun" data-ground="sunny"><Backdrop art="rays" glow /><h2 className="sr">Popular concepts</h2><ConceptLookup /><div className="wrap"><Link className="link" to="/explore">See how all the concepts connect</Link></div></section>

    <section className="wrap sec papers-home"><div className="sec-h"><Words>Read the original papers</Words><Link className="link" to="/research">Full reading list</Link></div><Rise><PaperList items={['backprop', 'attention', 'induction'].map(paper)} /></Rise></section>

    <section className="ground last" data-ground="aqua"><Backdrop art="waves" /><div className="wrap"><div className="sec-h"><Words>{next ? (begun ? 'Your next lesson is ready' : 'Know what to learn first') : 'You have finished every lesson'}</Words><p>Each lesson names the one it builds on.</p></div><Rise><LessonMap /></Rise>
      <Shout to={next ? `/learn/${next.id}` : '/labs'}>{next ? `${begun ? 'Continue with' : 'Start with'} ${next.title.toLowerCase()}` : 'Go to the labs'}</Shout></div></section>
  </>
}
