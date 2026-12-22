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

function Beat({ p, at, children }: { p: MotionValue<number>; at: number; children: React.ReactNode }) {
  const o = useTransform(p, [at - 0.09, at - 0.03, at + 0.05, at + 0.1], [0, 1, 1, at > 0.9 ? 1 : 0]), x = useTransform(p, [at - 0.09, at, at + 0.1], [90, 0, at > 0.9 ? 0 : -90])
  return <motion.div className="beat" style={{ opacity: o, x }}>{children}</motion.div>
}
export default function Opening({ onInput }: { onInput: (v: Float32Array) => void }) { return webgl && !useReduced() ? <Deep onInput={onInput} /> : <Flat onInput={onInput} /> }
function Flat({ onInput }: { onInput: (v: Float32Array) => void }) {
  return <section className="hero hero-flat" ><Backdrop art="contour" glow /><div className="wrap"><Words as="h1" now>Understand How Intelligence Works.</Words><Lead /></div><div className="wrap"><div className="flat-in"><HeroNet onInput={onInput} /><p className="small">Blue lines are evidence for the next circle. Orange lines are evidence against it.</p></div></div></section>
}
function Deep({ onInput }: { onInput: (v: Float32Array) => void }) {
  const track = useRef<HTMLElement>(null), [seen, setSeen] = useState(true), [stage, setStage] = useState(0), d = useDigits(onInput, seen && stage > 0)
  const { scrollYProgress } = useScroll({ target: track, offset: ['start start', 'end end'] }), p = useTransform(scrollYProgress, [0, 0.84], [0, 1])
  const x = useTransform(p, [0, 0.12], [0, -180]), o = useTransform(p, [0.01, 0.09], [1, 0]), vis = useTransform(o, (v) => (v < 0.02 ? 'hidden' : 'visible')), veil = useTransform(p, [0.08, 0.16], [0, 1])
  useMotionValueEvent(p, 'change', (v) => setStage(v < 0.12 ? 0 : v < 0.7 ? 1 : 2))
  useEffect(() => { const i = new IntersectionObserver(([e]) => setSeen(e.isIntersecting)); i.observe(track.current!); return () => i.disconnect() }, [])
  return <section ref={track} className="hero hero-deep"><div className="hero-pin">
    <Suspense fallback={null}><Hero3D d={d} p={p} seen={seen} /></Suspense><motion.i className="hero-veil" style={{ opacity: veil }} />
    <motion.div className="wrap hero-text" style={{ x, opacity: o, visibility: vis }}><Words as="h1" now>Understand How Intelligence Works.</Words><Lead /></motion.div>
    <div className="wrap beats"><Beat p={p} at={0.2}><h2>196 pixels go in</h2><p>Brighter blocks carry more ink. This is all the network ever sees.</p></Beat>
      <Beat p={p} at={0.4}><h2>Each line carries a vote</h2><p>Pale lines raise the total of the ball they reach. Orange lines lower it.</p></Beat>
      <Beat p={p} at={0.59}><h2>{d.empty ? 'The highest total wins' : `The highest total wins: ${d.ans}`}</h2><p>{d.empty ? 'Draw a digit to give it something to read.' : `It is ${d.sure}% sure.`}</p></Beat>
      <Beat p={p} at={0.94}><h2>1,000 digits it had never seen</h2><p>Each sits where the network placed it, so lookalikes gather. It read {RIGHT} correctly. The ones it missed have a ring.</p></Beat></div>
    <div className="wrap hero-foot">{stage === 1 ? <HeroCaption d={d} /> : <p className={'hero-hint' + (stage ? ' on' : '')}>{stage ? <>{d.empty ? 'Point at a digit to see how it was read.' : <>The gold circle is the {d.own.current ? 'digit you drew' : `${d.ans} from before`}, joined to its five closest matches. Point at any other digit.</>}</> : 'Drag to turn it. Press to send a signal through.'}</p>}</div>
  </div></section>
}
