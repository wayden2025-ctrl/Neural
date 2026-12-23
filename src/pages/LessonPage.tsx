import { Suspense, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { motion, useScroll } from 'motion/react'
import { AFTER, lesson, LESSONS, type Lesson, type Quiz } from '../content/lessons'
import { PageTop } from '../ui/PageTop'
import { deepVars, LessonWorld, useWorlds } from '../worlds/World'
import { Onward } from '../beads/Onward'
import { LESSON_SHAPE, WORD } from '../beads/looks'
import { Backdrop } from '../ui/Backdrop'
import { Rise, Words } from '../ui/Rise'
import { hue, hueVars } from '../ui/topics'
import { lab } from '../content/labs'
import { paper } from '../content/papers'
import { SHORT } from '../content/short'
import { Code } from '../ui/Code'
import { After, Before, useCheck } from '../ui/BeforeAfter'
import { Cta } from '../ui/Cta'
import { Disclosure } from '../ui/controls'
import { PaperList } from '../ui/bits'
import { markDone, useTitle } from '../ui/hooks'
import { glideTo } from '../ui/glide'
import NotFound from './NotFound'

const SECS = [['intro', 'Introduction'], ['intuition', 'The intuition'], ['visual', 'See it'], ['demo', 'Try it'], ['math', 'The mathematics'], ['code', 'In code'], ['applications', 'Where it is used'], ['check', 'Check yourself'], ['reading', 'Further reading']] as const
export default function LessonPage() {
  const { id = '' } = useParams(), l = lesson(id)
  useTitle(l?.title ?? 'Not found')
  return l ? <Body key={l.id} l={l} /> : <NotFound />
}
function Body({ l }: { l: Lesson }) {
  const [on, setOn] = useState<string>('intro'), S = SHORT[l.id], L = lab(l.labId)!, ex = l.extraLab ? lab(l.extraLab) : undefined, i = LESSONS.indexOf(l), next = LESSONS[i + 1], deep = useWorlds(), body = useRef<HTMLDivElement>(null), { scrollYProgress } = useScroll({ target: body, offset: ['start 0.4', 'end end'] })
  useEffect(() => {
    const f = () => { let c: string = 'intro'; for (const [id] of SECS) { const e = document.getElementById(id); if (e && e.getBoundingClientRect().top < innerHeight * 0.35) c = id } setOn(c) }
    f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f)
  }, [])
  const jump = (id: string) => { const e = document.getElementById(id); if (e) glideTo(e) }
  const check = useCheck(l.id), toLab = () => jump('demo')
  const about = <><p className="lead">{l.lead}</p><p className="small">{AFTER[l.id] ? <>This builds on <Link className="link" to={`/learn/${AFTER[l.id]}`}>{lesson(AFTER[l.id]!)!.title.toLowerCase()}</Link>.</> : 'You do not need to read anything first.'}</p><Cta to={`/learn/${l.id}/start`} kind="sun">Start from zero</Cta><Link className="link to-lab" to={`/labs/${l.labId}/play`}>Go to the lab</Link></>
  return <>{deep ? <LessonWorld id={l.labId} word={WORD[l.id]} title={l.title}>{about}</LessonWorld> : <PageTop title={l.title} model={l.labId}>{about}</PageTop>}<motion.i className="read" style={{ scaleX: scrollYProgress, ...hueVars(l.labId) }} aria-hidden /><div ref={body} className={'wash' + (deep ? ' over' : '')} style={deepVars(l.labId)}><Backdrop art={hue(l.labId).art} /><div className="wrap page">
    <div className="toc-m"><label className="sr" htmlFor="toc-s">Section</label><select id="toc-s" className="select" value={on} onChange={(e) => jump(e.target.value)}>{SECS.map(([id, n], k) => <option key={id} value={id}>{k + 1}. {n}</option>)}</select></div>
    <div className="lesson">
      <nav className="toc" aria-label="Lesson sections"><i style={{ transform: `translateY(${SECS.findIndex(([id]) => id === on) * 34}px)` }} />{SECS.map(([id, n]) => <a key={id} href={`#${id}`} className={on === id ? 'on' : ''} aria-current={on === id ? 'location' : undefined} onClick={(e) => { e.preventDefault(); jump(id); history.replaceState(history.state, '', `#${id}`) }}>{n}</a>)}</nav>
      <article className="prose">
        <Before c={check} go={toLab} />
        <section id="intro"><Words>Introduction</Words><p className="gist">{S.intro}</p><Disclosure title="Read more">{l.intro}</Disclosure></section>
        <section id="intuition"><Words>The intuition</Words><p className="gist">{S.intuition}</p><Disclosure title="Read more">{l.intuition}</Disclosure></section>
        <section id="visual"><Words>See it</Words><p className="gist">{S.visual}</p><Rise by={60}><figure className="fig"><div className="fig-in">{l.visual.fig}</div><figcaption>{l.visual.caption}</figcaption></figure></Rise><Disclosure title="What am I looking at?">{l.visual.lead}</Disclosure></section>
        <section id="demo"><Words>Try it</Words><p className="gist">{S.lab}</p><Disclosure title="More about this lab">{l.labLead}</Disclosure><Predict q={l.predict} /><Suspense fallback={<div className="lab" style={{ minHeight: 600 }} />}><L.C /></Suspense><p className="small"><Link className="link" to={`/labs/${L.id}/play`}>Open this lab on its own page</Link>{ex && <>, or continue with <Link className="link" to={`/labs/${ex.id}`}>{ex.name}</Link></>}</p></section>
        <section id="math"><Words>The mathematics</Words><p className="gist">{S.math}</p><Disclosure title="See it as formulas">{l.math}</Disclosure>{l.deeper.map((d) => <Disclosure key={d.title} title={d.title}>{d.body}</Disclosure>)}</section>
        <section id="code"><Words>In code</Words><p className="gist">The same idea in Python.</p><Disclosure title="Show the code"><p>{l.codeLead}</p><Code>{l.code}</Code></Disclosure></section>
        <section id="applications"><Words>Where it is used</Words><div className="apps">{l.apps.map(([t, d]) => <Rise key={t} by={44}><div className="app"><h3>{t}</h3><p>{d}</p></div></Rise>)}</div></section>
        <section id="check"><Words>Check yourself</Words><After c={check} /><Check id={l.id} qs={l.quiz} /><Rise by={50}><div className="recap"><h3>What to remember</h3><ul>{l.recap.map((r) => <li key={r}>{r}</li>)}</ul></div></Rise></section>
        <section id="reading"><Words>Further reading</Words><PaperList items={l.reading.map(paper)} /></section>
      </article>
    </div></div></div>
    <Onward from={LESSON_SHAPE[l.id]} to={next ? LESSON_SHAPE[next.id] : 'wave'} word={next ? WORD[next.id] : 'Play'} said={`That was ${l.title.toLowerCase()}`} line={l.recap[0]} next={next ? { kind: 'Next lesson', title: next.title, line: next.lead, act: 'Open the lesson', href: `/learn/${next.id}` } : { kind: 'You have reached the last lesson', title: 'Nine labs to play with', act: 'Go to the labs', href: '/labs' }} also={i > 0 ? { label: `Back to ${LESSONS[i - 1].title.toLowerCase()}`, href: `/learn/${LESSONS[i - 1].id}` } : undefined} /></>
}
function Check({ id, qs }: { id: string; qs: Quiz[] }) {
  const [a, setA] = useState<(number | null)[]>(qs.map(() => null)), right = a.filter((v, i) => v === qs[i].answer).length, all = a.every((v) => v !== null)
  useEffect(() => { if (all) markDone(id) }, [all, id])
  return <div className="quiz">{qs.map((q, i) => <Question key={i} q={q} v={a[i]} set={(j) => setA(a.map((v, k) => (k === i ? j : v)))} right="Correct" wrong="Not quite" />)}
    {all && <div className="row"><p>{right} of {qs.length} correct. This lesson is marked complete on your roadmap.</p><button className="btn" onClick={() => setA(qs.map(() => null))}>Try again</button></div>}</div>
}

function Question({ q, v, set, right, wrong }: { q: Quiz; v: number | null; set: (j: number) => void; right: string; wrong: string }) {
  const done = v !== null
  // aria-disabled keeps keyboard focus on the chosen answer, so the explanation is the next thing read.
  return <fieldset><legend>{q.q}</legend>
    {q.options.map((o, j) => { const ok = done && j === q.answer, no = done && j === v && !ok; return <button key={j} type="button" className={'opt' + (ok ? ' ok' : no ? ' no' : '')} aria-disabled={done} onClick={() => { if (!done) set(j) }}>{o}{ok && <em>{right}</em>}{no && <em>{wrong}</em>}</button> })}
    <div aria-live="polite">{done && <p className="why">{q.why}</p>}</div></fieldset>
}
function Predict({ q }: { q: Quiz }) {
  const [v, set] = useState<number | null>(null)
  return <div className="predict quiz"><h3>Guess before you run it</h3><Question q={q} v={v} set={set} right="This one" wrong="Your guess" /></div>
}
