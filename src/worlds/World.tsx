import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { motion, useScroll, useTransform, type MotionValue } from 'motion/react'
import { Words } from '../ui/Rise'
import { useReduced, webgl } from '../ui/hooks'
import { hueVars } from '../ui/topics'
import { Words3 } from '../beads/Stage'
import { BEATS, DEEP, type Beat } from './beats'

export const loadScenes = () => import('./scenes')
const Scene = lazy(loadScenes)
/** True when the large 3D openings can be used. Otherwise pages keep their simpler header. */
export const useWorlds = () => !useReduced() && webgl
export const deepVars = (id: string) => ({ ...hueVars(id), '--sky': DEEP[id].bg, '--base': DEEP[id].base }) as React.CSSProperties

function Caption({ p, b, last }: { p: MotionValue<number>; b: Beat; last: boolean }) {
  const o = useTransform(p, [b.at - 0.11, b.at - 0.05, b.at + 0.08, b.at + 0.13], [0, 1, 1, last ? 1 : 0]), y = useTransform(p, [b.at - 0.11, b.at - 0.02, b.at + 0.06, b.at + 0.13], [60, 0, 0, last ? 0 : -50])
  return <motion.div className="beat" style={{ opacity: o, y }}><h2>{b.h}</h2><p>{b.p}</p></motion.div>
}
/** The opening of a lesson. It stays in place while the scroll plays the idea, then the page slides over it. */
export function LessonWorld({ id, word, title, children }: { id: string; word: string; title: string; children: ReactNode }) {
  const track = useRef<HTMLElement>(null), [seen, setSeen] = useState(true), beats = BEATS[id], { scrollYProgress } = useScroll({ target: track, offset: ['start start', 'end end'] }), p = useTransform(scrollYProgress, [0, 0.77], [0, 1])
  const x = useTransform(p, [0.01, 0.12], [0, -160]), o = useTransform(p, [0.02, 0.1], [1, 0]), vis = useTransform(o, (v) => (v < 0.02 ? 'hidden' : 'visible')), veil = useTransform(p, [0.08, 0.17], [0, 1]), hint = useTransform(p, [0, 0.06], [1, 0]), big = useTransform(p, [0.04, 0.2], [0.3, 1])
  useEffect(() => { const i = new IntersectionObserver(([e]) => setSeen(e.isIntersecting)); i.observe(track.current!); return () => i.disconnect() }, [])
  return <header ref={track} className="world" style={deepVars(id)}><div className="world-pin">
    <div className="world-bg"><Words3 at={big} words={['', word]} /><Suspense fallback={null}><Scene id={id} p={p} seen={seen} staged /></Suspense></div>
    <motion.i className="world-veil" style={{ opacity: veil }} />
    <motion.div className="wrap world-text" style={{ x, opacity: o, visibility: vis }}><div className={title.split(/[\s,]+/).some((w) => w.length > 12) ? 'long' : undefined}><Words as="h1" now>{title}</Words></div>{children}</motion.div>
    <div className="wrap beats">{beats.map((b, i) => <Caption key={b.h} p={p} b={b} last={i === beats.length - 1} />)}</div>
    <div className="wrap world-foot"><motion.p style={{ opacity: hint }}>Scroll to see how it works. Drag to turn it.</motion.p></div>
  </div></header>
}
/** The opening of a lab: one full screen, with the panel starting just below. */
export function LabWorld({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  const box = useRef<HTMLElement>(null), [seen, setSeen] = useState(true)
  // It rests once mostly scrolled past, so it never draws at full cost together with the lab's own scene.
  useEffect(() => { const i = new IntersectionObserver(([e]) => setSeen(e.intersectionRatio > 0.35), { threshold: [0, 0.35, 0.6] }); i.observe(box.current!); return () => i.disconnect() }, [])
  return <header ref={box} className="world still" style={deepVars(id)}><div className="world-pin"><div className="world-bg"><Suspense fallback={null}><Scene id={id} seen={seen} /></Suspense></div><div className="wrap world-text"><div className={title.split(/[\s,]+/).some((w) => w.length > 12) ? 'long' : undefined}><Words as="h1" now>{title}</Words></div>{children}</div></div></header>
}
