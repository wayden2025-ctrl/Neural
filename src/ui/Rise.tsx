import { useRef, type ReactNode } from 'react'
import { motion, useScroll, useTransform } from 'motion/react'
import { useReduced } from './hooks'

/** Drifts up into place as it is scrolled to. The movement follows the scroll, so it reverses with it. */
export function Rise({ children, by = 80, className }: { children: ReactNode; by?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null), reduced = useReduced(), { scrollYProgress: p } = useScroll({ target: ref, offset: ['start 1.05', 'start 0.72'] })
  const y = useTransform(p, (v) => by * (1 - v) ** 2), opacity = useTransform(p, [0, 0.7], [0, 1])
  return <div ref={ref} className={className}><motion.div style={reduced ? undefined : { y, opacity }}>{children}</motion.div></div>
}
/** A heading whose words slide up from behind a line, one after another. */
export function Words({ as: Tag = 'h2', children, now }: { as?: 'h1' | 'h2'; children: string; now?: boolean }) {
  const M = Tag === 'h1' ? motion.h1 : motion.h2, reduced = useReduced(), go = { show: { transition: { staggerChildren: 0.055, delayChildren: now ? 0.1 : 0 } } }
  if (reduced) return <Tag>{children}</Tag>
  return <M className="words" aria-label={children} variants={go} initial="hide" {...(now ? { animate: 'show' } : { whileInView: 'show', viewport: { once: true, amount: 0.4 } })}>{children.split(' ').map((w, i) => <span key={i} aria-hidden><motion.span variants={{ hide: { y: '108%', rotate: 5 }, show: { y: 0, rotate: 0, transition: { duration: 0.85, ease: [0.16, 1, 0.3, 1] } } }}>{w}</motion.span></span>)}</M>
}
