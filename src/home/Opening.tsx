import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Shout } from '../ui/Cta'
import { Backdrop } from '../ui/Backdrop'
import { motion, useMotionValueEvent, useScroll, useTransform, type MotionValue } from 'motion/react'
import HeroNet, { HeroCaption } from '../ui/HeroNet'
import { useDigits } from '../ui/useDigits'
import { Words } from '../ui/Rise'
import { useReduced } from '../ui/hooks'
import { RIGHT } from '../show/galaxy'
const webgl = (() => { try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false } })()
const Hero3D = lazy(() => import('../show/Hero3D'))
const Lead = () => <><p className="lead">See how AI actually works by changing real models yourself. Made for high school students, and you do not need calculus to run the experiments.</p><div className="row"><Shout kind="sun" to="/learn">Start a Lesson</Shout><Shout kind="pale" to="/labs">Try the Labs</Shout></div></>

/** One step of the story: it holds still from `a` to `b`, then makes way for the next. */
function Beat({ p, a, b, n, h, children }: { p: MotionValue<number>; a: number; b: number; n: number; h: React.ReactNode; children: React.ReactNode }) {
  const end = b >= 1, o = useTransform(p, [a - 0.035, a, b, b + 0.03], [0, 1, 1, end ? 1 : 0]), y = useTransform(p, [a - 0.035, a, b, b + 0.03], [44, 0, 0, end ? 0 : -44])
  return <motion.div className="beat" style={{ opacity: o, y }}><small className="beat-n">{n} of 4</small><h2>{h}</h2><p>{children}</p></motion.div>
}
export default function Opening({ onInput }: { onInput: (v: Float32Array) => void }) { return webgl && !useReduced() ? <Deep onInput={onInput} /> : <Flat onInput={onInput} /> }
function Flat({ onInput }: { onInput: (v: Float32Array) => void }) {
  return <section className="hero hero-flat" ><Backdrop art="contour" glow /><div className="wrap"><Words as="h1" now>Understand How Intelligence Works.</Words><Lead /></div><div className="wrap"><div className="flat-in"><HeroNet onInput={onInput} /><p className="small">Blue lines are evidence for the next circle. Orange lines are evidence against it.</p></div></div></section>
}
function Deep({ onInput }: { onInput: (v: Float32Array) => void }) {
  const track = useRef<HTMLElement>(null), [seen, setSeen] = useState(true), [stage, setStage] = useState(0), d = useDigits(onInput, seen && stage > 0, true)
  const { scrollYProgress } = useScroll({ target: track, offset: ['start start', 'end end'] }), p = useTransform(scrollYProgress, [0, 0.84], [0, 1])
  const x = useTransform(p, [0, 0.12], [0, -180]), o = useTransform(p, [0.01, 0.09], [1, 0]), vis = useTransform(o, (v) => (v < 0.02 ? 'hidden' : 'visible')), veil = useTransform(p, [0.08, 0.16], [0, 1])
  // The words leave before the next section's dotted edge rises over them.
  const foot = useTransform(scrollYProgress, [0.76, 0.795], [1, 0]), last = useTransform(scrollYProgress, [0.87, 0.91], [1, 0])
  useMotionValueEvent(p, 'change', (v) => setStage(v < 0.13 ? 0 : v < 0.6 ? 1 : v < 0.77 ? 2 : 3))
  useEffect(() => { const i = new IntersectionObserver(([e]) => setSeen(e.isIntersecting)); i.observe(track.current!); return () => i.disconnect() }, [])
  return <section ref={track} className="hero hero-deep"><div className="hero-pin">
    <Suspense fallback={null}><Hero3D d={d} p={p} seen={seen} known={stage >= 2} /></Suspense><motion.i className="hero-veil" style={{ opacity: veil }} />
    <motion.div className="wrap hero-text" style={{ x, opacity: o, visibility: vis }}><Words as="h1" now>Understand How Intelligence Works.</Words><Lead /></motion.div>
    <motion.div className="wrap beats" style={{ opacity: last }}>
      <Beat p={p} a={0.17} b={0.34} n={1} h={d.empty ? 'A picture is just numbers' : d.own.current ? 'Your drawing is just numbers' : `This ${d.ans} is just numbers`}>196 small squares. Bright ink is 1. Blank is 0.</Beat>
      <Beat p={p} a={0.43} b={0.58} n={2} h="Bright squares send votes">Follow the lines. Blue votes yes, orange votes no. Only the strongest are drawn.</Beat>
      <Beat p={p} a={0.63} b={0.75} n={3} h={d.empty ? 'The most votes wins' : `The most votes wins: ${d.ans}`}>{d.empty ? 'Draw a digit to give it something to read.' : `One ball for each answer, 0 to 9. It is ${d.sure}% sure.`}</Beat>
      <Beat p={p} a={0.88} b={1} n={4} h="Then 1,000 it had never seen">It got {RIGHT} right. Each mistake has a ring.</Beat></motion.div>
    <motion.div className="wrap hero-foot" style={{ opacity: foot }}>{stage === 1 || stage === 2 ? <HeroCaption d={d} plain quiet={stage === 1} /> : <motion.p style={{ opacity: stage ? 1 : o }} className={'hero-hint' + (stage ? ' on' : '')}>{stage ? <>{d.empty ? 'Point at a digit to see how it was read.' : <>The gold circle is the {d.own.current ? 'digit you drew' : `${d.ans} from before`}, joined to its five closest matches. Point at any other digit.</>}</> : 'Drag to turn it. Press to send a signal through.'}</motion.p>}</motion.div>
  </div></section>
}
