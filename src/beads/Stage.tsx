import { Suspense, useEffect, useRef, useState, type ComponentType, type LazyExoticComponent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { motion, useMotionValueEvent, useScroll, useTransform, type MotionValue } from 'motion/react'
import { glideTo } from '../ui/glide'
import { useReduced, webgl } from '../ui/hooks'
import type { BeadsProps } from './Beads'
import { blend, brow, EACH, OPEN, place, TAIL, wash, type Plate } from './plates'

export const smooth = (x: number) => x * x * x * (x * (6 * x - 15) + 10)
export interface Story { id: string; /** Name in the side marks. */ name: string; /** Smaller words before the name there. */ when?: string; body: (a: MotionValue<number>, b: MotionValue<number>) => ReactNode; see?: ReactNode }

/** One word, as large as the screen, behind everything. Its letters roll up into place and out again. */
export function Words3({ at, words }: { at: MotionValue<number>; words: string[] }) { return <>{words.map((w, i) => w && <Big key={w} at={at} i={i} w={w} />)}</> }
function Big({ at, i, w }: { at: MotionValue<number>; i: number; w: string }) {
  const box = useRef<HTMLDivElement>(null), vis = useTransform(at, (f) => (f > i - 0.7 && f < i + 0.95 ? 'visible' : 'hidden'))
  // Words differ in length, so each is measured once and set to fill the width.
  useEffect(() => { let live = true; const fit = () => { const el = box.current?.firstElementChild as HTMLElement | null; if (live && el) { box.current!.style.setProperty('--em', String(100 / (el.offsetWidth / parseFloat(getComputedStyle(el).fontSize)))) } }; void document.fonts.load('800 100px "Bricolage Grotesque Variable"', w).finally(fit); fit(); return () => { live = false } }, [w])
  return <motion.div ref={box} className="big" style={{ visibility: vis }} aria-hidden><div>{[...w].map((c, k) => <Letter key={k} at={at} i={i} k={k / w.length} c={c} />)}</div></motion.div>
}
function Letter({ at, i, k, c }: { at: MotionValue<number>; i: number; k: number; c: string }) {
  const y = useTransform(at, (f) => { const s = (x: number) => smooth(Math.max(0, Math.min(1, x))); if (f <= i) return `${1.05 * (1 - s(blend(f - i + 1) * 1.35 - k * 0.35))}em`; return `${-1.05 * s(blend(f - i) * 1.5 - k * 0.35)}em` })
  return <span><motion.b style={{ y }}>{c}</motion.b></span>
}
function Ground({ at, i, plate }: { at: MotionValue<number>; i: number; plate: Plate }) {
  const o = useTransform(at, (f) => (f < i ? (i === 0 ? 1 : smooth(blend(f - i + 1))) : f < i + 1 ? 1 : 0)), v = useTransform(o, (x) => (x > 0.002 ? 'visible' : 'hidden'))
  return <motion.i style={{ opacity: o, visibility: v, background: wash(plate.bg) }} />
}
function Part({ s, i, n, at, calm, ink }: { s: Story; i: number; n: number; at: MotionValue<number>; calm: boolean; ink: string }) {
  const range = [i - 0.42, i - 0.08, i + 0.33, i + 0.5], up = (d: number) => (calm ? [0, 0, 0, 0] : [d, 0, 0, i === n ? 0 : -d * 0.6]), o = useTransform(at, range, [0, 1, 1, i === n ? 1 : 0]), a = useTransform(at, range, up(90)), b = useTransform(at, range, up(170)), c = useTransform(at, range, up(260)), vis = useTransform(o, (v) => (v < 0.02 ? 'none' : 'auto'))
  return <article id={s.id} className="story" onFocus={(e) => { if (e.target.matches(':focus-visible')) glideTo(e.currentTarget.getBoundingClientRect().top + scrollY) }} style={{ height: `${(EACH + (i === n ? TAIL : 0)) * 100}svh`, '--ink': ink } as React.CSSProperties}><motion.div className="wrap story-in" style={{ opacity: o, '--hit': vis } as object}><div>{s.body(a, b)}</div>{webgl && s.see && <motion.p className="see" style={{ y: c }}>{s.see}</motion.p>}</motion.div></article>
}
function Rail({ at, stories, label }: { at: MotionValue<number>; stories: Story[]; label: string }) {
  const n = stories.length, [on, set] = useState(0); useMotionValueEvent(at, 'change', (f) => queueMicrotask(() => set(Math.max(0, Math.min(n, Math.round(f - 0.12)))))) // it can change while the scene is drawing itself
  return <nav className="rail" aria-label={label}>{stories.map((s, k) => <Link key={s.id} to={`#${s.id}`} onClick={() => glideTo(document.getElementById(s.id)!)} aria-current={on === k + 1 || undefined}><span>{s.when} <em>{s.name}</em></span><i /></Link>)}</nav>
}
interface StageProps { beads: LazyExoticComponent<ComponentType<BeadsProps>>; plates: Plate[]; ids?: string[]; behind: (at: MotionValue<number>) => ReactNode; open: ReactNode; stories: Story[]; label: string; /** Set when it sits part way down a page. */ mid?: boolean }
/** A scene that stays in place while the page scrolls, and turns from one shape into the next. The first plate is the opening. */
export function Stage({ beads: Beads, plates, ids, behind, open, stories, label, mid }: StageProps) {
  const calm = useReduced(), n = stories.length, screens = OPEN + EACH * n + TAIL, box = useRef<HTMLDivElement>(null), sky = useRef<HTMLCanvasElement>(null), [seen, setSeen] = useState(!mid), [near, setNear] = useState(!mid)
  const { scrollYProgress } = useScroll({ target: box, offset: ['start start', 'end end'] }), at = useTransform(scrollYProgress, (p) => place(p * (screens - 1)))
  const o = useTransform(at, [0.12, 0.5], [1, 0]), y = useTransform(at, [0.05, 0.5], [0, calm ? 0 : -140]), hit = useTransform(o, (v) => (v < 0.02 ? 'none' : 'auto')), ink = useTransform(at, (f) => { const i = Math.max(0, Math.min(n, Math.floor(f))); return plates[Math.min(n, i + (blend(f - i) > 0.62 ? 1 : 0))].ink })
  useEffect(() => { const el = box.current!, a = new IntersectionObserver(([e]) => setSeen(e.isIntersecting)), b = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); b.disconnect() } }, { rootMargin: '120% 0px' }); a.observe(el); b.observe(el); return () => { a.disconnect(); b.disconnect() } }, [])
  return <div className={'papers-3d' + (mid ? ' mid' : '')} ref={box}>{mid && <i className="edge" style={{ '--sky2': brow(plates[0].bg) } as React.CSSProperties} />}
    <div className="papers-track"><motion.div className="papers-pin" style={{ color: ink }}><div className="grounds">{webgl ? <canvas ref={sky} style={{ background: wash(plates[0].bg) }} /> : plates.map((p, i) => <Ground key={i} at={at} i={i} plate={p} />)}</div>{behind(at)}{webgl && near && <Suspense fallback={null}><Beads at={at} seen={seen} calm={calm} sky={sky} ids={ids} /></Suspense>}{n > 1 && <Rail at={at} stories={stories} label={label} />}</motion.div></div>
    <header className="story open" style={{ height: `${OPEN * 100}svh`, '--ink': plates[0].ink } as React.CSSProperties}><motion.div className="wrap story-in" style={{ opacity: o, y, '--hit': hit } as object}><div>{open}</div></motion.div></header>
    {stories.map((s, k) => <Part key={s.id} s={s} i={k + 1} n={n} at={at} calm={calm} ink={plates[k + 1].ink} />)}
    {!mid && <i className="edge end" />}
  </div>
}
