import { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { motion, useScroll, useTransform } from 'motion/react'
import { AFTER, lesson, LESSONS } from '../content/lessons'
import { lab } from '../content/labs'
import { glideTo } from '../ui/glide'
import { useReduced } from '../ui/hooks'
import { Words } from '../ui/Rise'
import { Show } from '../show/Show'
import { hue, hueVars } from '../ui/topics'
import { Backdrop } from '../ui/Backdrop'

/** All six lessons on one long strip. Scrolling down slides the strip sideways. */
export default function Glide() {
  const sec = useRef<HTMLElement>(null), strip = useRef<HTMLUListElement>(null), [far, setFar] = useState(0), reduced = useReduced(), { scrollYProgress } = useScroll({ target: sec, offset: ['start start', 'end end'] }), x = useTransform(scrollYProgress, (v) => -v * far)
  useLayoutEffect(() => { const f = () => setFar(Math.max(0, strip.current!.scrollWidth - innerWidth)); f(); const o = new ResizeObserver(f); o.observe(strip.current!); addEventListener('resize', f); return () => { o.disconnect(); removeEventListener('resize', f) } }, [])
  // Tabbing to a lesson that is off to the side brings it into view.
  const focus = (e: React.FocusEvent) => { if (reduced || !(e.target as HTMLElement).matches(':focus-visible')) return; const li = (e.target as HTMLElement).closest('li')!, k = Math.min(1, Math.max(0, (li.offsetLeft - 48) / Math.max(1, far))); glideTo(sec.current!.offsetTop + k * (sec.current!.offsetHeight - innerHeight)) }
  return <section ref={sec} data-ground="lilac" className={'glide' + (reduced ? ' still' : '')} style={reduced ? undefined : { height: `calc(100svh + ${far}px)` }}><div className="glide-pin">
    <div className="wrap sec-h"><Words>Six lessons, six machines to take apart</Words></div>
    <motion.ul ref={strip} style={reduced ? undefined : { x }} onFocus={focus}>{LESSONS.map((l) => <li key={l.id}><Link to={`/learn/${l.id}`} className="panel" style={hueVars(l.id)}><Backdrop art={hue(l.id).art} /><Show id={l.labId} className="bare" side /><div><h3>{l.title}</h3><p>{lab(l.labId)!.ask}</p><span>{AFTER[l.id] ? `After ${lesson(AFTER[l.id]!)!.title.toLowerCase()}` : 'Nothing to read first'}</span></div></Link></li>)}</motion.ul>
  </div></section>
}
